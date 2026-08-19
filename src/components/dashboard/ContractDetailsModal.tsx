"use client";

import React from "react";
import {
  X,
  Building2,
  Calendar,
  DollarSign,
  Clock,
  ShieldCheck,
  Globe,
  Mail,
  User,
  AlertTriangle,
  FileText,
  ExternalLink,
  Edit2,
  CheckCircle2,
} from "lucide-react";
import {
  formatCurrency,
  calculateContractSpend,
  calculateNoticeWindow,
} from "@/lib/spendMetrics";

interface ContractDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  contract: any | null;
  onEdit: (contract: any) => void;
}

export function ContractDetailsModal({
  isOpen,
  onClose,
  contract,
  onEdit,
}: ContractDetailsModalProps) {
  if (!isOpen || !contract) return null;

  const now = new Date();
  const numericCost = Number(contract.cost) || 0;
  const spend = calculateContractSpend(
    numericCost,
    contract.billingCycle,
    contract.startDate,
    contract.renewalDate
  );
  const notice = calculateNoticeWindow(
    contract.renewalDate,
    contract.cancellationNoticeDays || 30,
    now
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-800/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-50 dark:bg-blue-900/40 border border-blue-100 dark:border-blue-800 flex items-center justify-center text-blue-600 dark:text-blue-400 font-extrabold text-sm shadow-sm">
              {contract.vendor?.name?.substring(0, 2).toUpperCase() || "VN"}
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                {contract.vendor?.name || "Contract Terms"}
              </h2>
              <p className="text-xs text-slate-400">
                {contract.vendor?.category} • Agreement ID: {contract.id?.substring(0, 8)}...
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                onClose();
                onEdit(contract);
              }}
              className="px-3 py-1.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition flex items-center gap-1"
            >
              <Edit2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" /> Edit
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-800 dark:hover:text-white rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-6 overflow-y-auto text-slate-700 dark:text-slate-300 text-xs">
          {/* Urgent Notice Alert Banner if inside notice window */}
          {notice.isNoticeWindowActive && (
            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 flex-shrink-0 mt-0.5" />
              <div>
                <div className="font-extrabold text-sm text-slate-900 dark:text-white">
                  Urgent: Contract Inside Cancellation Notice Window!
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  Notice deadline was{" "}
                  <strong>
                    {new Date(notice.cancellationDeadline).toLocaleDateString("en-US", {
                      month: "long",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </strong>
                  . The contract renews in {notice.daysUntilRenewal} days. Take action immediately to avoid automatic rollover.
                </p>
              </div>
            </div>
          )}

          {/* Section 1: Financial Run-Rate Calculations */}
          <div className="space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Commercial &amp; Financial Analytics
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <div className="text-[10px] text-slate-400 font-medium">Stated Cost</div>
                <div className="text-base font-extrabold text-slate-900 dark:text-white mt-0.5">
                  {formatCurrency(numericCost, contract.currency)}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold">{contract.billingCycle}</div>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <div className="text-[10px] text-slate-400 font-medium">Normalized MRS</div>
                <div className="text-base font-extrabold text-blue-600 dark:text-blue-400 mt-0.5">
                  {formatCurrency(spend.monthlyRecurringSpend, contract.currency)}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">Monthly Run-Rate</div>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <div className="text-[10px] text-slate-400 font-medium">Annual Run-Rate (ARR)</div>
                <div className="text-base font-extrabold text-slate-900 dark:text-white mt-0.5">
                  {formatCurrency(spend.annualRunRate, contract.currency)}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">MRS × 12</div>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <div className="text-[10px] text-slate-400 font-medium">Auto-Renewal Clause</div>
                <div className="text-sm font-bold text-slate-800 dark:text-slate-200 mt-0.5 flex items-center gap-1">
                  {contract.autoRenews ? (
                    <span className="text-amber-600 dark:text-amber-400">Enabled (Auto-renews)</span>
                  ) : (
                    <span className="text-slate-500 dark:text-slate-400">Manual Expire</span>
                  )}
                </div>
                <div className="text-[10px] text-slate-400">Status: {contract.status}</div>
              </div>
            </div>
          </div>

          {/* Section 2: Timeline & Deadlines */}
          <div className="space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Renewal Timeline &amp; Opt-out Deadlines
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <div className="text-[10px] text-slate-400 font-medium">Start / Execution Date</div>
                <div className="font-bold text-slate-800 dark:text-slate-200 mt-1">
                  {contract.startDate
                    ? new Date(contract.startDate).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })
                    : "Not specified"}
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <div className="text-[10px] text-slate-400 font-medium">Renewal Date</div>
                <div className="font-bold text-slate-800 dark:text-slate-200 mt-1">
                  {new Date(contract.renewalDate).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">
                  {notice.daysUntilRenewal} days remaining
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <div className="text-[10px] text-slate-400 font-medium">Cancellation Deadline</div>
                <div
                  className={`font-bold mt-1 ${
                    notice.isNoticeWindowActive ? "text-rose-600 dark:text-rose-400" : "text-slate-800 dark:text-slate-200"
                  }`}
                >
                  {new Date(notice.cancellationDeadline).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">
                  {contract.cancellationNoticeDays || 30} days notice required
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Vendor Metadata */}
          <div className="space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Vendor Profile &amp; Contact
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="font-extrabold text-slate-900 dark:text-white text-sm">
                    {contract.vendor?.name}
                  </span>
                  <span className="ml-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-800">
                    {contract.vendor?.category}
                  </span>
                </div>
                {contract.vendor?.website && (
                  <a
                    href={contract.vendor.website}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 font-semibold"
                  >
                    <Globe className="w-3.5 h-3.5" /> Visit Vendor Website
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>

              {contract.vendor?.supportContact && (
                <div className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1.5 pt-1 border-t border-slate-200/80 dark:border-slate-700">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  <span>Support / Account Rep: {contract.vendor.supportContact}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-50/70 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <span className="text-xs text-slate-400">
            Tenant: <strong className="text-slate-800 dark:text-white">{contract.organization?.name || "Acme Technologies Inc."}</strong>
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-full text-xs font-semibold bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
