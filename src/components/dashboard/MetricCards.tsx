"use client";

import React from "react";
import { Building2, AlertTriangle, Wallet, TrendingUp, Sparkles, Box, ArrowUpRight } from "lucide-react";
import { PortfolioMetrics, formatCurrency } from "@/lib/spendMetrics";

interface MetricCardsProps {
  metrics: PortfolioMetrics;
  onUrgentClick?: () => void;
  onUpcomingClick?: () => void;
}

export function MetricCards({ metrics, onUrgentClick, onUpcomingClick }: MetricCardsProps) {
  const formattedMRS = formatCurrency(metrics.totalMRS);
  const formattedARR = formatCurrency(metrics.totalARR);
  const formatted30dVolume = formatCurrency(metrics.upcomingRenewals30d.totalSpend);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* 1. Monthly Recurring Spend (MRS) */}
      <div className="dokan-card dokan-card-hover p-5 flex items-center justify-between">
        <div className="space-y-1">
          <div className="text-2xl font-extrabold text-slate-800 dark:text-white tracking-tight">
            {formattedMRS}
          </div>
          <p className="text-xs font-semibold text-slate-400">Total Monthly Spend (MRS)</p>
          <div className="flex items-center gap-1 text-[11px] font-medium text-blue-600 dark:text-blue-400 pt-0.5">
            <TrendingUp className="w-3 h-3" />
            <span>Normalized Run-Rate</span>
          </div>
        </div>

        {/* Soft Blue Icon Box */}
        <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-900/40 border border-blue-100 dark:border-blue-800 flex items-center justify-center text-blue-500 dark:text-blue-400 shadow-sm flex-shrink-0">
          <Box className="w-6 h-6" />
        </div>
      </div>

      {/* 2. Active Managed Vendors */}
      <div className="dokan-card dokan-card-hover p-5 flex items-center justify-between">
        <div className="space-y-1">
          <div className="text-2xl font-extrabold text-slate-800 dark:text-white tracking-tight">
            {metrics.activeVendorsCount}
          </div>
          <p className="text-xs font-semibold text-slate-400">Active Managed Vendors</p>
          <div className="flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400 pt-0.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            <span>{metrics.activeContractsCount} active contracts</span>
          </div>
        </div>

        {/* Soft Emerald Icon Box */}
        <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-900/40 border border-emerald-100 dark:border-emerald-800 flex items-center justify-center text-emerald-500 dark:text-emerald-400 shadow-sm flex-shrink-0">
          <Building2 className="w-6 h-6" />
        </div>
      </div>

      {/* 3. Urgent Notice Action Required Alert */}
      <div
        onClick={onUrgentClick}
        className={`dokan-card dokan-card-hover p-5 flex items-center justify-between cursor-pointer transition ${
          metrics.urgentNoticeCount > 0
            ? "border-purple-200 dark:border-purple-800 bg-gradient-to-br from-white dark:from-slate-900 via-white dark:via-slate-900 to-purple-50/40 dark:to-purple-950/20"
            : ""
        }`}
      >
        <div className="space-y-1">
          <div className="text-2xl font-extrabold text-slate-800 dark:text-white tracking-tight flex items-center gap-2">
            {metrics.urgentNoticeCount}
            {metrics.urgentNoticeCount > 0 && (
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-purple-600"></span>
              </span>
            )}
          </div>
          <p className="text-xs font-semibold text-slate-400">Urgent Notice Action Required</p>
          <div className="text-[11px] font-medium text-purple-600 dark:text-purple-400 pt-0.5 flex items-center gap-0.5">
            <span>Inside Opt-out Window</span>
            <ArrowUpRight className="w-3 h-3" />
          </div>
        </div>

        {/* Soft Purple Icon Box */}
        <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-900/40 border border-purple-100 dark:border-purple-800 flex items-center justify-center text-purple-500 dark:text-purple-400 shadow-sm flex-shrink-0">
          <AlertTriangle className="w-6 h-6" />
        </div>
      </div>

      {/* 4. Signature Floating Highlight Card (Yellow Profit Card Aesthetic) */}
      <div className="dokan-floating-card p-5 flex items-center justify-between relative overflow-hidden bg-gradient-to-br from-white dark:from-slate-900 via-white dark:via-slate-900 to-amber-50/50 dark:to-amber-950/30">
        <div className="space-y-1">
          <div className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            {formattedARR}
          </div>
          <p className="text-xs font-bold text-amber-700/80 dark:text-amber-400">Annualized Run-Rate (ARR)</p>
          <div className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 pt-0.5 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>30d Volume: {formatted30dVolume}</span>
          </div>
        </div>

        {/* Glowing Amber Wallet Icon Box */}
        <div className="w-12 h-12 rounded-2xl bg-amber-100/80 dark:bg-amber-900/50 border border-amber-200 dark:border-amber-700 flex items-center justify-center text-amber-600 dark:text-amber-300 shadow-md shadow-amber-200/50 flex-shrink-0">
          <Wallet className="w-6 h-6" />
        </div>
      </div>
    </div>
  );
}
