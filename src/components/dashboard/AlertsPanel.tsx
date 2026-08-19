"use client";

import React, { useState, useEffect } from "react";
import {
  Bell,
  Mail,
  MessageSquare,
  ShieldCheck,
  Play,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ExternalLink,
  Eye,
  X,
  Send,
  Zap,
} from "lucide-react";
import { renderRenewalAlertEmail } from "@/lib/alerts/emailTemplate";

interface AlertsPanelProps {
  token: string;
  contracts: any[];
  onTriggerAlerts?: () => void;
}

export function AlertsPanel({ token, contracts }: AlertsPanelProps) {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [evalResult, setEvalResult] = useState<any | null>(null);
  const [previewEmailModal, setPreviewEmailModal] = useState<any | null>(null);

  const fetchLogs = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch("/api/alerts/logs?limit=40", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (json.success) {
        setLogs(json.data || []);
      }
    } catch (e) {
      console.error("Fetch alert logs error:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [token]);

  const handleRunEvaluation = async (forceSend = false) => {
    if (!token) return;
    setEvaluating(true);
    setEvalResult(null);
    try {
      const res = await fetch("/api/cron/evaluate-alerts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ forceSend }),
      });
      const json = await res.json();
      if (json.success) {
        setEvalResult(json.data.result);
        await fetchLogs();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setEvaluating(false);
    }
  };

  const handleOpenEmailPreview = (contract: any) => {
    const today = new Date();
    const renewal = new Date(contract.renewalDate);
    const noticeDays = contract.cancellationNoticeDays || 30;
    const deadline = new Date(renewal.getTime() - noticeDays * 24 * 3600 * 1000);
    const daysUntilDeadline = Math.round((deadline.getTime() - today.getTime()) / (24 * 3600 * 1000));
    const daysUntilRenewal = Math.round((renewal.getTime() - today.getTime()) / (24 * 3600 * 1000));

    const emailData = renderRenewalAlertEmail({
      vendorName: contract.vendor?.name || "Sample Vendor",
      vendorCategory: contract.vendor?.category || "SAAS",
      cost: Number(contract.cost),
      currency: contract.currency || "USD",
      billingCycle: contract.billingCycle || "ANNUAL",
      renewalDate: contract.renewalDate,
      cancellationDeadline: deadline,
      daysUntilDeadline,
      daysUntilRenewal,
      isNoticeWindowActive: daysUntilDeadline <= 0 && daysUntilRenewal >= 0,
      autoRenews: contract.autoRenews ?? true,
      organizationName: "Acme Technologies Inc.",
      recipientName: "David Miller",
      recipientEmail: "finance@acme.com",
      contractId: contract.id,
      dashboardUrl: "http://localhost:3000",
    });

    setPreviewEmailModal({
      ...emailData,
      vendorName: contract.vendor?.name,
    });
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Trigger Card */}
      <div className="dokan-card p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-extrabold text-slate-800 dark:text-white flex items-center gap-2">
              <Zap className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              Automated Renewal Alert &amp; Scheduling Engine
            </h2>
            <span className="text-[10px] font-mono uppercase bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800 px-2.5 py-0.5 rounded-full font-bold">
              00:00 UTC Cron Active
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Evaluates contract cancellation deadlines against alert thresholds (90d, 60d, 30d, 14d, 7d, 3d, 1d) with automated deduplication
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => handleRunEvaluation(false)}
            disabled={evaluating}
            className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold px-4 py-2.5 rounded-full transition flex items-center gap-2 shadow-md shadow-blue-500/25"
          >
            {evaluating ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Play className="w-4 h-4 fill-current" />
            )}
            Run Evaluation Now
          </button>

          <button
            onClick={() => handleRunEvaluation(true)}
            disabled={evaluating}
            title="Force evaluation bypassing 24h deduplication"
            className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold px-3.5 py-2.5 rounded-full border border-slate-200 dark:border-slate-700 transition"
          >
            Force Send
          </button>

          <button
            onClick={fetchLogs}
            disabled={loading}
            className="p-2.5 text-slate-400 hover:text-slate-800 dark:hover:text-white bg-slate-100 dark:bg-slate-800 rounded-full border border-slate-200 dark:border-slate-700"
            title="Refresh logs"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin text-blue-600" : ""}`} />
          </button>
        </div>
      </div>

      {/* Evaluation Execution Summary Card */}
      {evalResult && (
        <div className="p-4 rounded-2xl bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-xs text-blue-900 dark:text-blue-300 animate-in fade-in">
          <div className="flex items-center justify-between font-bold mb-2">
            <span className="flex items-center gap-2 text-slate-900 dark:text-white">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              Evaluation Execution Complete ({evalResult.executionTimeMs}ms)
            </span>
            <span className="text-slate-500 dark:text-slate-400 font-normal">
              Timestamp: {new Date().toLocaleTimeString()}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2 border-t border-blue-200/80 dark:border-blue-800/80">
            <div>
              <span className="text-slate-500 dark:text-slate-400 text-[10px] block">Contracts Evaluated:</span>
              <strong className="text-slate-900 dark:text-white text-sm">{evalResult.evaluatedContractsCount}</strong>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 text-[10px] block">Alerts Triggered:</span>
              <strong className="text-amber-600 dark:text-amber-400 text-sm">{evalResult.alertsTriggeredCount}</strong>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 text-[10px] block">Emails Sent:</span>
              <strong className="text-emerald-600 dark:text-emerald-400 text-sm">{evalResult.alertsSentCount}</strong>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 text-[10px] block">Deduplicated/Skipped:</span>
              <strong className="text-blue-600 dark:text-blue-400 text-sm">
                {evalResult.alertsSkippedDeduplicationCount}
              </strong>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 text-[10px] block">Failed:</span>
              <strong className="text-rose-600 dark:text-rose-400 text-sm">{evalResult.alertsFailedCount}</strong>
            </div>
          </div>
        </div>
      )}

      {/* Contract Email Preview Selector Cards */}
      <div className="dokan-card p-6 space-y-4">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Mail className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            Interactive HTML Email Template Previews
          </h3>
          <p className="text-xs text-slate-400">
            Inspect responsive HTML renewal notices generated for active contracts
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-1">
          {contracts.slice(0, 5).map((c) => (
            <button
              key={c.id}
              onClick={() => handleOpenEmailPreview(c)}
              className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-600 hover:bg-blue-50/30 dark:hover:bg-blue-900/20 text-left transition group flex flex-col justify-between"
            >
              <div>
                <div className="font-extrabold text-xs text-slate-800 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 truncate">
                  {c.vendor?.name}
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">
                  ${Number(c.cost).toLocaleString()} • {c.billingCycle}
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between text-[10px] text-blue-600 dark:text-blue-400 font-semibold">
                <span className="flex items-center gap-1">
                  <Eye className="w-3 h-3" /> Preview
                </span>
                <span className="text-slate-400">{c.vendor?.category}</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Live Dispatched Alert Logs Table */}
      <div className="dokan-card overflow-hidden space-y-3 p-6">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-slate-800 dark:text-white flex items-center gap-2">
            <Bell className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            AlertLog Dispatch Audit Trail ({logs.length} entries)
          </h3>
          <span className="text-xs text-slate-400 font-medium">Scoped to organization</span>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 dark:bg-slate-800 text-slate-400 border-b border-slate-200 dark:border-slate-800 uppercase font-bold text-[10px]">
              <tr>
                <th className="py-3 px-4">Date &amp; Time</th>
                <th className="py-3 px-4">Vendor &amp; Contract</th>
                <th className="py-3 px-4">Channel</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Audit Message</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-10 text-slate-400">
                    No alert logs dispatched yet. Click &quot;Run Evaluation Now&quot; above.
                  </td>
                </tr>
              ) : (
                logs.map((log) => {
                  const isSent = log.status === "SENT";
                  return (
                    <tr key={log.id} className="hover:bg-blue-50/40 dark:hover:bg-blue-950/30 transition">
                      <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {new Date(log.alertDate).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          hour: "numeric",
                          minute: "numeric",
                        })}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-extrabold text-slate-900 dark:text-white">
                          {log.contract?.vendor?.name || "Contract Alert"}
                        </div>
                        <span className="text-[10px] text-slate-400 font-medium">
                          {log.contract?.vendor?.category}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-blue-700 dark:text-blue-300 border border-slate-200 dark:border-slate-700">
                          {log.channel === "EMAIL" ? <Mail className="w-3 h-3" /> : <MessageSquare className="w-3 h-3" />}
                          {log.channel}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                            isSent
                              ? "bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                              : "bg-rose-100 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800"
                          }`}
                        >
                          {log.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400 text-xs max-w-md break-words">
                        {log.message}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Email Preview Modal */}
      {previewEmailModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50">
              <div>
                <h3 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-2">
                  <Mail className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  Email Preview: {previewEmailModal.subject}
                </h3>
                <p className="text-xs text-slate-400">Rendered HTML notification dispatch payload</p>
              </div>
              <button
                onClick={() => setPreviewEmailModal(null)}
                className="p-1.5 text-slate-400 hover:text-slate-800 dark:hover:text-white rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 bg-slate-100 dark:bg-slate-950 overflow-y-auto flex-1 border-b border-slate-100 dark:border-slate-800">
              <iframe
                title="Email Preview"
                srcDoc={previewEmailModal.html}
                className="w-full h-[450px] border-0 rounded-2xl bg-white shadow-sm"
              />
            </div>

            <div className="px-6 py-3 bg-white dark:bg-slate-900 flex items-center justify-between">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Subject: <strong className="text-slate-800 dark:text-white">{previewEmailModal.subject}</strong>
              </span>
              <button
                onClick={() => setPreviewEmailModal(null)}
                className="px-4 py-2 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
