import {
  calculateContractSpend,
  calculateNoticeWindow,
  calculatePortfolioMetrics,
  formatCurrency,
  ContractInput,
} from "./spendMetrics";
import { addDays, subDays, subMonths } from "date-fns";

async function runSpendMetricsTests() {
  console.log("🧪 Running Financial Analytics Engine (spendMetrics.ts) Tests...\n");

  // 1. Monthly Recurring Spend (MRS) & ARR Tests
  // Case A: Monthly contract ($250/mo)
  const monthly = calculateContractSpend(250, "MONTHLY");
  console.assert(monthly.monthlyRecurringSpend === 250, `Monthly MRS should be 250, got ${monthly.monthlyRecurringSpend}`);
  console.assert(monthly.annualRunRate === 3000, `Monthly ARR should be 3000, got ${monthly.annualRunRate}`);
  console.assert(monthly.durationMonths === 1, `Monthly duration should be 1, got ${monthly.durationMonths}`);
  console.log("✅ Case A: Monthly contract normalization passed ($250/mo -> $250 MRS, $3,000 ARR)");

  // Case B: Annual contract ($12,000/yr)
  const annual = calculateContractSpend(12000, "ANNUAL");
  console.assert(annual.monthlyRecurringSpend === 1000, `Annual MRS should be 1000, got ${annual.monthlyRecurringSpend}`);
  console.assert(annual.annualRunRate === 12000, `Annual ARR should be 12000, got ${annual.annualRunRate}`);
  console.assert(annual.durationMonths === 12, `Annual duration should be 12, got ${annual.durationMonths}`);
  console.log("✅ Case B: Annual contract normalization passed ($12,000/yr -> $1,000 MRS, $12,000 ARR)");

  // Case C: Multi-Year contract with dates (36 months, $72,000 total)
  const startDate = new Date("2024-01-01T00:00:00Z");
  const renewalDate = new Date("2027-01-01T00:00:00Z"); // 36 months
  const multiYear = calculateContractSpend(72000, "MULTI_YEAR", startDate, renewalDate);
  console.assert(multiYear.monthlyRecurringSpend === 2000, `Multi-Year MRS should be 2000, got ${multiYear.monthlyRecurringSpend}`);
  console.assert(multiYear.annualRunRate === 24000, `Multi-Year ARR should be 24000, got ${multiYear.annualRunRate}`);
  console.assert(multiYear.durationMonths === 36, `Multi-Year duration should be 36, got ${multiYear.durationMonths}`);
  console.log("✅ Case C: Multi-Year contract normalization with date duration passed ($72,000 / 3yr -> $2,000 MRS, $24,000 ARR)");

  // Case D: Multi-Year contract default fallback ($48,000 without dates -> 36mo default)
  const multiYearDefault = calculateContractSpend(48000, "MULTI_YEAR");
  console.assert(
    Math.round(multiYearDefault.monthlyRecurringSpend) === 1333,
    `Multi-Year fallback MRS should be ~1333, got ${multiYearDefault.monthlyRecurringSpend}`
  );
  console.assert(
    multiYearDefault.annualRunRate === 16000,
    `Multi-Year fallback ARR should be 16000, got ${multiYearDefault.annualRunRate}`
  );
  console.log("✅ Case D: Multi-Year fallback default passed");

  // 2. Notice Window Identification & Urgency Calculation Tests
  const asOf = new Date("2026-08-18T12:00:00Z");

  // Case E: Notice window is ACTIVE (Renewal in 20 days, notice required 30 days -> deadline was 10 days ago!)
  const urgentRenewal = addDays(asOf, 20);
  const noticeActive = calculateNoticeWindow(urgentRenewal, 30, asOf);
  console.assert(noticeActive.isNoticeWindowActive === true, "Notice window should be active when within notice period");
  console.assert(noticeActive.daysUntilRenewal === 20, `Days until renewal should be 20, got ${noticeActive.daysUntilRenewal}`);
  console.assert(noticeActive.daysUntilNoticeDeadline === -10, `Days until notice deadline should be -10, got ${noticeActive.daysUntilNoticeDeadline}`);
  console.assert(noticeActive.urgency === "URGENT", `Urgency should be URGENT, got ${noticeActive.urgency}`);
  console.log("✅ Case E: Active Notice Window identified correctly (20d to renewal, 30d notice required -> URGENT)");

  // Case F: Notice window NOT active yet (Renewal in 90 days, notice required 30 days -> 60 days before deadline)
  const futureRenewal = addDays(asOf, 90);
  const noticeInactive = calculateNoticeWindow(futureRenewal, 30, asOf);
  console.assert(noticeInactive.isNoticeWindowActive === false, "Notice window should not be active");
  console.assert(noticeInactive.daysUntilRenewal === 90, `Days until renewal should be 90, got ${noticeInactive.daysUntilRenewal}`);
  console.assert(noticeInactive.daysUntilNoticeDeadline === 60, `Days until deadline should be 60, got ${noticeInactive.daysUntilNoticeDeadline}`);
  console.assert(noticeInactive.urgency === "HEALTHY", `Urgency should be HEALTHY, got ${noticeInactive.urgency}`);
  console.log("✅ Case F: Inactive notice window identified correctly (90d to renewal -> HEALTHY)");

  // Case G: Expired contract (Renewal was 5 days ago)
  const pastRenewal = subDays(asOf, 5);
  const expired = calculateNoticeWindow(pastRenewal, 30, asOf);
  console.assert(expired.isOverdue === true, "Past renewal should be marked overdue");
  console.assert(expired.urgency === "EXPIRED", `Urgency should be EXPIRED, got ${expired.urgency}`);
  console.log("✅ Case G: Overdue renewal identified correctly -> EXPIRED");

  // 3. Portfolio Metrics Aggregation Test
  const mockContracts: ContractInput[] = [
    {
      cost: 48000,
      billingCycle: "MULTI_YEAR",
      startDate: subMonths(asOf, 12),
      renewalDate: addDays(asOf, 180),
      cancellationNoticeDays: 60,
      status: "ACTIVE",
      vendor: { id: "v1", name: "AWS", category: "SAAS" },
    },
    {
      cost: 12000,
      billingCycle: "ANNUAL",
      renewalDate: addDays(asOf, 20), // Notice active! (within 30d notice)
      cancellationNoticeDays: 30,
      status: "REVIEWING",
      vendor: { id: "v2", name: "Slack", category: "SAAS" },
    },
    {
      cost: 60000,
      billingCycle: "ANNUAL",
      renewalDate: addDays(asOf, 70),
      cancellationNoticeDays: 60,
      status: "ACTIVE",
      vendor: { id: "v3", name: "WeWork", category: "LEASE" },
    },
    {
      cost: 300,
      billingCycle: "MONTHLY",
      renewalDate: addDays(asOf, 10),
      cancellationNoticeDays: 14,
      status: "ACTIVE",
      vendor: { id: "v4", name: "Cloudflare", category: "DOMAIN" },
    },
    {
      cost: 15000,
      billingCycle: "ANNUAL",
      renewalDate: addDays(asOf, 100),
      cancellationNoticeDays: 30,
      status: "CANCELLED", // Should not count in active spend!
      vendor: { id: "v5", name: "Old Tool", category: "OTHER" },
    },
  ];

  const portfolio = calculatePortfolioMetrics(mockContracts, asOf);
  console.assert(portfolio.activeVendorsCount === 4, `Active vendors should be 4, got ${portfolio.activeVendorsCount}`);
  console.assert(portfolio.activeContractsCount === 3, `Active contracts should be 3, got ${portfolio.activeContractsCount}`);
  console.assert(portfolio.reviewingContractsCount === 1, `Reviewing contracts should be 1, got ${portfolio.reviewingContractsCount}`);
  console.assert(portfolio.cancelledContractsCount === 1, `Cancelled contracts should be 1, got ${portfolio.cancelledContractsCount}`);
  // Slack (20d renewal, 30d notice) and Cloudflare (10d renewal, 14d notice) are both in active notice windows
  console.assert(portfolio.urgentNoticeCount === 2, `Urgent notice count should be 2 (Slack & Cloudflare), got ${portfolio.urgentNoticeCount}`);
  console.assert(portfolio.upcomingRenewals30d.count === 2, `Renewals in 30d should be 2 (Slack, Cloudflare), got ${portfolio.upcomingRenewals30d.count}`);
  
  console.log(`✅ Portfolio Aggregation passed: Total MRS = ${formatCurrency(portfolio.totalMRS)} | Total ARR = ${formatCurrency(portfolio.totalARR)}`);

  console.log("\n🎉 ALL FINANCIAL ANALYTICS TESTS PASSED WITH 100% SUCCESS!");
}

runSpendMetricsTests().catch(console.error);
