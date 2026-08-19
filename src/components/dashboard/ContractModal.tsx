"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  X,
  Calendar,
  DollarSign,
  Clock,
  ShieldCheck,
  AlertCircle,
  Sparkles,
  UploadCloud,
  FileText,
  CheckCircle2,
  RefreshCw,
  Zap,
} from "lucide-react";
import {
  formatCurrency,
  calculateContractSpend,
  calculateNoticeWindow,
  BillingCycle,
  ContractStatus,
} from "@/lib/spendMetrics";

interface ContractModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (contractData: any) => Promise<void>;
  contract?: any | null; // If editing
  vendors: any[];
  onOpenVendorModal: () => void;
  token?: string;
}

export function ContractModal({
  isOpen,
  onClose,
  onSave,
  contract,
  vendors,
  onOpenVendorModal,
  token,
}: ContractModalProps) {
  const [vendorId, setVendorId] = useState("");
  const [cost, setCost] = useState<number | string>(12000);
  const [currency, setCurrency] = useState("USD");
  const [billingCycle, setBillingCycle] = useState<BillingCycle>("ANNUAL");
  const [startDate, setStartDate] = useState("");
  const [renewalDate, setRenewalDate] = useState("");
  const [cancellationNoticeDays, setCancellationNoticeDays] = useState<number | string>(30);
  const [autoRenews, setAutoRenews] = useState(true);
  const [status, setStatus] = useState<ContractStatus>("ACTIVE");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // AI Document Extraction States
  const [isDragging, setIsDragging] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractedMeta, setExtractedMeta] = useState<{
    fileName: string;
    confidenceScore?: number;
    notes?: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initialize or reset form when modal opens or contract changes
  useEffect(() => {
    if (contract) {
      setVendorId(contract.vendorId || contract.vendor?.id || "");
      setCost(contract.cost || 0);
      setCurrency(contract.currency || "USD");
      setBillingCycle(contract.billingCycle || "ANNUAL");
      setStartDate(
        contract.startDate ? new Date(contract.startDate).toISOString().split("T")[0] : ""
      );
      setRenewalDate(
        contract.renewalDate ? new Date(contract.renewalDate).toISOString().split("T")[0] : ""
      );
      setCancellationNoticeDays(contract.cancellationNoticeDays ?? 30);
      setAutoRenews(contract.autoRenews ?? true);
      setStatus(contract.status || "ACTIVE");
      setExtractedMeta(null);
    } else {
      // Default new contract
      const today = new Date();
      const nextYear = new Date(today);
      nextYear.setFullYear(today.getFullYear() + 1);

      setVendorId(vendors[0]?.id || "");
      setCost(12000);
      setCurrency("USD");
      setBillingCycle("ANNUAL");
      setStartDate(today.toISOString().split("T")[0]);
      setRenewalDate(nextYear.toISOString().split("T")[0]);
      setCancellationNoticeDays(30);
      setAutoRenews(true);
      setStatus("ACTIVE");
      setExtractedMeta(null);
    }
    setError(null);
    setIsExtracting(false);
  }, [contract, vendors, isOpen]);

  if (!isOpen) return null;

  // Real-time financial calculations
  const numericCost = Number(cost) || 0;
  const numericNoticeDays = Number(cancellationNoticeDays) || 0;
  const calculatedSpend = calculateContractSpend(numericCost, billingCycle, startDate, renewalDate);
  const calculatedNotice = renewalDate
    ? calculateNoticeWindow(renewalDate, numericNoticeDays)
    : null;

  // Handle file upload and AI extraction
  const handleProcessFile = async (file: File) => {
    if (!file) return;
    setError(null);

    // Client-side file validation (10MB limit)
    if (file.size > 10 * 1024 * 1024) {
      setError(`File size (${(file.size / (1024 * 1024)).toFixed(2)}MB) exceeds 10MB limit.`);
      return;
    }

    const allowedTypes = ["application/pdf", "image/png", "image/jpeg", "image/jpg", "image/webp"];
    if (!allowedTypes.includes(file.type.toLowerCase())) {
      setError("Supported file formats: PDF (.pdf), PNG (.png), JPEG (.jpg, .jpeg), WebP (.webp).");
      return;
    }

    setIsExtracting(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const headers: Record<string, string> = {};
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const res = await fetch("/api/contracts/extract", {
        method: "POST",
        headers,
        body: formData,
      });

      const json = await res.json();

      if (!res.ok || !json.success) {
        throw new Error(json.error || "Failed to extract contract terms from document.");
      }

      const extracted = json.data.extracted;

      // Pre-fill form fields with parsed JSON
      if (extracted.totalCost !== undefined) setCost(extracted.totalCost);
      if (extracted.currency) setCurrency(extracted.currency);
      if (extracted.billingCycle) setBillingCycle(extracted.billingCycle);
      if (extracted.startDate) setStartDate(extracted.startDate);
      if (extracted.renewalDate) setRenewalDate(extracted.renewalDate);
      if (extracted.cancellationNoticeDays !== undefined)
        setCancellationNoticeDays(extracted.cancellationNoticeDays);
      if (extracted.autoRenews !== undefined) setAutoRenews(extracted.autoRenews);

      // Match vendor if possible
      if (extracted.vendorName && vendors.length > 0) {
        const lowerVendorName = extracted.vendorName.toLowerCase();
        const matched = vendors.find(
          (v) =>
            v.name.toLowerCase().includes(lowerVendorName) ||
            lowerVendorName.includes(v.name.toLowerCase())
        );
        if (matched) {
          setVendorId(matched.id);
        }
      }

      setExtractedMeta({
        fileName: file.name,
        confidenceScore: extracted.confidenceScore,
        notes: extracted.extractedNotes,
      });
    } catch (err: any) {
      console.error("Extraction error:", err);
      setError(err.message || "Failed to process document with AI.");
    } finally {
      setIsExtracting(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleProcessFile(e.dataTransfer.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!vendorId) {
      setError("Please select a vendor.");
      return;
    }
    if (numericCost <= 0) {
      setError("Contract cost must be greater than zero.");
      return;
    }
    if (!renewalDate) {
      setError("Please provide a valid renewal date.");
      return;
    }
    if (startDate && new Date(renewalDate) < new Date(startDate)) {
      setError("Renewal date cannot be earlier than the start date.");
      return;
    }

    setIsSubmitting(true);
    try {
      await onSave({
        vendorId,
        cost: numericCost,
        currency,
        billingCycle,
        startDate: startDate ? new Date(startDate).toISOString() : new Date().toISOString(),
        renewalDate: new Date(renewalDate).toISOString(),
        cancellationNoticeDays: numericNoticeDays,
        autoRenews,
        status,
      });
      onClose();
    } catch (err: any) {
      setError(err.message || "Failed to save contract.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-800/50">
          <div>
            <h2 className="text-base font-extrabold text-slate-800 dark:text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              {contract ? "Edit Contract Terms" : "Add New Vendor Contract"}
            </h2>
            <p className="text-xs text-slate-400">
              Upload an agreement for instant multimodal AI extraction or enter terms manually
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-800 dark:hover:text-white rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1 text-slate-700 dark:text-slate-200">
          {error && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* AI Multimodal Document Upload Drag & Drop Zone */}
          {!contract && (
            <div className="space-y-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.webp"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    handleProcessFile(e.target.files[0]);
                  }
                }}
              />

              {isExtracting ? (
                /* Skeleton Loader while Gemini extracts terms */
                <div className="p-5 rounded-2xl bg-blue-50/60 border border-blue-200 animate-pulse space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-blue-700 font-bold text-xs">
                      <RefreshCw className="w-4 h-4 animate-spin text-blue-600" />
                      Multimodal AI Extracting Contract Terms (Gemini Flash)...
                    </div>
                    <span className="text-[10px] font-mono text-blue-600 uppercase bg-blue-100 px-2.5 py-0.5 rounded-full font-bold">
                      Structured Schema Parsing
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <div className="h-8 bg-slate-200/80 rounded-xl"></div>
                    <div className="h-8 bg-slate-200/80 rounded-xl"></div>
                    <div className="h-8 bg-slate-200/80 rounded-xl"></div>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Extracting commercial cost, renewal dates, notice windows, and auto-renew clauses...
                  </p>
                </div>
              ) : extractedMeta ? (
                /* Extracted Success Confirmation Banner */
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs text-emerald-800">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    <div>
                      <span className="font-bold text-slate-900">AI Extracted from {extractedMeta.fileName}</span>
                      {extractedMeta.confidenceScore && (
                        <span className="text-[10px] text-emerald-600 ml-1.5 font-bold">
                          ({Math.round(extractedMeta.confidenceScore * 100)}% confidence)
                        </span>
                      )}
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {extractedMeta.notes || "Fields pre-filled below. Please review before saving."}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="text-[11px] font-bold text-slate-700 hover:text-slate-900 px-3 py-1 bg-white rounded-full border border-slate-200 shadow-sm transition"
                  >
                    Re-upload
                  </button>
                </div>
              ) : (
                /* Drag & Drop Upload Zone */
                <div
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-2xl p-4 text-center cursor-pointer transition flex flex-col items-center justify-center gap-1.5 ${
                    isDragging
                      ? "border-blue-500 bg-blue-50/60"
                      : "border-slate-200 hover:border-blue-300 bg-slate-50/50 hover:bg-blue-50/30"
                  }`}
                >
                  <div className="w-8 h-8 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
                    <UploadCloud className="w-4 h-4" />
                  </div>
                  <div className="text-xs font-semibold text-slate-700">
                    Drag &amp; drop contract PDF, PNG, or JPEG here, or <span className="text-blue-600 underline font-bold">browse</span>
                  </div>
                  <div className="text-[10px] text-slate-400 flex items-center gap-2">
                    <span>Max 10MB</span>
                    <span>•</span>
                    <span>PDF, PNG, JPG, WebP</span>
                    <span>•</span>
                    <span className="text-blue-600 font-semibold flex items-center gap-0.5">
                      <Zap className="w-3 h-3" /> Auto-extract terms with Gemini
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 1. Vendor Selection */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Vendor *</label>
              <button
                type="button"
                onClick={onOpenVendorModal}
                className="text-[11px] text-blue-600 dark:text-blue-400 hover:underline font-bold"
              >
                + Add New Vendor
              </button>
            </div>
            <select
              value={vendorId}
              onChange={(e) => setVendorId(e.target.value)}
              required
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-3.5 py-2.5 text-xs text-slate-800 dark:text-white focus:outline-none focus:border-blue-500 font-semibold"
            >
              <option value="">Select a vendor...</option>
              {vendors.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} ({v.category})
                </option>
              ))}
            </select>
          </div>

          {/* 2. Financial Terms: Cost, Currency, Billing Cycle */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 block">Contract Cost *</label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={cost}
                onChange={(e) => setCost(e.target.value)}
                required
                placeholder="12000"
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-3.5 py-2.5 text-xs text-slate-800 dark:text-white font-mono font-bold focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 block">Currency</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-3.5 py-2.5 text-xs text-slate-800 dark:text-white font-mono font-bold focus:outline-none focus:border-blue-500"
              >
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
                <option value="CAD">CAD (C$)</option>
                <option value="AUD">AUD (A$)</option>
                <option value="INR">INR (₹)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 block">Billing Cycle</label>
              <select
                value={billingCycle}
                onChange={(e) => setBillingCycle(e.target.value as BillingCycle)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-3.5 py-2.5 text-xs text-slate-800 dark:text-white font-semibold focus:outline-none focus:border-blue-500"
              >
                <option value="MONTHLY">Monthly</option>
                <option value="ANNUAL">Annual</option>
                <option value="MULTI_YEAR">Multi-Year</option>
              </select>
            </div>
          </div>

          {/* 3. Dates & Notice Period */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 block">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-3.5 py-2 text-xs text-slate-800 dark:text-white font-semibold focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 block">Renewal Date *</label>
              <input
                type="date"
                value={renewalDate}
                onChange={(e) => setRenewalDate(e.target.value)}
                required
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-3.5 py-2 text-xs text-slate-800 dark:text-white font-semibold focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 block">Notice Period (Days)</label>
              <input
                type="number"
                min="0"
                max="365"
                value={cancellationNoticeDays}
                onChange={(e) => setCancellationNoticeDays(e.target.value)}
                placeholder="30"
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-3.5 py-2 text-xs text-slate-800 dark:text-white font-mono font-bold focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* 4. Status & Auto-Renew Switch */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center pt-1">
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 block">Contract Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ContractStatus)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-3.5 py-2 text-xs text-slate-800 dark:text-white font-semibold focus:outline-none focus:border-blue-500"
              >
                <option value="ACTIVE">Active</option>
                <option value="REVIEWING">Under Review</option>
                <option value="CANCELLED">Cancelled / Terminated</option>
              </select>
            </div>

            <div className="flex items-center gap-3 pt-3 sm:pt-5">
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoRenews}
                  onChange={(e) => setAutoRenews(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
                <span className="ml-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300">Auto-renews at term end</span>
              </label>
            </div>
          </div>

          {/* 5. Live Financial & Notice Engine Preview Card */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
              <span>Financial Analytics Preview</span>
              <span className="text-blue-600 dark:text-blue-400 font-semibold">spendMetrics.ts Engine</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <div className="text-slate-400 text-[10px] font-medium">Monthly Spend (MRS)</div>
                <div className="font-extrabold text-slate-900 dark:text-white text-sm">
                  {formatCurrency(calculatedSpend.monthlyRecurringSpend, currency)}
                </div>
              </div>
              <div>
                <div className="text-slate-400 text-[10px] font-medium">Annual Run-Rate (ARR)</div>
                <div className="font-bold text-slate-700 dark:text-slate-300">
                  {formatCurrency(calculatedSpend.annualRunRate, currency)}
                </div>
              </div>
              <div>
                <div className="text-slate-400 text-[10px] font-medium">Notice Deadline</div>
                <div className="font-semibold text-slate-800 dark:text-slate-200">
                  {calculatedNotice
                    ? new Date(calculatedNotice.cancellationDeadline).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })
                    : "—"}
                </div>
              </div>
              <div>
                <div className="text-slate-400 text-[10px] font-medium">Notice Window</div>
                <div>
                  <span
                    className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      calculatedNotice?.isNoticeWindowActive
                        ? "bg-rose-100 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800"
                        : "bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                    }`}
                  >
                    {calculatedNotice?.isNoticeWindowActive ? "Active Window" : "Healthy"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isExtracting}
              className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold px-5 py-2 rounded-full transition shadow-md shadow-blue-500/25 flex items-center gap-1.5"
            >
              {isSubmitting ? "Saving..." : contract ? "Update Contract" : "Create Contract"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
