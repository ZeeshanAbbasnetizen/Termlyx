"use client";

import React, { useState, useEffect } from "react";
import { X, Building2, Globe, Mail, AlertCircle, Sparkles } from "lucide-react";
import { VendorCategory } from "@/lib/spendMetrics";

interface VendorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (vendorData: any) => Promise<void>;
  vendor?: any | null;
}

export function VendorModal({ isOpen, onClose, onSave, vendor }: VendorModalProps) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState<VendorCategory>("SAAS");
  const [website, setWebsite] = useState("");
  const [supportContact, setSupportContact] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (vendor) {
      setName(vendor.name || "");
      setCategory(vendor.category || "SAAS");
      setWebsite(vendor.website || "");
      setSupportContact(vendor.supportContact || "");
    } else {
      setName("");
      setCategory("SAAS");
      setWebsite("");
      setSupportContact("");
    }
    setError(null);
  }, [vendor, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError("Vendor name is required.");
      return;
    }

    setIsSubmitting(true);
    try {
      await onSave({
        name: name.trim(),
        category,
        website: website.trim() || null,
        supportContact: supportContact.trim() || null,
      });
      onClose();
    } catch (err: any) {
      setError(err.message || "Failed to save vendor.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-800/50">
          <div>
            <h2 className="text-base font-extrabold text-slate-800 dark:text-white flex items-center gap-2">
              <Building2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              {vendor ? "Edit Vendor Profile" : "Register New Vendor"}
            </h2>
            <p className="text-xs text-slate-400">
              Vendor profiles are shared across your organization's contracts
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
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-slate-700 dark:text-slate-200 text-xs">
          {error && (
            <div className="p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 rounded-2xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 block">Vendor Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder="e.g. Snowflake Inc., Amazon Web Services"
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-3.5 py-2.5 text-xs text-slate-800 dark:text-white font-semibold focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 block">Category *</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as VendorCategory)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-3.5 py-2.5 text-xs text-slate-800 dark:text-white font-semibold focus:outline-none focus:border-blue-500"
            >
              <option value="SAAS">SAAS (Software as a Service)</option>
              <option value="LEASE">LEASE (Equipment, Facilities)</option>
              <option value="INSURANCE">INSURANCE (Cyber, Liability)</option>
              <option value="DOMAIN">DOMAIN &amp; INFRASTRUCTURE</option>
              <option value="OTHER">OTHER</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 block">Website URL</label>
            <div className="relative">
              <Globe className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400" />
              <input
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://vendor.com"
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl pl-9 pr-3.5 py-2.5 text-xs text-slate-800 dark:text-white font-semibold focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 block">Support / Account Contact</label>
            <div className="relative">
              <Mail className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                value={supportContact}
                onChange={(e) => setSupportContact(e.target.value)}
                placeholder="account-rep@vendor.com or +1 (555) 019-2834"
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl pl-9 pr-3.5 py-2.5 text-xs text-slate-800 dark:text-white font-semibold focus:outline-none focus:border-blue-500"
              />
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
              disabled={isSubmitting}
              className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold px-5 py-2 rounded-full transition shadow-md shadow-blue-500/25 flex items-center gap-1.5"
            >
              {isSubmitting ? "Saving..." : vendor ? "Update Vendor" : "Create Vendor"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
