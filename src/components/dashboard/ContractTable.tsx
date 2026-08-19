"use client";

import React, { useState, useMemo } from "react";
import {
  Search,
  ArrowUpDown,
  Clock,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  MoreVertical,
  Edit2,
  Trash2,
  Eye,
  Plus,
  ShieldAlert,
  Calendar,
  DollarSign,
  Download,
  Sparkles,
  ChevronDown,
} from "lucide-react";
import {
  formatCurrency,
  calculateContractSpend,
  calculateNoticeWindow,
  ContractStatus,
  VendorCategory,
} from "@/lib/spendMetrics";

interface ContractTableProps {
  contracts: any[];
  vendors: any[];
  onAddContract: () => void;
  onEditContract: (contract: any) => void;
  onViewContract: (contract: any) => void;
  onDeleteContract: (contractId: string) => void;
  onUpdateStatus: (contractId: string, status: ContractStatus) => Promise<void>;
  selectedCategory?: string;
  onCategoryChange?: (category: string) => void;
}

type SortField = "renewalDate" | "cost" | "noticeDeadline" | "vendor" | "status";
type SortDirection = "asc" | "desc";

export function ContractTable({
  contracts,
  vendors,
  onAddContract,
  onEditContract,
  onViewContract,
  onDeleteContract,
  onUpdateStatus,
  selectedCategory = "ALL",
  onCategoryChange,
}: ContractTableProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [sortField, setSortField] = useState<SortField>("renewalDate");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const [statusUpdatingId, setStatusUpdatingId] = useState<string | null>(null);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const filteredAndSortedContracts = useMemo(() => {
    return contracts
      .filter((c) => {
        const matchesCategory =
          selectedCategory === "ALL" || c.vendor?.category === selectedCategory;
        const matchesStatus =
          statusFilter === "ALL" || c.status === statusFilter;
        const matchesSearch =
          c.vendor?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          c.vendor?.category?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          c.ownerUser?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          c.billingCycle?.toLowerCase().includes(searchTerm.toLowerCase());

        return matchesCategory && matchesStatus && matchesSearch;
      })
      .sort((a, b) => {
        const multiplier = sortDirection === "asc" ? 1 : -1;
        if (sortField === "renewalDate") {
          return (
            (new Date(a.renewalDate).getTime() - new Date(b.renewalDate).getTime()) * multiplier
          );
        }
        if (sortField === "cost") {
          return (Number(a.cost) - Number(b.cost)) * multiplier;
        }
        if (sortField === "vendor") {
          return (a.vendor?.name || "").localeCompare(b.vendor?.name || "") * multiplier;
        }
        if (sortField === "status") {
          return (a.status || "").localeCompare(b.status || "") * multiplier;
        }
        return 0;
      });
  }, [contracts, selectedCategory, statusFilter, searchTerm, sortField, sortDirection]);

  const handleCycleStatus = async (contract: any, e: React.MouseEvent) => {
    e.stopPropagation();
    setStatusUpdatingId(contract.id);

    const nextStatusMap: Record<ContractStatus, ContractStatus> = {
      ACTIVE: "REVIEWING",
      REVIEWING: "CANCELLED",
      CANCELLED: "ACTIVE",
    };

    const nextStatus = nextStatusMap[contract.status as ContractStatus] || "ACTIVE";
    try {
      await onUpdateStatus(contract.id, nextStatus);
    } finally {
      setStatusUpdatingId(null);
    }
  };

  const avatarColors = [
    { bg: "bg-rose-100 dark:bg-rose-900/40", text: "text-rose-600 dark:text-rose-400", border: "border-rose-200 dark:border-rose-800" },
    { bg: "bg-sky-100 dark:bg-sky-900/40", text: "text-sky-600 dark:text-sky-400", border: "border-sky-200 dark:border-sky-800" },
    { bg: "bg-amber-100 dark:bg-amber-900/40", text: "text-amber-600 dark:text-amber-400", border: "border-amber-200 dark:border-amber-800" },
    { bg: "bg-purple-100 dark:bg-purple-900/40", text: "text-purple-600 dark:text-purple-400", border: "border-purple-200 dark:border-purple-800" },
    { bg: "bg-emerald-100 dark:bg-emerald-900/40", text: "text-emerald-600 dark:text-emerald-400", border: "border-emerald-200 dark:border-emerald-800" },
  ];

  return (
    <div className="dokan-card p-6 space-y-5">
      {/* Top Bar */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
        <div>
          <h3 className="font-extrabold text-slate-800 dark:text-white text-base flex items-center gap-2">
            <span>Managed Vendor Contracts</span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              {filteredAndSortedContracts.length}
            </span>
          </h3>
          <p className="text-xs text-slate-400">
            Real-time renewal tracking, opt-out notice windows, and commercial terms
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Search Bar */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search contracts..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full pl-9 pr-3.5 py-1.5 text-xs text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:border-blue-500 transition w-44 sm:w-56"
            />
          </div>

          {/* Status Dropdown */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 focus:outline-none focus:border-blue-500"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active Only</option>
            <option value="REVIEWING">Reviewing Only</option>
            <option value="CANCELLED">Cancelled Only</option>
          </select>

          {/* Export Action Buttons */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-full border border-slate-200 dark:border-slate-700">
            <a
              href="/api/contracts/export?format=csv"
              target="_blank"
              download
              className="px-3 py-1 rounded-full text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition flex items-center gap-1"
              title="Download CSV Ledger"
            >
              <Download className="w-3 h-3" /> CSV
            </a>
            <a
              href="/api/contracts/export?format=json"
              target="_blank"
              download
              className="px-3 py-1 rounded-full text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition"
              title="Download JSON Ledger"
            >
              JSON
            </a>
          </div>

          {/* Add Contract Button */}
          <button
            onClick={onAddContract}
            className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold px-4 py-2 rounded-full transition flex items-center gap-1.5 shadow-md shadow-blue-500/25"
          >
            <Plus className="w-3.5 h-3.5" /> Add Contract
          </button>
        </div>
      </div>

      {/* Category Pills Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {["ALL", "SAAS", "INSURANCE", "LEASE", "DOMAIN", "OTHER"].map((cat) => (
          <button
            key={cat}
            onClick={() => onCategoryChange && onCategoryChange(cat)}
            className={`px-3.5 py-1 rounded-full text-xs font-semibold transition whitespace-nowrap ${
              selectedCategory === cat
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Clean Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-slate-50/80 dark:bg-slate-800/80 text-slate-400 font-bold uppercase tracking-wider text-[10px] border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th className="py-3 px-4 w-10 text-center">No.</th>
              <th
                onClick={() => handleSort("vendor")}
                className="py-3 px-4 cursor-pointer hover:text-slate-700 dark:hover:text-slate-200 transition"
              >
                <div className="flex items-center gap-1">
                  <span>Vendor &amp; Agreement</span>
                  <ArrowUpDown className="w-3 h-3" />
                </div>
              </th>
              <th
                onClick={() => handleSort("cost")}
                className="py-3 px-4 cursor-pointer hover:text-slate-700 dark:hover:text-slate-200 transition"
              >
                <div className="flex items-center gap-1">
                  <span>Spend (Cost / MRS)</span>
                  <ArrowUpDown className="w-3 h-3" />
                </div>
              </th>
              <th
                onClick={() => handleSort("renewalDate")}
                className="py-3 px-4 cursor-pointer hover:text-slate-700 dark:hover:text-slate-200 transition"
              >
                <div className="flex items-center gap-1">
                  <span>Renewal Date &amp; Notice</span>
                  <ArrowUpDown className="w-3 h-3" />
                </div>
              </th>
              <th className="py-3 px-4 text-center">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
            {filteredAndSortedContracts.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center py-12 text-slate-400">
                  No contracts found matching your filters.
                </td>
              </tr>
            ) : (
              filteredAndSortedContracts.map((c, index) => {
                const now = new Date();
                const numericCost = Number(c.cost) || 0;
                const spend = calculateContractSpend(numericCost, c.billingCycle, c.startDate, c.renewalDate);
                const notice = calculateNoticeWindow(c.renewalDate, c.cancellationNoticeDays || 30, now);

                const avatarStyle = avatarColors[index % avatarColors.length];

                return (
                  <tr
                    key={c.id}
                    onClick={() => onViewContract(c)}
                    className={`hover:bg-blue-50/40 dark:hover:bg-blue-950/30 cursor-pointer transition ${
                      notice.isNoticeWindowActive
                        ? "bg-rose-50/30 dark:bg-rose-950/20"
                        : ""
                    }`}
                  >
                    {/* 1. Index No. */}
                    <td className="py-4 px-4 font-semibold text-slate-400 text-center">
                      {index + 1}
                    </td>

                    {/* 2. Vendor Name with Avatar Chip */}
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-9 h-9 rounded-2xl flex items-center justify-center font-extrabold text-xs shadow-sm ${avatarStyle.bg} ${avatarStyle.text} border ${avatarStyle.border} flex-shrink-0`}
                        >
                          {c.vendor?.name?.substring(0, 2).toUpperCase() || "VN"}
                        </div>
                        <div>
                          <div className="font-extrabold text-slate-900 dark:text-white text-xs">
                            {c.vendor?.name || "Unnamed Vendor"}
                          </div>
                          <div className="text-[10px] font-semibold text-slate-400 flex items-center gap-1.5 mt-0.5">
                            <span className="text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 px-1.5 py-0.2 rounded border border-blue-100 dark:border-blue-900">
                              {c.vendor?.category}
                            </span>
                            <span>•</span>
                            <span>{c.billingCycle}</span>
                            {c.autoRenews && <span className="text-emerald-600 dark:text-emerald-400">Auto-renews</span>}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* 3. Spend: Total Cost & Normalized MRS */}
                    <td className="py-4 px-4">
                      <div className="font-extrabold text-slate-900 dark:text-white text-xs">
                        {formatCurrency(numericCost, c.currency)}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5 font-medium">
                        {formatCurrency(spend.monthlyRecurringSpend, c.currency)} / mo
                      </div>
                    </td>

                    {/* 4. Renewal & Notice Window Deadline */}
                    <td className="py-4 px-4">
                      <div className="font-bold text-slate-800 dark:text-slate-200 text-xs flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>
                          {new Date(c.renewalDate).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </span>
                        <span className="text-[10px] font-semibold text-slate-400">
                          ({notice.daysUntilRenewal}d)
                        </span>
                      </div>
                      <div className="text-[10px] mt-0.5 font-semibold flex items-center gap-1">
                        <span className="text-slate-400">Notice Cutoff:</span>
                        <span
                          className={
                            notice.isNoticeWindowActive
                              ? "text-rose-600 dark:text-rose-400 font-bold"
                              : "text-slate-600 dark:text-slate-300"
                          }
                        >
                          {new Date(notice.cancellationDeadline).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                          })}
                        </span>
                      </div>
                    </td>

                    {/* 5. Status Pill */}
                    <td className="py-4 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={(e) => handleCycleStatus(c, e)}
                        disabled={statusUpdatingId === c.id}
                        title="Click to cycle status"
                        className={`px-3 py-1 rounded-full text-[11px] font-bold transition shadow-sm ${
                          notice.isNoticeWindowActive
                            ? "bg-rose-100 dark:bg-rose-950/40 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-800"
                            : c.status === "ACTIVE"
                            ? "bg-sky-100 dark:bg-sky-950/40 text-sky-600 dark:text-sky-300 border border-sky-200 dark:border-sky-800"
                            : c.status === "REVIEWING"
                            ? "bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700"
                        }`}
                      >
                        {statusUpdatingId === c.id
                          ? "Updating..."
                          : notice.isNoticeWindowActive
                          ? "Notice Active"
                          : c.status === "ACTIVE"
                          ? "In active"
                          : c.status}
                      </button>
                    </td>

                    {/* 6. Row Action Buttons */}
                    <td className="py-4 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => onViewContract(c)}
                          className="p-1.5 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg hover:bg-blue-50 dark:hover:bg-slate-800 transition"
                          title="Inspect Details"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onEditContract(c)}
                          className="p-1.5 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg hover:bg-blue-50 dark:hover:bg-slate-800 transition"
                          title="Edit Contract"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onDeleteContract(c.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg hover:bg-rose-50 dark:hover:bg-slate-800 transition"
                          title="Delete Contract"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
