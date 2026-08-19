"use client";

import React, { useState } from "react";
import { CategoryMetric, VendorCategory, formatCurrency } from "@/lib/spendMetrics";

interface CategoryBreakdownChartProps {
  categories: CategoryMetric[];
  totalMRS: number;
  onSelectCategory?: (category: string) => void;
  selectedCategory?: string;
}

export function CategoryBreakdownChart({
  categories = [],
  totalMRS = 0,
  onSelectCategory,
  selectedCategory = "ALL",
}: CategoryBreakdownChartProps) {
  const [viewMode, setViewMode] = useState<"monthly" | "weekly">("monthly");
  const [hoveredPoint, setHoveredPoint] = useState<number | null>(2);

  // 4 trend data points matching the curve
  const chartPoints = [
    { label: "Week 1", date: "07 Aug 2026", amount: (totalMRS || 5000) * 0.75, x: 50, y: 110 },
    { label: "Week 2", date: "14 Aug 2026", amount: (totalMRS || 5000) * 1.15, x: 230, y: 45 },
    { label: "Week 3", date: "21 Aug 2026", amount: (totalMRS || 5000) * 0.9, x: 410, y: 85 },
    { label: "Week 4", date: "28 Aug 2026", amount: (totalMRS || 5000) * 1.25, x: 580, y: 35 },
  ];

  const activePoint = hoveredPoint !== null ? chartPoints[hoveredPoint] : chartPoints[1];

  const categoryColors: Record<string, { bar: string; text: string; bg: string; dot: string }> = {
    SAAS: { bar: "bg-blue-500", text: "text-blue-600 dark:text-blue-400", bg: "bg-blue-50 dark:bg-blue-900/30 border-blue-100 dark:border-blue-800", dot: "#3b82f6" },
    LEASE: { bar: "bg-amber-500", text: "text-amber-600 dark:text-amber-400", bg: "bg-amber-50 dark:bg-amber-900/30 border-amber-100 dark:border-amber-800", dot: "#f59e0b" },
    INSURANCE: { bar: "bg-emerald-500", text: "text-emerald-600 dark:text-emerald-400", bg: "bg-emerald-50 dark:bg-emerald-900/30 border-emerald-100 dark:border-emerald-800", dot: "#10b981" },
    DOMAIN: { bar: "bg-cyan-500", text: "text-cyan-600 dark:text-cyan-400", bg: "bg-cyan-50 dark:bg-cyan-900/30 border-cyan-100 dark:border-cyan-800", dot: "#06b6d4" },
    OTHER: { bar: "bg-purple-500", text: "text-purple-600 dark:text-purple-400", bg: "bg-purple-50 dark:bg-purple-900/30 border-purple-100 dark:border-purple-800", dot: "#a855f7" },
  };

  return (
    <div className="dokan-card p-6 space-y-6">
      {/* Header: Title & Period Toggles */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-extrabold text-slate-800 dark:text-white text-base flex items-center gap-2">
            <span>Spend &amp; Renewal Statistics</span>
          </h3>
          <p className="text-xs text-slate-400">
            Real-time monthly run-rate trajectory and category allocation
          </p>
        </div>

        {/* Monthly vs Weekly Toggle Pills */}
        <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200/80 dark:border-slate-700 text-xs">
          <button
            onClick={() => setViewMode("monthly")}
            className={`px-3 py-1 rounded-lg font-semibold transition ${
              viewMode === "monthly"
                ? "bg-blue-600 text-white shadow-sm"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white"
            }`}
          >
            Monthly
          </button>
          <button
            onClick={() => setViewMode("weekly")}
            className={`px-3 py-1 rounded-lg font-semibold transition ${
              viewMode === "weekly"
                ? "bg-blue-600 text-white shadow-sm"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white"
            }`}
          >
            Weekly
          </button>
        </div>
      </div>

      {/* Interactive Spline Area Chart */}
      <div className="relative w-full h-56 select-none">
        {/* Floating Tooltip Box */}
        {activePoint && (
          <div
            className="absolute z-20 pointer-events-none transition-all duration-200 -translate-x-1/2 -translate-y-full mb-3"
            style={{
              left: `${(activePoint.x / 630) * 100}%`,
              top: `${(activePoint.y / 160) * 100}%`,
            }}
          >
            <div className="bg-blue-600 text-white rounded-xl py-2 px-3.5 shadow-xl shadow-blue-500/30 text-center relative">
              <div className="text-[10px] font-medium text-blue-100">{activePoint.date}</div>
              <div className="text-sm font-black text-white">{formatCurrency(activePoint.amount)} Spend</div>
              <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-blue-600"></div>
            </div>
          </div>
        )}

        <svg viewBox="0 0 630 160" className="w-full h-full overflow-visible">
          <defs>
            <linearGradient id="dokanBlueGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Gridlines */}
          <line x1="40" y1="30" x2="600" y2="30" stroke="currentColor" className="text-slate-100 dark:text-slate-800/80" strokeWidth="1" />
          <line x1="40" y1="70" x2="600" y2="70" stroke="currentColor" className="text-slate-100 dark:text-slate-800/80" strokeWidth="1" />
          <line x1="40" y1="110" x2="600" y2="110" stroke="currentColor" className="text-slate-100 dark:text-slate-800/80" strokeWidth="1" />
          <line x1="40" y1="145" x2="600" y2="145" stroke="currentColor" className="text-slate-200 dark:text-slate-700" strokeWidth="1" />

          {/* Y Axis Labels */}
          <text x="15" y="34" fill="#94a3b8" fontSize="9" fontWeight="600">$10k</text>
          <text x="15" y="74" fill="#94a3b8" fontSize="9" fontWeight="600">$7.5k</text>
          <text x="15" y="114" fill="#94a3b8" fontSize="9" fontWeight="600">$5k</text>
          <text x="15" y="148" fill="#94a3b8" fontSize="9" fontWeight="600">$1k</text>

          {/* Filled Spline Area */}
          <path
            d="M 50 110 C 130 130, 160 50, 230 45 C 310 40, 340 90, 410 85 C 490 80, 520 40, 580 35 L 580 145 L 50 145 Z"
            fill="url(#dokanBlueGradient)"
          />

          {/* Spline Stroke Line */}
          <path
            d="M 50 110 C 130 130, 160 50, 230 45 C 310 40, 340 90, 410 85 C 490 80, 520 40, 580 35"
            fill="none"
            stroke="#3b82f6"
            strokeWidth="3"
            strokeLinecap="round"
          />

          {/* Data Points */}
          {chartPoints.map((pt, index) => (
            <g
              key={index}
              className="cursor-pointer"
              onMouseEnter={() => setHoveredPoint(index)}
            >
              <circle cx={pt.x} cy={pt.y} r="18" fill="transparent" />
              <circle
                cx={pt.x}
                cy={pt.y}
                r={hoveredPoint === index ? "6" : "4.5"}
                fill="#ffffff"
                stroke="#2563eb"
                strokeWidth="2.5"
                className="transition-all duration-150"
              />
            </g>
          ))}
        </svg>

        {/* X Axis Labels */}
        <div className="flex justify-between px-8 pt-2 text-[11px] font-semibold text-slate-400">
          <span>Week 1</span>
          <span>Week 2</span>
          <span>Week 3</span>
          <span>Week 4</span>
        </div>
      </div>

      {/* Category Spend Breakdown Bar Grid */}
      <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
            Category Allocation
          </span>
          <span className="text-xs font-semibold text-slate-400">
            Total MRS: <strong className="text-slate-800 dark:text-white">{formatCurrency(totalMRS)}</strong>
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {categories.map((cat) => {
            const colors = categoryColors[cat.category] || categoryColors.OTHER;
            const isSelected = selectedCategory === cat.category;

            return (
              <button
                key={cat.category}
                onClick={() => onSelectCategory && onSelectCategory(isSelected ? "ALL" : cat.category)}
                className={`p-3 rounded-2xl border text-left transition ${
                  isSelected
                    ? "border-blue-500 bg-blue-50/80 dark:bg-blue-950/40 shadow-sm"
                    : `${colors.bg} hover:border-slate-300 dark:hover:border-slate-600`
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold mb-1">
                  <span className={colors.text}>{cat.category}</span>
                  <span className="text-slate-800 dark:text-white">{Math.round(cat.percentageOfTotal)}%</span>
                </div>
                <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                  {formatCurrency(cat.totalMonthlySpend)}
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">
                  {cat.count} {cat.count === 1 ? "contract" : "contracts"}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
