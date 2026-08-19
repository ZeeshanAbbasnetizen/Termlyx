"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  ShieldCheck,
  Building2,
  Calendar,
  AlertTriangle,
  FileText,
  DollarSign,
  Plus,
  RefreshCw,
  Search,
  ExternalLink,
  Lock,
  Key,
  CheckCircle2,
  Clock,
  Send,
  Database,
  Layers,
  ArrowRight,
  Terminal,
  Activity,
  PieChart,
  Bell,
  Sparkles,
  LayoutDashboard,
  Users,
  Settings,
  HelpCircle,
  LogOut,
  ChevronDown,
  Box,
  Wallet,
  Zap,
} from "lucide-react";
import { MetricCards } from "@/components/dashboard/MetricCards";
import { CategoryBreakdownChart } from "@/components/dashboard/CategoryBreakdownChart";
import { ContractTable } from "@/components/dashboard/ContractTable";
import { ContractModal } from "@/components/dashboard/ContractModal";
import { VendorModal } from "@/components/dashboard/VendorModal";
import { ContractDetailsModal } from "@/components/dashboard/ContractDetailsModal";
import { AlertsPanel } from "@/components/dashboard/AlertsPanel";
import { UpgradeModal } from "@/components/dashboard/UpgradeModal";
import { TermlyxLoadingScreen } from "@/components/common/TermlyxLoadingScreen";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { AuthView } from "@/components/auth/AuthView";
import { calculatePortfolioMetrics, ContractStatus } from "@/lib/spendMetrics";
import { BillingPlan } from "@/lib/stripe";

