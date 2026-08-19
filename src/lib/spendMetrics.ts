import { differenceInCalendarDays, differenceInMonths, subDays } from "date-fns";

export type BillingCycle = "MONTHLY" | "ANNUAL" | "MULTI_YEAR";
export type ContractStatus = "ACTIVE" | "REVIEWING" | "CANCELLED";
export type VendorCategory = "SAAS" | "INSURANCE" | "LEASE" | "DOMAIN" | "OTHER";
export type UrgencyLevel = "EXPIRED" | "URGENT" | "WARNING" | "HEALTHY";

export interface ContractSpendResult {
  monthlyRecurringSpend: number; // MRS
  annualRunRate: number; // ARR
  durationMonths: number;
}

export interface NoticeWindowResult {
  cancellationDeadline: Date;
  daysUntilRenewal: number;
  daysUntilNoticeDeadline: number;
  isNoticeWindowActive: boolean;
  isOverdue: boolean;
  urgency: UrgencyLevel;
}

export interface CategoryMetric {
  category: VendorCategory;
  count: number;
  totalAnnualSpend: number;
  totalMonthlySpend: number;
  percentageOfTotal: number;
}

export interface ContractInput {
  id?: string;
  cost: number;
  currency?: string;
  billingCycle: BillingCycle;
  startDate?: Date | string;
  renewalDate: Date | string;
  cancellationNoticeDays: number;
  status: ContractStatus;
  vendor?: {
    id?: string;
    name?: string;
    category?: VendorCategory;
  } | null;
}

export interface PortfolioMetrics {
  totalMRS: number; // Total Monthly Recurring Spend
  totalARR: number; // Total Annual Run-Rate
  activeContractsCount: number;
  reviewingContractsCount: number;
  cancelledContractsCount: number;
  activeVendorsCount: number;
  upcomingRenewals30d: {
    count: number;
    totalSpend: number;
  };
  upcomingRenewals60d: {
    count: number;
    totalSpend: number;
  };
  upcomingRenewals90d: {
    count: number;
    totalSpend: number;
  };
  urgentNoticeCount: number;
  categories: CategoryMetric[];
}

/**
 * 1. Calculate Monthly Recurring Spend (MRS) and Annual Run-Rate (ARR)
 * - Monthly contracts: cost * 1
 * - Annual contracts: cost / 12
 * - Multi-Year contracts: cost / durationMonths (or cost / 36 default)
 */
export function calculateContractSpend(
  cost: number,
  billingCycle: BillingCycle,
  startDate?: Date | string,
  renewalDate?: Date | string
): ContractSpendResult {
  const numericCost = Number(cost) || 0;

  if (billingCycle === "MONTHLY") {
    const mrs = numericCost;
    return {
      monthlyRecurringSpend: Math.round(mrs * 100) / 100,
      annualRunRate: Math.round(mrs * 12 * 100) / 100,
      durationMonths: 1,
    };
  }

  if (billingCycle === "ANNUAL") {
    const mrs = numericCost / 12;
    return {
      monthlyRecurringSpend: Math.round(mrs * 100) / 100,
      annualRunRate: Math.round(numericCost * 100) / 100,
      durationMonths: 12,
    };
  }

  // MULTI_YEAR
  let durationMonths = 36; // Default to 3-year standard multi-year contract
  if (startDate && renewalDate) {
    const start = new Date(startDate);
    const renewal = new Date(renewalDate);
    const diffMonths = differenceInMonths(renewal, start);
    if (diffMonths >= 12) {
      durationMonths = diffMonths;
    }
  }

  const mrs = numericCost / durationMonths;
  const arr = mrs * 12;

  return {
    monthlyRecurringSpend: Math.round(mrs * 100) / 100,
    annualRunRate: Math.round(arr * 100) / 100,
    durationMonths,
  };
}

/**
 * 2. Identify contracts entering their "Notice Window" and calculate countdowns
 * Notice Window is active when: current_date >= (renewalDate - cancellationNoticeDays) AND current_date <= renewalDate
 */
export function calculateNoticeWindow(
  renewalDate: Date | string,
  cancellationNoticeDays: number,
  asOfDate: Date = new Date()
): NoticeWindowResult {
  const renewal = new Date(renewalDate);
  const noticeDays = Math.max(0, Number(cancellationNoticeDays) || 0);
  const cancellationDeadline = subDays(renewal, noticeDays);

  const daysUntilRenewal = differenceInCalendarDays(renewal, asOfDate);
  const daysUntilNoticeDeadline = differenceInCalendarDays(cancellationDeadline, asOfDate);

  // Notice window is active if we have reached or passed the cancellation deadline, but renewal has not yet elapsed
  const isNoticeWindowActive = daysUntilNoticeDeadline <= 0 && daysUntilRenewal >= 0;
  const isOverdue = daysUntilRenewal < 0;

  let urgency: UrgencyLevel = "HEALTHY";
  if (isOverdue) {
    urgency = "EXPIRED";
  } else if (isNoticeWindowActive || daysUntilRenewal <= 14) {
    urgency = "URGENT";
  } else if (daysUntilRenewal <= 45 || daysUntilNoticeDeadline <= 15) {
    urgency = "WARNING";
  }

  return {
    cancellationDeadline,
    daysUntilRenewal,
    daysUntilNoticeDeadline,
    isNoticeWindowActive,
    isOverdue,
    urgency,
  };
}

