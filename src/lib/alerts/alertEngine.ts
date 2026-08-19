import { prisma } from "../db";
import { differenceInCalendarDays, subDays, startOfDay, endOfDay } from "date-fns";
import { sendEmail, RenewalEmailParams } from "./emailService";

export interface EvaluateAlertsOptions {
  asOfDate?: Date;
  targetOrgId?: string;
  forceSend?: boolean; // bypass deduplication for testing
}

export interface DispatchedLogItem {
  contractId: string;
  vendorName: string;
  recipientEmail: string;
  channel: string;
  thresholdTag: string;
  status: "SENT" | "FAILED" | "SKIPPED_DEDUPLICATED";
  message: string;
}

export interface AlertEvaluationResult {
  evaluatedContractsCount: number;
  alertsTriggeredCount: number;
  alertsSentCount: number;
  alertsSkippedDeduplicationCount: number;
  alertsFailedCount: number;
  logs: DispatchedLogItem[];
  executionTimeMs: number;
}

/**
 * Core Alert Evaluation Engine
 * Evaluates contract deadlines, performs deduplication, and dispatches reminder alerts
 */
export async function evaluateContractAlerts(
  options: EvaluateAlertsOptions = {}
): Promise<AlertEvaluationResult> {
  const startTime = performance.now();
  const asOfDate = options.asOfDate || new Date();
  const forceSend = Boolean(options.forceSend);

  const logs: DispatchedLogItem[] = [];
  let evaluatedContractsCount = 0;
  let alertsTriggeredCount = 0;
  let alertsSentCount = 0;
  let alertsSkippedDeduplicationCount = 0;
  let alertsFailedCount = 0;

  // 1. Fetch Target Organizations
  const orgWhere: any = {};
  if (options.targetOrgId) {
    orgWhere.id = options.targetOrgId;
  }

  const organizations = await prisma.organization.findMany({
    where: orgWhere,
    include: {
      notification: true,
      users: {
        where: { role: "ADMIN" },
        take: 1,
      },
    },
  });

  for (const org of organizations) {
    // Parse alert channels and lead time thresholds
    let alertChannels: string[] = ["EMAIL"];
    let leadTimesInDays: number[] = [90, 60, 30, 14, 7, 3, 1];

    if (org.notification) {
      try {
        if (typeof org.notification.alertChannels === "string") {
          alertChannels = JSON.parse(org.notification.alertChannels);
        } else if (Array.isArray(org.notification.alertChannels)) {
          alertChannels = org.notification.alertChannels;
        }

        if (typeof org.notification.leadTimesInDays === "string") {
          leadTimesInDays = JSON.parse(org.notification.leadTimesInDays);
        } else if (Array.isArray(org.notification.leadTimesInDays)) {
          leadTimesInDays = org.notification.leadTimesInDays;
        }
      } catch (e) {
        console.error(`Error parsing notification settings for org ${org.id}:`, e);
      }
    }

    // Default admin recipient for fallback
    const fallbackAdminEmail = org.users[0]?.email || "admin@example.com";
    const fallbackAdminName = org.users[0]?.name || org.name + " Admin";

    // 2. Fetch Active and Reviewing Contracts for this Organization
    const contracts = await prisma.contract.findMany({
      where: {
        orgId: org.id,
        status: { in: ["ACTIVE", "REVIEWING"] },
      },
      include: {
        vendor: true,
        ownerUser: {
          select: { id: true, name: true, email: true },
        },
        alertLogs: {
          orderBy: { alertDate: "desc" },
          take: 15,
        },
      },
    });

    for (const contract of contracts) {
      evaluatedContractsCount++;

      const renewal = new Date(contract.renewalDate);
      const noticeDays = Math.max(0, contract.cancellationNoticeDays);
      const cancellationDeadline = subDays(renewal, noticeDays);

      const daysUntilActionDeadline = differenceInCalendarDays(cancellationDeadline, asOfDate);
      const daysUntilRenewal = differenceInCalendarDays(renewal, asOfDate);

      // Evaluate trigger conditions
      let shouldAlert = false;
      let matchedThreshold: number | null = null;
      let thresholdType: "DEADLINE_THRESHOLD" | "NOTICE_WINDOW_ACTIVE" | "RENEWAL_THRESHOLD" = "DEADLINE_THRESHOLD";

      // Condition A: Inside active notice window (Action deadline passed or today, renewal upcoming)
      const isNoticeWindowActive = daysUntilActionDeadline <= 0 && daysUntilRenewal >= 0;

      // Condition B: Exactly matches configured lead time threshold from cancellation deadline
      if (leadTimesInDays.includes(daysUntilActionDeadline)) {
        shouldAlert = true;
        matchedThreshold = daysUntilActionDeadline;
        thresholdType = "DEADLINE_THRESHOLD";
      } else if (isNoticeWindowActive) {
        shouldAlert = true;
        matchedThreshold = Math.abs(daysUntilActionDeadline);
        thresholdType = "NOTICE_WINDOW_ACTIVE";
      } else if (leadTimesInDays.includes(daysUntilRenewal)) {
        // Condition C: Matches lead time threshold from renewal date
        shouldAlert = true;
        matchedThreshold = daysUntilRenewal;
        thresholdType = "RENEWAL_THRESHOLD";
      }

      if (!shouldAlert) continue;

      alertsTriggeredCount++;

      // Construct unique threshold tag for deduplication
      const thresholdTag =
        thresholdType === "NOTICE_WINDOW_ACTIVE"
          ? `[Tag:NoticeWindowActive-${daysUntilRenewal}d]`
          : `[Tag:${thresholdType}-${matchedThreshold}d]`;

      // 3. Deduplication Check: Look for an AlertLog in the same 24-hour cycle with this threshold tag
      if (!forceSend) {
        const todayStart = startOfDay(asOfDate);
        const todayEnd = endOfDay(asOfDate);

        const existingAlert = contract.alertLogs.find((log) => {
          const logDate = new Date(log.alertDate);
          const isSameDay = logDate >= todayStart && logDate <= todayEnd;
          const containsTag = log.message?.includes(thresholdTag);
          return isSameDay && containsTag;
        });

        if (existingAlert) {
          alertsSkippedDeduplicationCount++;
          logs.push({
            contractId: contract.id,
            vendorName: contract.vendor.name,
            recipientEmail: contract.ownerUser?.email || fallbackAdminEmail,
            channel: "EMAIL",
            thresholdTag,
            status: "SKIPPED_DEDUPLICATED",
            message: `Skipped duplicate: Alert already sent today for ${contract.vendor.name} (${thresholdTag})`,
          });
          continue;
        }
      }

      // 4. Dispatch Email Alert
      const recipientEmail = contract.ownerUser?.email || fallbackAdminEmail;
      const recipientName = contract.ownerUser?.name || fallbackAdminName;

      const emailParams: RenewalEmailParams = {
        vendorName: contract.vendor.name,
        vendorCategory: contract.vendor.category,
        cost: Number(contract.cost),
        currency: contract.currency,
        billingCycle: contract.billingCycle,
        renewalDate: contract.renewalDate,
        cancellationDeadline,
        daysUntilDeadline: daysUntilActionDeadline,
        daysUntilRenewal,
        isNoticeWindowActive,
        autoRenews: contract.autoRenews,
        organizationName: org.name,
        recipientName,
        recipientEmail,
        contractId: contract.id,
      };

      const dispatchResult = await sendEmail(emailParams);

      const alertMessage = `${thresholdTag} Renewal reminder sent to ${recipientEmail} for ${contract.vendor.name} ($${Number(contract.cost)} / ${contract.billingCycle}). Cancellation deadline: ${cancellationDeadline.toLocaleDateString("en-US")} (${daysUntilActionDeadline}d remaining).`;

      if (dispatchResult.success) {
        alertsSentCount++;

        // Write success audit record to AlertLog
        await prisma.alertLog.create({
          data: {
            contractId: contract.id,
            channel: "EMAIL",
            status: "SENT",
            alertDate: asOfDate,
            message: alertMessage,
          },
        });

        logs.push({
          contractId: contract.id,
          vendorName: contract.vendor.name,
          recipientEmail,
          channel: "EMAIL",
          thresholdTag,
          status: "SENT",
          message: alertMessage,
        });
      } else {
        alertsFailedCount++;

        // Write failure audit record to AlertLog
        await prisma.alertLog.create({
          data: {
            contractId: contract.id,
            channel: "EMAIL",
            status: "FAILED",
            alertDate: asOfDate,
            message: `${thresholdTag} FAILED to send email to ${recipientEmail}: ${dispatchResult.error}`,
          },
        });

        logs.push({
          contractId: contract.id,
          vendorName: contract.vendor.name,
          recipientEmail,
          channel: "EMAIL",
          thresholdTag,
          status: "FAILED",
          message: `Dispatch failed: ${dispatchResult.error}`,
        });
      }
    }
  }

  const executionTimeMs = Math.round(performance.now() - startTime);

  return {
    evaluatedContractsCount,
    alertsTriggeredCount,
    alertsSentCount,
    alertsSkippedDeduplicationCount,
    alertsFailedCount,
    logs,
    executionTimeMs,
  };
}