export default function Dashboard() {
  // Loading splash state
  const [showSplash, setShowSplash] = useState<boolean>(true);

  // Theme state: 'light' | 'dark'
  const [theme, setTheme] = useState<"light" | "dark">("light");

  // Navigation & Filter state
  const [activeTab, setActiveTab] = useState<
    "overview" | "contracts" | "vendors" | "alerts" | "api_console" | "schema"
  >("overview");
  const [periodFilter, setPeriodFilter] = useState<"daily" | "monthly" | "yearly">("monthly");
  const [globalSearch, setGlobalSearch] = useState<string>("");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");

  // Auth & Data state
  const [token, setToken] = useState<string>("");
  const [user, setUser] = useState<any>(null);
  const [org, setOrg] = useState<any>(null);
  const [contracts, setContracts] = useState<any[]>([]);
  const [vendors, setVendors] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ message: string; type: "success" | "error" | "info" } | null>(
    null
  );

  // Modal States
  const [isContractModalOpen, setIsContractModalOpen] = useState<boolean>(false);
  const [editingContract, setEditingContract] = useState<any | null>(null);

  const [isVendorModalOpen, setIsVendorModalOpen] = useState<boolean>(false);
  const [editingVendor, setEditingVendor] = useState<any | null>(null);

  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState<boolean>(false);
  const [selectedContractForDetails, setSelectedContractForDetails] = useState<any | null>(null);

  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState<boolean>(false);

  // API Console State
  const [apiEndpoint, setApiEndpoint] = useState<string>("/api/contracts");
  const [apiMethod, setApiMethod] = useState<string>("GET");
  const [apiPayload, setApiPayload] = useState<string>("{\n  \n}");
  const [apiResponse, setApiResponse] = useState<any>(null);
  const [apiLoading, setApiLoading] = useState<boolean>(false);

  // Initialize theme from localStorage or system preference
  useEffect(() => {
    const savedTheme = localStorage.getItem("termlyx_theme") as "light" | "dark" | null;
    const initialTheme = savedTheme || "light";
    setTheme(initialTheme);
    if (initialTheme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, []);

  const handleToggleTheme = () => {
    const nextTheme = theme === "light" ? "dark" : "light";
    setTheme(nextTheme);
    localStorage.setItem("termlyx_theme", nextTheme);
    if (nextTheme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  };

  // Attempt auto-login on first mount
  useEffect(() => {
    handleDemoLogin("admin@acme.com", "Password123!");
  }, []);

  const showFeedback = (message: string, type: "success" | "error" | "info" = "info") => {
    setFeedback({ message, type });
    setTimeout(() => setFeedback(null), 5000);
  };

  const handleDemoLogin = async (email: string, password = "Password123!") => {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();
      if (json.success) {
        setToken(json.data.token);
        setUser(json.data.user);
        setOrg(json.data.organization);
        fetchData(json.data.token);
      }
    } catch (e: any) {
      console.error("Auto login error:", e);
    } finally {
      setLoading(false);
    }
  };

  const handleTriggerSeed = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/seed", { method: "POST" });
      const json = await res.json();
      if (json.success) {
        showFeedback("Database seeded with realistic sample vendors & contracts!", "success");
        await handleDemoLogin("admin@acme.com", "Password123!");
      } else {
        showFeedback(json.error || "Seeding failed", "error");
      }
    } catch (e: any) {
      showFeedback("Seed failed: " + e.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const fetchData = async (authToken = token) => {
    if (!authToken) return;
    setLoading(true);
    try {
      const [vRes, cRes] = await Promise.all([
        fetch("/api/vendors", { headers: { Authorization: `Bearer ${authToken}` } }),
        fetch("/api/contracts", { headers: { Authorization: `Bearer ${authToken}` } }),
      ]);
      const vJson = await vRes.json();
      const cJson = await cRes.json();

      if (vJson.success) setVendors(vJson.data || []);
      if (cJson.success) setContracts(cJson.data || []);
    } catch (e) {
      console.error("Fetch data error:", e);
    } finally {
      setLoading(false);
    }
  };

  // Compute live portfolio financial metrics via spendMetrics.ts
  const portfolioMetrics = useMemo(() => {
    return calculatePortfolioMetrics(contracts);
  }, [contracts]);

  // Handle Save Contract
  const handleSaveContract = async (contractData: any) => {
    if (!token) throw new Error("Authentication required");

    const isUpdate = Boolean(editingContract?.id);
    const url = isUpdate ? `/api/contracts/${editingContract.id}` : "/api/contracts";
    const method = isUpdate ? "PUT" : "POST";

    const res = await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(contractData),
    });

    const json = await res.json();
    if (!json.success) {
      if (res.status === 402 || json.code === "PLAN_LIMIT_EXCEEDED") {
        setIsUpgradeModalOpen(true);
      }
      throw new Error(json.error || "Failed to save contract");
    }

    showFeedback(isUpdate ? "Contract updated successfully!" : "New contract created successfully!", "success");
    await fetchData();
  };

  // Handle Delete Contract
  const handleDeleteContract = async (contractId: string) => {
    if (!token) return;
    if (!confirm("Are you sure you want to delete this contract?")) return;

    try {
      const res = await fetch(`/api/contracts/${contractId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (json.success) {
        showFeedback("Contract deleted successfully", "success");
        await fetchData();
      } else {
        showFeedback(json.error || "Failed to delete contract", "error");
      }
    } catch (e: any) {
      showFeedback(e.message, "error");
    }
  };

  // Handle Update Status
  const handleUpdateStatus = async (contractId: string, status: ContractStatus) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/contracts/${contractId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });
      const json = await res.json();
      if (json.success) {
        showFeedback(`Contract status updated to ${status}`, "success");
        await fetchData();
      }
    } catch (e: any) {
      showFeedback(e.message, "error");
    }
  };

  // Handle Save Vendor
  const handleSaveVendor = async (vendorData: any) => {
    if (!token) throw new Error("Authentication required");

    const isUpdate = Boolean(editingVendor?.id);
    const url = isUpdate ? `/api/vendors/${editingVendor.id}` : "/api/vendors";
    const method = isUpdate ? "PUT" : "POST";

    const res = await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(vendorData),
    });

    const json = await res.json();
    if (!json.success) {
      throw new Error(json.error || "Failed to save vendor");
    }

    showFeedback(isUpdate ? "Vendor updated successfully!" : "New vendor registered!", "success");
    await fetchData();
  };

  // Execute API in Console
  const handleExecuteApi = async () => {
    if (!token) {
      showFeedback("Please authenticate first", "error");
      return;
    }

    setApiLoading(true);
    const startTime = performance.now();

    try {
      const options: RequestInit = {
        method: apiMethod,
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      };

      if (apiMethod !== "GET" && apiMethod !== "DELETE") {
        options.body = apiPayload;
      }

      const res = await fetch(apiEndpoint, options);
      const latencyMs = Math.round(performance.now() - startTime);

      let bodyData;
      const contentType = res.headers.get("content-type");
      if (contentType && contentType.includes("application/json")) {
        bodyData = await res.json();
      } else {
        bodyData = await res.text();
      }

      setApiResponse({
        status: res.status,
        statusText: res.statusText,
        latencyMs,
        body: bodyData,
      });
    } catch (e: any) {
      setApiResponse({
        status: 0,
        statusText: "Network Error",
        latencyMs: Math.round(performance.now() - startTime),
        body: { error: e.message },
      });
    } finally {
      setApiLoading(false);
    }
  };

  return (
    <>
      {/* 1. Animated Termlyx Splash Loader */}
      {showSplash && (
        <TermlyxLoadingScreen onComplete={() => setShowSplash(false)} minDurationMs={1600} />
      )}

      {/* 2. Floating Theme Toggle (Bottom-Left) */}
      <ThemeToggle theme={theme} onToggle={handleToggleTheme} />

      {/* 3. Toast Notification Banner */}
      {feedback && (
        <div
          className={`fixed top-4 right-4 z-50 p-4 rounded-2xl shadow-xl border flex items-center justify-between text-xs font-semibold max-w-md animate-in slide-in-from-top-4 ${
            feedback.type === "success"
              ? "bg-white dark:bg-slate-900 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300 shadow-emerald-500/10"
              : feedback.type === "error"
              ? "bg-white dark:bg-slate-900 border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-300 shadow-rose-500/10"
              : "bg-white dark:bg-slate-900 border-blue-300 dark:border-blue-700 text-blue-800 dark:text-blue-300 shadow-blue-500/10"
          }`}
        >
          <div className="flex items-center gap-2.5">
            {feedback.type === "success" && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
            {feedback.type === "error" && <AlertTriangle className="w-4 h-4 text-rose-500" />}
            {feedback.type === "info" && <Activity className="w-4 h-4 text-blue-500" />}
            <span>{feedback.message}</span>
          </div>
          {feedback.message.includes("Seed") && (
            <button
              onClick={handleTriggerSeed}
              className="ml-3 bg-blue-600 hover:bg-blue-500 text-white text-[10px] px-2.5 py-1 rounded-full font-bold transition"
            >
              Seed
            </button>
          )}
        </div>
      )}

      {/* 4. Auth View (If Logged Out / Unauthenticated) */}
      {!token || !user ? (
        <AuthView
          onSuccess={(data) => {
            setToken(data.token);
            setUser(data.user);
            setOrg(data.organization);
            showFeedback(`Welcome to Termlyx, ${data.user.name || data.user.email}!`, "success");
            fetchData(data.token);
          }}
          onTriggerSeed={handleTriggerSeed}
        />
      ) : (
        /* 5. Main Termlyx Edge-to-Edge Application */
        <div className="min-h-screen flex flex-col justify-between">
          {/* Main Full-Bleed Dokan Canvas */}
          <div className="flex-1 flex flex-col md:flex-row min-h-screen">
            {/* ========================================================================= */}
            {/* LEFT SIDEBAR NAVIGATION (Matching Dokan Reference Image) */}
            {/* ========================================================================= */}
            <aside className="w-full md:w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between flex-shrink-0 transition-colors">
              <div className="space-y-8">
                {/* Brand Logo (Termlyx) */}
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-blue-600 flex items-center justify-center text-white font-black text-lg shadow-md shadow-blue-500/30">
                    <Box className="w-5 h-5 fill-current" />
                  </div>
                  <div>
                    <h1 className="font-extrabold text-lg text-slate-900 dark:text-white tracking-tight">
                      Termlyx
                    </h1>
                    <p className="text-[10px] font-semibold text-slate-400">Renewal Operations OS</p>
                  </div>
                </div>

                {/* Sidebar Navigation Links */}
                <nav className="space-y-1.5">
                  {[
                    { id: "overview", label: "Dashboard", icon: LayoutDashboard },
                    { id: "contracts", label: "Contracts", icon: Calendar, badge: contracts.length },
                    { id: "vendors", label: "Vendors", icon: Building2, badge: vendors.length },
                    { id: "alerts", label: "Alerts", icon: Bell },
                    { id: "api_console", label: "API Sandbox", icon: Terminal },
                    { id: "schema", label: "Schema Models", icon: Layers },
                  ].map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;

                    return (
                      <button
                        key={item.id}
                        onClick={() => setActiveTab(item.id as any)}
                        className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-bold transition ${
                          isActive
                            ? "bg-[#e0f0fe] dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 shadow-sm"
                            : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800/60"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <Icon className={`w-4 h-4 ${isActive ? "text-blue-600 dark:text-blue-400" : "text-slate-400"}`} />
                          <span>{item.label}</span>
                        </div>

                        {item.badge !== undefined && (
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                              isActive
                                ? "bg-blue-600 text-white"
                                : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>
              </div>

              {/* Bottom Sidebar: Role Switcher & Log Out Button */}
              <div className="space-y-4 pt-6 border-t border-slate-100 dark:border-slate-800">
                {/* Quick Demo Role Switcher */}
                <div className="p-3 bg-slate-50 dark:bg-slate-800/80 rounded-2xl border border-slate-100 dark:border-slate-700 space-y-2">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Switch Demo Role:
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleDemoLogin("admin@acme.com")}
                      className={`flex-1 py-1 rounded-xl text-[10px] font-bold border transition ${
                        user?.role === "ADMIN"
                          ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 border-blue-200 dark:border-slate-600 shadow-sm"
                          : "bg-transparent text-slate-600 dark:text-slate-400 border-transparent hover:bg-white dark:hover:bg-slate-700/50"
                      }`}
                    >
                      Admin
                    </button>
                    <button
                      onClick={() => handleDemoLogin("finance@acme.com")}
                      className={`flex-1 py-1 rounded-xl text-[10px] font-bold border transition ${
                        user?.role === "MEMBER"
                          ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 border-blue-200 dark:border-slate-600 shadow-sm"
                          : "bg-transparent text-slate-600 dark:text-slate-400 border-transparent hover:bg-white dark:hover:bg-slate-700/50"
                      }`}
                    >
                      Finance
                    </button>
                  </div>
                </div>

                {/* Log Out Button */}
                <button
                  onClick={() => {
                    setToken("");
                    setUser(null);
                    setContracts([]);
                    setVendors([]);
                    showFeedback("Logged out from Termlyx.", "info");
                  }}
                  className="w-full py-2.5 px-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-900/40 text-rose-600 dark:text-rose-300 border border-rose-100 dark:border-rose-900/50 text-xs font-bold transition flex items-center justify-center gap-2 shadow-sm"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Log Out</span>
                </button>
              </div>
            </aside>

            {/* ========================================================================= */}
            {/* MAIN CONTENT AREA */}
            {/* ========================================================================= */}
            <div className="flex-1 flex flex-col p-4 sm:p-6 lg:p-8 overflow-y-auto">
              {/* Top Bar (Search, Period Toggles, Calendar Date Pill, Profile Avatar) */}
              <header className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800 mb-6">
                {/* Search Bar */}
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 absolute left-3.5 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search contracts, vendors, commercial terms..."
                    value={globalSearch}
                    onChange={(e) => setGlobalSearch(e.target.value)}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-full pl-10 pr-4 py-2 text-xs text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:border-blue-500 shadow-sm transition"
                  />
                </div>

                {/* Right Controls: Period Toggles, Date Pill, User Profile & Upgrade Badge */}
                <div className="flex flex-wrap items-center gap-3">
                  {/* Daily / Monthly / Yearly Toggle Pills */}
                  <div className="flex items-center bg-white dark:bg-slate-900 p-1 rounded-full border border-slate-200 dark:border-slate-800 shadow-sm text-xs">
                    {(["daily", "monthly", "yearly"] as const).map((period) => (
                      <button
                        key={period}
                        onClick={() => setPeriodFilter(period)}
                        className={`px-3.5 py-1 rounded-full font-bold capitalize transition ${
                          periodFilter === period
                            ? "bg-blue-600 text-white shadow-sm"
                            : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                        }`}
                      >
                        {period}
                      </button>
                    ))}
                  </div>

                  {/* Date Pill (Aug 2026) */}
                  <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 px-3.5 py-1.5 rounded-full border border-slate-200 dark:border-slate-800 shadow-sm text-xs font-bold text-slate-700 dark:text-slate-200">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>Aug 2026</span>
                  </div>

                  {/* User Profile Pill */}
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-full py-1 px-3 shadow-sm text-xs">
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {user.name || user.email.split("@")[0]}
                      </span>
                      <div className="w-6 h-6 rounded-full bg-blue-600 text-white text-[10px] font-black flex items-center justify-center shadow-inner">
                        {user.name ? user.name.substring(0, 1) : "A"}
                      </div>
                    </div>

                    {/* Plan Upgrade Pill */}
                    <button
                      onClick={() => setIsUpgradeModalOpen(true)}
                      className={`flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-full border transition ${
                        org?.billingPlan === "PRO"
                          ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300"
                          : org?.billingPlan === "ENTERPRISE"
                          ? "bg-purple-50 dark:bg-purple-950/40 border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300"
                          : "bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 hover:bg-blue-100"
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                      <span>{org?.billingPlan || "FREE"}</span>
                      {(org?.billingPlan || "FREE") === "FREE" && (
                        <span className="ml-1 px-1.5 py-0.2 bg-blue-600 text-white rounded-full text-[9px] font-black">
                          Upgrade
                        </span>
                      )}
                    </button>
                  </div>

                  {/* Refresh Button */}
                  <button
                    onClick={() => fetchData()}
                    disabled={loading}
                    className="p-2 text-slate-400 hover:text-slate-800 dark:hover:text-white bg-white dark:bg-slate-900 rounded-full border border-slate-200 dark:border-slate-800 shadow-sm"
                    title="Refresh Data"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-blue-600" : ""}`} />
                  </button>
                </div>
              </header>

              {/* ========================================================================= */}
              {/* TAB CONTENTS */}
              {/* ========================================================================= */}

              {/* TAB 1: OVERVIEW / DASHBOARD */}
              {activeTab === "overview" && (
                <div className="space-y-6">
                  {/* 1. Dokan 4 Metric Stat Cards */}
                  <MetricCards
                    metrics={portfolioMetrics}
                    onUrgentClick={() => setActiveTab("contracts")}
                    onUpcomingClick={() => setActiveTab("contracts")}
                  />

                  {/* 2. Dokan Earning / Spend Statistics Area Chart */}
                  <CategoryBreakdownChart
                    categories={portfolioMetrics.categories}
                    totalMRS={portfolioMetrics.totalMRS}
                    selectedCategory={selectedCategory}
                    onSelectCategory={setSelectedCategory}
                  />

                  {/* 3. Dokan Managed Vendor Contracts Table */}
                  <ContractTable
                    contracts={contracts}
                    vendors={vendors}
                    selectedCategory={selectedCategory}
                    onCategoryChange={setSelectedCategory}
                    onAddContract={() => {
                      setEditingContract(null);
                      setIsContractModalOpen(true);
                    }}
                    onEditContract={(c) => {
                      setEditingContract(c);
                      setIsContractModalOpen(true);
                    }}
                    onViewContract={(c) => {
                      setSelectedContractForDetails(c);
                      setIsDetailsModalOpen(true);
                    }}
                    onDeleteContract={handleDeleteContract}
                    onUpdateStatus={handleUpdateStatus}
                  />
                </div>
              )}

              {/* TAB 2: CONTRACTS FULL VIEW */}
              {activeTab === "contracts" && (
                <div className="space-y-6">
                  <ContractTable
                    contracts={contracts}
                    vendors={vendors}
                    selectedCategory={selectedCategory}
                    onCategoryChange={setSelectedCategory}
                    onAddContract={() => {
                      setEditingContract(null);
                      setIsContractModalOpen(true);
                    }}
                    onEditContract={(c) => {
                      setEditingContract(c);
                      setIsContractModalOpen(true);
                    }}
                    onViewContract={(c) => {
                      setSelectedContractForDetails(c);
                      setIsDetailsModalOpen(true);
                    }}
                    onDeleteContract={handleDeleteContract}
                    onUpdateStatus={handleUpdateStatus}
                  />
                </div>
              )}

              {/* TAB 3: VENDORS CATALOG */}
              {activeTab === "vendors" && (
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-extrabold text-slate-800 dark:text-white text-base">
                        Registered Vendor Directory
                      </h3>
                      <p className="text-xs text-slate-400">
                        Vendor catalog scoped to {org?.name || "current organization"}
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        setEditingVendor(null);
                        setIsVendorModalOpen(true);
                      }}
                      className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold px-4 py-2 rounded-full transition flex items-center gap-1.5 shadow-md shadow-blue-500/25"
                    >
                      <Plus className="w-3.5 h-3.5" /> Register Vendor
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {vendors.map((v) => (
                      <div
                        key={v.id}
                        className="dokan-card dokan-card-hover p-5 flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-start justify-between">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-2xl bg-blue-50 dark:bg-blue-900/40 border border-blue-100 dark:border-blue-800 flex items-center justify-center font-extrabold text-xs text-blue-600 dark:text-blue-400">
                                {v.name.substring(0, 2).toUpperCase()}
                              </div>
                              <div>
                                <h4 className="font-extrabold text-slate-900 dark:text-white text-sm">
                                  {v.name}
                                </h4>
                                <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/40 px-2 py-0.5 rounded-full border border-blue-100 dark:border-blue-800">
                                  {v.category}
                                </span>
                              </div>
                            </div>

                            {v.website && (
                              <a
                                href={v.website}
                                target="_blank"
                                rel="noreferrer"
                                className="text-slate-400 hover:text-blue-600 p-1 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                              >
                                <ExternalLink className="w-4 h-4" />
                              </a>
                            )}
                          </div>

                          <div className="mt-4 space-y-1.5 text-xs text-slate-500 dark:text-slate-400">
                            <div>
                              Contact: <strong className="text-slate-800 dark:text-slate-200">{v.supportContact || "None"}</strong>
                            </div>
                            <div>
                              Active Contracts:{" "}
                              <strong className="text-emerald-600 dark:text-emerald-400">
                                {v.activeContractsCount || v.contracts?.length || 0}
                              </strong>
                            </div>
                            {v.normalizedAnnualSpend !== undefined && (
                              <div>
                                Annualized Spend:{" "}
                                <strong className="text-slate-900 dark:text-white">
                                  ${v.normalizedAnnualSpend.toLocaleString()}
                                </strong>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 mt-4 flex items-center justify-between">
                          <span className="text-[10px] text-slate-400 font-mono">{v.id.substring(0, 8)}...</span>
                          <button
                            onClick={() => {
                              setEditingVendor(v);
                              setIsVendorModalOpen(true);
                            }}
                            className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 font-bold"
                          >
                            Edit Profile &rarr;
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 4: ALERTS & AUTOMATION */}
              {activeTab === "alerts" && (
                <AlertsPanel token={token} contracts={contracts} />
              )}

              {/* TAB 5: INTERACTIVE API CONSOLE */}
              {activeTab === "api_console" && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-5 space-y-4">
                    <div className="dokan-card p-6">
                      <h3 className="font-extrabold text-slate-900 dark:text-white text-sm mb-3 flex items-center gap-2">
                        <Terminal className="w-4 h-4 text-blue-600" />
                        API Route Request Tester
                      </h3>

                      <div className="mb-4">
                        <label className="text-[11px] text-slate-400 font-semibold mb-1.5 block">
                          Quick Presets:
                        </label>
                        <div className="flex flex-wrap gap-1.5">
                          {[
                            { method: "GET", url: "/api/contracts", payload: "{}" },
                            { method: "GET", url: "/api/vendors", payload: "{}" },
                            { method: "GET", url: "/api/auth/me", payload: "{}" },
                            { method: "GET", url: "/api/notifications", payload: "{}" },
                          ].map((preset, idx) => (
                            <button
                              key={idx}
                              onClick={() => {
                                setApiMethod(preset.method);
                                setApiEndpoint(preset.url);
                                setApiPayload(preset.payload);
                              }}
                              className="text-[10px] bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 px-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-700 font-semibold"
                            >
                              <span className="font-bold text-blue-600 dark:text-blue-400">{preset.method}</span> {preset.url}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-3">
                        <div>
                          <label className="text-[11px] text-slate-600 dark:text-slate-400 font-bold mb-1 block">
                            HTTP Method &amp; Endpoint
                          </label>
                          <div className="flex gap-2">
                            <select
                              value={apiMethod}
                              onChange={(e) => setApiMethod(e.target.value)}
                              className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-2 text-xs font-bold text-blue-600 dark:text-blue-400 focus:outline-none focus:border-blue-500"
                            >
                              <option value="GET">GET</option>
                              <option value="POST">POST</option>
                              <option value="PUT">PUT</option>
                              <option value="DELETE">DELETE</option>
                            </select>
                            <input
                              type="text"
                              value={apiEndpoint}
                              onChange={(e) => setApiEndpoint(e.target.value)}
                              className="flex-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-slate-800 dark:text-white focus:outline-none focus:border-blue-500"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="text-[11px] text-slate-600 dark:text-slate-400 font-bold mb-1 block flex items-center justify-between">
                            <span>Authorization Header (Bearer JWT)</span>
                            <span className="text-emerald-600 dark:text-emerald-400 font-bold">Tenant Scoped</span>
                          </label>
                          <input
                            type="text"
                            readOnly
                            value={token ? `Bearer ${token}` : "No token"}
                            className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate"
                          />
                        </div>

                        {apiMethod !== "GET" && apiMethod !== "DELETE" && (
                          <div>
                            <label className="text-[11px] text-slate-600 dark:text-slate-400 font-bold mb-1 block">
                              JSON Request Body
                            </label>
                            <textarea
                              rows={6}
                              value={apiPayload}
                              onChange={(e) => setApiPayload(e.target.value)}
                              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-xs font-mono text-slate-800 dark:text-white focus:outline-none focus:border-blue-500"
                            />
                          </div>
                        )}

                        <button
                          onClick={handleExecuteApi}
                          disabled={apiLoading}
                          className="w-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold py-2.5 rounded-full transition flex items-center justify-center gap-2 shadow-md shadow-blue-500/25"
                        >
                          {apiLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                          Send API Request
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-7">
                    <div className="dokan-card p-6 h-full flex flex-col">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="font-extrabold text-slate-900 dark:text-white text-sm">Response Output</h3>
                        {apiResponse && (
                          <div className="flex items-center gap-2 text-xs">
                            <span
                              className={`font-mono font-bold px-2.5 py-0.5 rounded-full ${
                                apiResponse.status >= 200 && apiResponse.status < 300
                                  ? "bg-emerald-100 text-emerald-700 border border-emerald-200"
                                  : "bg-rose-100 text-rose-700 border border-rose-200"
                              }`}
                            >
                              {apiResponse.status} {apiResponse.statusText}
                            </span>
                            <span className="text-slate-400 font-mono">{apiResponse.latencyMs}ms</span>
                          </div>
                        )}
                      </div>

                      <div className="flex-1 bg-slate-900 rounded-2xl p-4 font-mono text-xs overflow-auto max-h-[500px] text-emerald-300">
                        {apiResponse ? (
                          <pre>{JSON.stringify(apiResponse.body, null, 2)}</pre>
                        ) : (
                          <div className="text-slate-500 flex flex-col items-center justify-center h-48">
                            <Terminal className="w-8 h-8 mb-2 opacity-40" />
                            <span>Click &quot;Send API Request&quot; to test route handler</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 6: SCHEMA MODELS */}
              {activeTab === "schema" && (
                <div className="dokan-card p-6 space-y-6">
                  <div>
                    <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                      PostgreSQL Relational Schema Architecture
                    </h2>
                    <p className="text-xs text-slate-400">Strict multi-tenant relations with cascade deletion and audit indexes</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs font-mono">
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                      <div className="font-bold text-blue-600 dark:text-blue-400 mb-2">🏢 Organization</div>
                      <ul className="space-y-1 text-slate-700 dark:text-slate-300">
                        <li>id: UUID (PK)</li>
                        <li>name: String</li>
                        <li>billingPlan: FREE | PRO | ENTERPRISE</li>
                        <li>createdAt: DateTime</li>
                        <li className="text-slate-400">↳ 1:N Users, Vendors, Contracts</li>
                      </ul>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                      <div className="font-bold text-blue-600 dark:text-blue-400 mb-2">👤 User</div>
                      <ul className="space-y-1 text-slate-700 dark:text-slate-300">
                        <li>id: UUID (PK)</li>
                        <li>orgId: UUID (FK ➔ Organization)</li>
                        <li>email: String (Unique)</li>
                        <li>passwordHash: String</li>
                        <li>role: ADMIN | MEMBER | VIEWER</li>
                      </ul>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                      <div className="font-bold text-blue-600 dark:text-blue-400 mb-2">🤝 Vendor</div>
                      <ul className="space-y-1 text-slate-700 dark:text-slate-300">
                        <li>id: UUID (PK)</li>
                        <li>orgId: UUID (FK ➔ Organization)</li>
                        <li>name: String</li>
                        <li>category: SAAS | INSURANCE | LEASE | DOMAIN | OTHER</li>
                      </ul>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                      <div className="font-bold text-blue-600 dark:text-blue-400 mb-2">📄 Contract</div>
                      <ul className="space-y-1 text-slate-700 dark:text-slate-300">
                        <li>id: UUID (PK)</li>
                        <li>vendorId: UUID (FK ➔ Vendor)</li>
                        <li>cost: Decimal(12,2)</li>
                        <li>billingCycle: MONTHLY | ANNUAL | MULTI_YEAR</li>
                        <li>renewalDate: DateTime (Indexed)</li>
                        <li>cancellationNoticeDays: Int</li>
                      </ul>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                      <div className="font-bold text-blue-600 dark:text-blue-400 mb-2">🔔 NotificationSetting</div>
                      <ul className="space-y-1 text-slate-700 dark:text-slate-300">
                        <li>id: UUID (PK)</li>
                        <li>orgId: UUID (FK Unique ➔ Org)</li>
                        <li>alertChannels: String[] (EMAIL, SLACK)</li>
                        <li>leadTimesInDays: Int[] ([90, 60, 30, 14, 7])</li>
                      </ul>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                      <div className="font-bold text-blue-600 dark:text-blue-400 mb-2">📬 AlertLog</div>
                      <ul className="space-y-1 text-slate-700 dark:text-slate-300">
                        <li>id: UUID (PK)</li>
                        <li>contractId: UUID (FK ➔ Contract)</li>
                        <li>alertDate: DateTime</li>
                        <li>channel: AlertChannel</li>
                        <li>status: SENT | PENDING | FAILED</li>
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Footer */}
          <footer className="py-4 text-center text-xs text-slate-400 border-t border-slate-200 dark:border-slate-800 mt-auto bg-white/50 dark:bg-slate-900/50">
            Termlyx Vendor &amp; Contract Renewal OS • spendMetrics.ts Financial Analytics • Next.js &amp; Prisma
          </footer>
        </div>
      )}

      {/* Modals */}
      <ContractModal
        isOpen={isContractModalOpen}
        onClose={() => {
          setIsContractModalOpen(false);
          setEditingContract(null);
        }}
        onSave={handleSaveContract}
        contract={editingContract}
        vendors={vendors}
        token={token}
        onOpenVendorModal={() => {
          setEditingVendor(null);
          setIsVendorModalOpen(true);
        }}
      />

      <VendorModal
        isOpen={isVendorModalOpen}
        onClose={() => {
          setIsVendorModalOpen(false);
          setEditingVendor(null);
        }}
        onSave={handleSaveVendor}
        vendor={editingVendor}
      />

      <ContractDetailsModal
        isOpen={isDetailsModalOpen}
        onClose={() => {
          setIsDetailsModalOpen(false);
          setSelectedContractForDetails(null);
        }}
        contract={selectedContractForDetails}
        onEdit={(c) => {
          setEditingContract(c);
          setIsContractModalOpen(true);
        }}
      />

      <UpgradeModal
        isOpen={isUpgradeModalOpen}
        onClose={() => setIsUpgradeModalOpen(false)}
        currentPlan={(org?.billingPlan || "FREE") as BillingPlan}
        token={token}
        onPlanUpdated={(newPlan) => {
          setOrg((prev: any) => ({ ...prev, billingPlan: newPlan }));
          showFeedback(`🎉 Successfully upgraded organization to ${newPlan} plan!`, "success");
          fetchData();
        }}
      />
    </>
  );
}
