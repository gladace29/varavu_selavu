"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  LayoutDashboard,
  ReceiptText,
  Users,
  Repeat,
  Plus,
  LogOut,
  Building2,
} from "lucide-react";
import { DashboardData } from "@/types/spend";
import AuthGate from "@/components/AuthGate";
import OverviewTab from "@/components/OverviewTab";
import ExpensesTab from "@/components/ExpensesTab";
import TeamBudgetsTab from "@/components/TeamBudgetsTab";
import SaasImportTab from "@/components/SaasImportTab";
import LogExpenseModal from "@/components/LogExpenseModal";

type TabId = "overview" | "expenses" | "team" | "saas";

interface DemoUser {
  id: string;
  name: string;
  email: string;
  role: string;
  title: string;
}

export default function HomePage() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<DashboardData | null>(null);
  const [demoUsers, setDemoUsers] = useState<DemoUser[]>([]);
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);

  const loadApp = useCallback(async () => {
    try {
      const meRes = await fetch("/api/auth/me", { cache: "no-store" });
      const meData = await meRes.json();

      if (!meData.user) {
        setData(null);
        setDemoUsers(meData.demoUsers ?? []);
        setLoading(false);
        return;
      }

      const dashRes = await fetch("/api/dashboard", { cache: "no-store" });
      if (dashRes.ok) {
        const dashData = (await dashRes.json()) as DashboardData;
        setData(dashData);
      }
    } catch (err) {
      console.error("Failed to load dashboard:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadApp();
  }, [loadApp]);

  const handleSwitchUser = async (userId: string) => {
    await fetch("/api/auth/switch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    });
    loadApp();
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setData(null);
    loadApp();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#090d16] flex items-center justify-center text-slate-400 text-sm">
        Loading LedgerFlow OS...
      </div>
    );
  }

  if (!data) {
    return <AuthGate demoUsers={demoUsers} onAuthenticated={loadApp} />;
  }

  const tabs: Array<{ id: TabId; label: string; icon: React.ReactNode; badge?: number }> = [
    {
      id: "overview",
      label: "Command Center",
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
    {
      id: "expenses",
      label: "Expenses & Approvals",
      icon: <ReceiptText className="w-4 h-4" />,
      badge: data.metrics.pendingApprovalsCount || undefined,
    },
    {
      id: "team",
      label: "Directors & Budgets",
      icon: <Users className="w-4 h-4" />,
    },
    {
      id: "saas",
      label: "SaaS & CSV Import",
      icon: <Repeat className="w-4 h-4" />,
    },
  ];

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100 flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-[#090d16]/90 backdrop-blur border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm sm:text-base text-white">
                  {data.company.name}
                </span>
                <span className="hidden sm:inline-block text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-medium">
                  {data.company.baseCurrency}
                </span>
              </div>
              <div className="text-[11px] text-slate-400">
                LedgerFlow OS {data.company.gstNumber ? `· GSTIN: ${data.company.gstNumber}` : ""}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Active User / Director Switcher */}
            <div className="hidden md:flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1">
              <span className="text-[11px] text-slate-400">Acting as:</span>
              <select
                value={data.currentUser.id}
                onChange={(e) => handleSwitchUser(e.target.value)}
                className="bg-transparent text-xs font-semibold text-emerald-300 focus:outline-none cursor-pointer"
              >
                {data.users.map((u) => (
                  <option key={u.id} value={u.id} className="bg-slate-900 text-white">
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={() => setExpenseModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition shadow-lg shadow-emerald-500/10"
            >
              <Plus className="w-4 h-4" />
              Log Expense
            </button>

            <button
              onClick={handleLogout}
              title="Sign Out"
              className="p-2 rounded-lg border border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-white transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-1 overflow-x-auto">
          {tabs.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition whitespace-nowrap ${
                  active
                    ? "border-emerald-500 text-emerald-400"
                    : "border-transparent text-slate-400 hover:text-slate-200"
                }`}
              >
                {t.icon}
                {t.label}
                {t.badge ? (
                  <span className="px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px]">
                    {t.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        {activeTab === "overview" && (
          <OverviewTab data={data} onNavigate={setActiveTab} />
        )}
        {activeTab === "expenses" && (
          <ExpensesTab
            data={data}
            onRefresh={loadApp}
            onOpenNewExpense={() => setExpenseModalOpen(true)}
          />
        )}
        {activeTab === "team" && (
          <TeamBudgetsTab data={data} onRefresh={loadApp} />
        )}
        {activeTab === "saas" && (
          <SaasImportTab data={data} onRefresh={loadApp} />
        )}
      </main>

      <LogExpenseModal
        open={expenseModalOpen}
        onClose={() => setExpenseModalOpen(false)}
        onCreated={loadApp}
        currentUser={data.currentUser}
        users={data.users}
        budgets={data.budgets}
        defaultCurrency={data.company.baseCurrency}
      />
    </div>
  );
}
