"use client";

import React, { useState } from "react";
import {
  X,
  Sparkles,
  CheckCircle2,
  Zap,
  ShieldCheck,
  CreditCard,
  Building2,
  Lock,
  ArrowRight,
} from "lucide-react";
import { PLAN_LIMITS, BillingPlan } from "@/lib/stripe";

interface UpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentPlan: BillingPlan;
  token?: string;
  onPlanUpdated?: (newPlan: BillingPlan) => void;
}

export function UpgradeModal({
  isOpen,
  onClose,
  currentPlan = "FREE",
  token,
  onPlanUpdated,
}: UpgradeModalProps) {
  const [upgrading, setUpgrading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleUpgrade = async (targetPlan: BillingPlan) => {
    if (!token) {
      setError("Authentication token required.");
      return;
    }

    setUpgrading(true);
    setError(null);

    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          plan: targetPlan,
          simulateUpgrade: true,
        }),
      });

      const json = await res.json();
      if (!json.success) {
        throw new Error(json.error || "Upgrade failed");
      }

      if (json.data.checkoutUrl) {
        window.location.href = json.data.checkoutUrl;
      } else {
        if (onPlanUpdated) {
          onPlanUpdated(targetPlan);
        }
        onClose();
      }
    } catch (err: any) {
      setError(err.message || "Failed to initiate upgrade.");
    } finally {
      setUpgrading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-8 py-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-800/50">
          <div>
            <div className="flex items-center gap-2">
              <span className="bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 text-xs font-extrabold px-3 py-1 rounded-full uppercase tracking-wider">
                Subscription &amp; Plans
              </span>
              <span className="text-xs font-bold text-slate-400">
                Current Plan: <strong className="text-slate-900 dark:text-white">{currentPlan}</strong>
              </span>
            </div>
            <h2 className="text-xl font-black text-slate-900 dark:text-white mt-2 tracking-tight">
              Unlock Unlimited Contracts &amp; Multimodal AI Power
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Scale your organization's renewal operations with zero quota limits and scheduled alert dispatches.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-800 dark:hover:text-white rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body: 3 Tier Cards */}
        <div className="p-8 overflow-y-auto space-y-6">
          {error && (
            <div className="p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 rounded-2xl text-xs">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* 1. FREE TIER */}
            <div
              className={`p-6 rounded-3xl border transition flex flex-col justify-between ${
                currentPlan === "FREE"
                  ? "bg-slate-50 dark:bg-slate-800/60 border-slate-300 dark:border-slate-700 shadow-sm"
                  : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300"
              }`}
            >
              <div>
                <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Free Starter
                </div>
                <div className="text-3xl font-black text-slate-900 dark:text-white mt-2">$0</div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">For single founders &amp; early testing</p>

                <div className="mt-5 space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
                  <div className="flex items-center gap-2 font-semibold">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                    <span>Max 5 active contracts</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                    <span>spendMetrics.ts calculations</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                    <span>CSV &amp; JSON data exports</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-400">
                    <Lock className="w-4 h-4 text-slate-300 dark:text-slate-600 flex-shrink-0" />
                    <span>6th+ contract paywall</span>
                  </div>
                </div>
              </div>

              <div className="mt-8">
                {currentPlan === "FREE" ? (
                  <div className="w-full py-2.5 rounded-full text-center text-xs font-bold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                    Active Plan
                  </div>
                ) : (
                  <button
                    disabled
                    className="w-full py-2.5 rounded-full text-center text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-400"
                  >
                    Included
                  </button>
                )}
              </div>
            </div>

            {/* 2. PRO TIER (Featured) */}
            <div
              className={`p-6 rounded-3xl border-2 transition flex flex-col justify-between relative shadow-xl shadow-blue-500/10 ${
                currentPlan === "PRO"
                  ? "bg-blue-50/50 dark:bg-blue-950/40 border-blue-500"
                  : "bg-gradient-to-b from-blue-50/30 dark:from-blue-950/20 to-white dark:to-slate-900 border-blue-400 hover:border-blue-500"
              }`}
            >
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-blue-600 text-white text-[10px] font-extrabold px-3 py-0.5 rounded-full uppercase tracking-wider shadow-sm">
                Most Popular
              </div>

              <div>
                <div className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" /> Professional
                </div>
                <div className="text-3xl font-black text-slate-900 dark:text-white mt-2">
                  $49<span className="text-sm font-semibold text-slate-500 dark:text-slate-400"> / month</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">For growing teams &amp; scaling SaaS stacks</p>

                <div className="mt-5 space-y-2.5 text-xs text-slate-700 dark:text-slate-200 font-medium">
                  <div className="flex items-center gap-2 text-blue-900 dark:text-blue-300 font-bold">
                    <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400 flex-shrink-0" />
                    <span>Unlimited active contracts</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                    <span>Multimodal AI Document Parser</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                    <span>Automated 00:00 UTC Alerts</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                    <span>Live AuditLog Deduplication</span>
                  </div>
                </div>
              </div>

              <div className="mt-8">
                {currentPlan === "PRO" ? (
                  <div className="w-full py-2.5 rounded-full text-center text-xs font-bold bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                    Current Active Plan
                  </div>
                ) : (
                  <button
                    onClick={() => handleUpgrade("PRO")}
                    disabled={upgrading}
                    className="w-full py-2.5 rounded-full text-center text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white transition shadow-md shadow-blue-500/25 flex items-center justify-center gap-1.5"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    {upgrading ? "Processing Upgrade..." : "Upgrade to Pro"}
                  </button>
                )}
              </div>
            </div>

            {/* 3. ENTERPRISE TIER */}
            <div
              className={`p-6 rounded-3xl border transition flex flex-col justify-between ${
                currentPlan === "ENTERPRISE"
                  ? "bg-purple-50/50 dark:bg-purple-950/40 border-purple-400 shadow-sm"
                  : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300"
              }`}
            >
              <div>
                <div className="text-xs font-bold text-purple-600 dark:text-purple-400 uppercase tracking-wider">
                  Enterprise
                </div>
                <div className="text-3xl font-black text-slate-900 dark:text-white mt-2">
                  $199<span className="text-sm font-semibold text-slate-500 dark:text-slate-400"> / month</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">For multi-entity holding companies</p>

                <div className="mt-5 space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
                  <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
                    <CheckCircle2 className="w-4 h-4 text-purple-500 flex-shrink-0" />
                    <span>Unlimited everything</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-purple-500 flex-shrink-0" />
                    <span>Multi-tenant entity rollups</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-purple-500 flex-shrink-0" />
                    <span>Custom Webhook Dispatches</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-purple-500 flex-shrink-0" />
                    <span>Dedicated SLAs &amp; Support</span>
                  </div>
                </div>
              </div>

              <div className="mt-8">
                {currentPlan === "ENTERPRISE" ? (
                  <div className="w-full py-2.5 rounded-full text-center text-xs font-bold bg-purple-100 dark:bg-purple-900/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                    Active Plan
                  </div>
                ) : (
                  <button
                    onClick={() => handleUpgrade("ENTERPRISE")}
                    disabled={upgrading}
                    className="w-full py-2.5 rounded-full text-center text-xs font-bold bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 dark:hover:bg-slate-600 text-white transition"
                  >
                    Upgrade Enterprise
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-8 py-3 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Secure 256-bit Stripe encrypted checkout with instant activation.</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-full font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