/**
 * 3. Aggregate portfolio metrics across all contracts
 */
export function calculatePortfolioMetrics(
  contracts: ContractInput[],
  asOfDate: Date = new Date()
): PortfolioMetrics {
  let totalMRS = 0;
  let totalARR = 0;
  let activeContractsCount = 0;
  let reviewingContractsCount = 0;
  let cancelledContractsCount = 0;
  let urgentNoticeCount = 0;

  const activeVendorSet = new Set<string>();

  let renewals30dCount = 0;
  let renewals30dSpend = 0;
  let renewals60dCount = 0;
  let renewals60dSpend = 0;
  let renewals90dCount = 0;
  let renewals90dSpend = 0;

  const categorySpendMap: Record<VendorCategory, { annualSpend: number; monthlySpend: number; count: number }> = {
    SAAS: { annualSpend: 0, monthlySpend: 0, count: 0 },
    INSURANCE: { annualSpend: 0, monthlySpend: 0, count: 0 },
    LEASE: { annualSpend: 0, monthlySpend: 0, count: 0 },
    DOMAIN: { annualSpend: 0, monthlySpend: 0, count: 0 },
    OTHER: { annualSpend: 0, monthlySpend: 0, count: 0 },
  };

  for (const c of contracts) {
    const isCancelled = c.status === "CANCELLED";
    if (c.status === "ACTIVE") activeContractsCount++;
    else if (c.status === "REVIEWING") reviewingContractsCount++;
    else if (isCancelled) cancelledContractsCount++;

    const spend = calculateContractSpend(c.cost, c.billingCycle, c.startDate, c.renewalDate);
    const notice = calculateNoticeWindow(c.renewalDate, c.cancellationNoticeDays, asOfDate);

    // Only count active & reviewing contracts in active financial metrics
    if (!isCancelled) {
      totalMRS += spend.monthlyRecurringSpend;
      totalARR += spend.annualRunRate;

      if (c.vendor?.id || c.vendor?.name) {
        activeVendorSet.add(c.vendor.id || c.vendor.name || "");
      }

      if (notice.isNoticeWindowActive) {
        urgentNoticeCount++;
      }

      // Upcoming renewal windows
      if (notice.daysUntilRenewal >= 0 && notice.daysUntilRenewal <= 30) {
        renewals30dCount++;
        renewals30dSpend += spend.annualRunRate;
      }
      if (notice.daysUntilRenewal >= 0 && notice.daysUntilRenewal <= 60) {
        renewals60dCount++;
        renewals60dSpend += spend.annualRunRate;
      }
      if (notice.daysUntilRenewal >= 0 && notice.daysUntilRenewal <= 90) {
        renewals90dCount++;
        renewals90dSpend += spend.annualRunRate;
      }

      // Category breakdown
      const cat: VendorCategory = c.vendor?.category || "OTHER";
      if (categorySpendMap[cat]) {
        categorySpendMap[cat].annualSpend += spend.annualRunRate;
        categorySpendMap[cat].monthlySpend += spend.monthlyRecurringSpend;
        categorySpendMap[cat].count += 1;
      }
    }
  }

  // Compute category percentages
  const categories: CategoryMetric[] = (Object.keys(categorySpendMap) as VendorCategory[]).map((cat) => {
    const item = categorySpendMap[cat];
    const percentage = totalARR > 0 ? (item.annualSpend / totalARR) * 100 : 0;
    return {
      category: cat,
      count: item.count,
      totalAnnualSpend: Math.round(item.annualSpend * 100) / 100,
      totalMonthlySpend: Math.round(item.monthlySpend * 100) / 100,
      percentageOfTotal: Math.round(percentage * 10) / 10,
    };
  }).sort((a, b) => b.totalAnnualSpend - a.totalAnnualSpend);

  return {
    totalMRS: Math.round(totalMRS * 100) / 100,
    totalARR: Math.round(totalARR * 100) / 100,
    activeContractsCount,
    reviewingContractsCount,
    cancelledContractsCount,
    activeVendorsCount: activeVendorSet.size,
    upcomingRenewals30d: {
      count: renewals30dCount,
      totalSpend: Math.round(renewals30dSpend * 100) / 100,
    },
    upcomingRenewals60d: {
      count: renewals60dCount,
      totalSpend: Math.round(renewals60dSpend * 100) / 100,
    },
    upcomingRenewals90d: {
      count: renewals90dCount,
      totalSpend: Math.round(renewals90dSpend * 100) / 100,
    },
    urgentNoticeCount,
    categories,
  };
}

/**
 * Format currency amount with commas and symbol
 */
export function formatCurrency(amount: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}
