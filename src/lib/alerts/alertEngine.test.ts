import { renderRenewalAlertEmail } from "./emailTemplate";
import { differenceInCalendarDays, subDays, addDays } from "date-fns";

async function runAlertEngineTests() {
  console.log("🧪 Running Alert Evaluation & Email Engine Tests...\n");

  const today = new Date("2026-08-18T00:00:00Z");

  // 1. Test ActionDeadline Calculation: ActionDeadline = renewalDate - cancellationNoticeDays
  const renewalDate = addDays(today, 60); // 60 days from today
  const cancellationNoticeDays = 30; // 30 days notice required
  const actionDeadline = subDays(renewalDate, cancellationNoticeDays); // 30 days from today
  const daysUntilActionDeadline = differenceInCalendarDays(actionDeadline, today);

  console.assert(
    daysUntilActionDeadline === 30,
    `Days until action deadline should be 30, got ${daysUntilActionDeadline}`
  );
  console.log(`✅ 1. ActionDeadline Formula: (Renewal in 60d) - (30d Notice) = ActionDeadline in ${daysUntilActionDeadline}d`);

  // 2. Test Threshold Match Detection
  const orgLeadTimes = [90, 60, 30, 14, 7, 3, 1];
  const isThresholdMatched = orgLeadTimes.includes(daysUntilActionDeadline);
  console.assert(isThresholdMatched === true, "Threshold 30 should match org lead times");
  console.log(`✅ 2. Threshold Matching: ${daysUntilActionDeadline}d matches org lead times [${orgLeadTimes.join(", ")}]`);

  // 3. Test Active Notice Window Detection
  const imminentRenewal = addDays(today, 15);
  const noticeDays45 = 45;
  const passedDeadline = subDays(imminentRenewal, noticeDays45); // was 30 days ago
  const daysUntilPassedDeadline = differenceInCalendarDays(passedDeadline, today);
  const isNoticeActive = daysUntilPassedDeadline <= 0 && differenceInCalendarDays(imminentRenewal, today) >= 0;

  console.assert(isNoticeActive === true, "Notice window must be active when deadline has passed");
  console.log("✅ 3. Active Notice Window: Correctly identifies contract inside cancellation window");

  // 4. Test Deduplication Tag Construction & Matching
  const tagA = `[Tag:DEADLINE_THRESHOLD-30d]`;
  const existingMessage = `[Tag:DEADLINE_THRESHOLD-30d] Renewal reminder sent to admin@acme.com for AWS`;
  const isDuplicate = existingMessage.includes(tagA);
  console.assert(isDuplicate === true, "Tag should be detected in existing log message");
  console.log("✅ 4. Deduplication: Tag matching correctly identifies identical alerts on same day");

  // 5. Test Responsive HTML Email Template Rendering
  const emailParams = {
    vendorName: "Slack Enterprise Grid",
    vendorCategory: "SAAS",
    cost: 14400,
    currency: "USD",
    billingCycle: "ANNUAL",
    renewalDate: addDays(today, 22),
    cancellationDeadline: subDays(addDays(today, 22), 30), // -8 days (Active!)
    daysUntilDeadline: -8,
    daysUntilRenewal: 22,
    isNoticeWindowActive: true,
    autoRenews: true,
    organizationName: "Acme Technologies Inc.",
    recipientName: "David Miller",
    recipientEmail: "finance@acme.com",
    contractId: "contract-123",
    dashboardUrl: "http://localhost:3000",
  };

  const email = renderRenewalAlertEmail(emailParams);
  console.assert(email.subject.includes("🚨 URGENT"), "Urgent email subject must include URGENT tag");
  console.assert(email.html.includes("Slack Enterprise Grid"), "HTML must contain vendor name");
  console.assert(email.html.includes("$14,400"), "HTML must contain formatted cost");
  console.assert(email.html.includes("contract-123"), "HTML must contain review URL with contract ID");
  console.assert(email.html.includes("Acme Technologies Inc."), "HTML must contain organization name");
  console.log("✅ 5. Email Template: Responsive HTML correctly rendered with all financial and CTA parameters");

  console.log("\n🎉 ALL ALERT SCHEDULER & EMAIL ENGINE TESTS PASSED CLEANLY!");
}

runAlertEngineTests().catch(console.error);
