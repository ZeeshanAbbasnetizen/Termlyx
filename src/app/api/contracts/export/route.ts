import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireOrgAuth, apiSuccess, apiBadRequest, apiError } from "@/lib/tenant";
import { calculateContractSpend, calculateNoticeWindow } from "@/lib/spendMetrics";

export const dynamic = "force-dynamic";

/**
 * GET /api/contracts/export
 * Export contract ledger to CSV or JSON for accounting, finance, and tax reviews
 */
export async function GET(req: NextRequest) {
  try {
    const authResult = await requireOrgAuth(req);
    if ("errorResponse" in authResult) {
      return authResult.errorResponse;
    }
    const { session } = authResult;

    const url = new URL(req.url);
    const format = (url.searchParams.get("format") || "csv").toLowerCase();

    // Fetch all contracts for tenant
    const contracts = await prisma.contract.findMany({
      where: { orgId: session.orgId },
      orderBy: { renewalDate: "asc" },
      include: {
        vendor: true,
        ownerUser: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    const now = new Date();

    // Map and enrich contract data with financial calculations
    const enriched = contracts.map((c) => {
      const numericCost = Number(c.cost);
      const spend = calculateContractSpend(
        numericCost,
        c.billingCycle as any,
        c.startDate,
        c.renewalDate
      );
      const notice = calculateNoticeWindow(c.renewalDate, c.cancellationNoticeDays, now);

      return {
        contractId: c.id,
        vendorName: c.vendor.name,
        vendorCategory: c.vendor.category,
        vendorWebsite: c.vendor.website || "",
        supportContact: c.vendor.supportContact || "",
        cost: numericCost,
        currency: c.currency,
        billingCycle: c.billingCycle,
        monthlyRecurringSpend: spend.monthlyRecurringSpend,
        annualRunRate: spend.annualRunRate,
        startDate: new Date(c.startDate).toISOString().split("T")[0],
        renewalDate: new Date(c.renewalDate).toISOString().split("T")[0],
        cancellationNoticeDays: c.cancellationNoticeDays,
        cancellationDeadline: notice.cancellationDeadline.toISOString().split("T")[0],
        daysUntilDeadline: notice.daysUntilNoticeDeadline,
        daysUntilRenewal: notice.daysUntilRenewal,
        isNoticeWindowActive: notice.isNoticeWindowActive,
        noticeUrgency: notice.urgency,
        autoRenews: c.autoRenews ? "YES" : "NO",
        status: c.status,
        ownerName: c.ownerUser?.name || "",
        ownerEmail: c.ownerUser?.email || "",
      };
    });

    // 1. JSON Export
    if (format === "json") {
      const totalMRS = enriched.reduce((acc, curr) => acc + curr.monthlyRecurringSpend, 0);
      const totalARR = enriched.reduce((acc, curr) => acc + curr.annualRunRate, 0);

      return apiSuccess({
        summary: {
          organizationId: session.orgId,
          exportDate: now.toISOString(),
          totalContracts: enriched.length,
          totalMonthlyRecurringSpend: Math.round(totalMRS * 100) / 100,
          totalAnnualRunRate: Math.round(totalARR * 100) / 100,
        },
        contracts: enriched,
      });
    }

    // 2. CSV Export
    const csvHeaders = [
      "Contract ID",
      "Vendor Name",
      "Category",
      "Support Contact",
      "Cost",
      "Currency",
      "Billing Cycle",
      "Monthly Spend (MRS)",
      "Annual Run-Rate (ARR)",
      "Start Date",
      "Renewal Date",
      "Notice Period (Days)",
      "Cancellation Deadline",
      "Days Until Deadline",
      "Notice Window Active",
      "Urgency Status",
      "Auto Renews",
      "Contract Status",
      "Owner Name",
      "Owner Email",
    ];

    const escapeCsvField = (val: any) => {
      if (val === null || val === undefined) return "";
      const str = String(val);
      if (str.includes(",") || str.includes('"') || str.includes("\n") || str.includes("\r")) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const csvRows = enriched.map((c) =>
      [
        c.contractId,
        c.vendorName,
        c.vendorCategory,
        c.supportContact,
        c.cost.toFixed(2),
        c.currency,
        c.billingCycle,
        c.monthlyRecurringSpend.toFixed(2),
        c.annualRunRate.toFixed(2),
        c.startDate,
        c.renewalDate,
        c.cancellationNoticeDays,
        c.cancellationDeadline,
        c.daysUntilDeadline,
        c.isNoticeWindowActive ? "TRUE" : "FALSE",
        c.noticeUrgency,
        c.autoRenews,
        c.status,
        c.ownerName,
        c.ownerEmail,
      ]
        .map(escapeCsvField)
        .join(",")
    );

    const csvContent = [csvHeaders.join(","), ...csvRows].join("\r\n");
    const filename = `vendor_contracts_${session.orgId.substring(0, 8)}_${now.toISOString().split("T")[0]}.csv`;

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error: any) {
    console.error("GET /api/contracts/export error:", error);
    return apiError("Failed to export contract data", 500, error.message);
  }
}
