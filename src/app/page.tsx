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
  Landmark,
  Menu,
  X,
} from "lucide-react";
import { DashboardData } from "@/types/spend";
import { apiRequest } from "@/lib/apiClient";
import AuthGate from "@/components/AuthGate";
import OverviewTab from "@/components/OverviewTab";
import ExpensesTab from "@/components/ExpensesTab";
import TeamBudgetsTab from "@/components/TeamBudgetsTab";
import SaasImportTab from "@/components/SaasImportTab";
import DebtTab from "@/components/DebtTab";
import LogExpenseModal from "@/components/LogExpenseModal";
import { Button, Toast } from "@/components/ui/Primitives";

type TabId = "overview" | "expenses" | "team" | "saas" | "debt";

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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    tone: "success" | "error";
  } | null>(null);

  const notify = useCallback(
    (message: string, tone: "success" | "error" = "success") => {
      setToast({ message, tone });
      setTimeout(() => {
        setToast((prev) => (prev?.message === message ? null : prev));
      }, 3500);
    },
    []
  );

  const loadApp = useCallback(async () => {
    try {
      const meData = await apiRequest<{
        user: DashboardData["currentUser"] | null;
        demoUsers?: DemoUser[];
      }>("/api/auth/me");

      if (!meData.user) {
        setData(null);
        setDemoUsers(meData.demoUsers ?? []);
        setLoading(false);
        return;
      }

      const dashData = await apiRequest<DashboardData>("/api/dashboard");
      setData(dashData);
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
    try {
      await apiRequest("/api/auth/switch", {
        method: "POST",
        body: { userId },
      });
      notify("Switched active team member");
      loadApp();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Switch failed", "error");
    }
  };

  const handleLogout = async () => {
    await apiRequest("/api/auth/logout", { method: "POST" });
    setData(null);
    loadApp();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center text-slate-500 text-sm">
        Loading Varavu Selavu...
      </div>
    );
  }

  if (!data) {
    return (
      <>
        <AuthGate demoUsers={demoUsers} onAuthenticated={loadApp} />
        <Toast toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  const tabs: Array<{
    id: TabId;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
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
    {
      id: "debt",
      label: "Debt & Loans",
      icon: <Landmark className="w-4 h-4" />,
      badge: data.metrics.activeDebtPlatforms || undefined,
    },
  ];

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm sm:text-base text-slate-900 truncate">
                  {data.company.name}
                </span>
                <span className="hidden sm:inline-block text-[10px] px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-semibold border border-slate-200 shrink-0">
                  {data.company.baseCurrency}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 truncate">
                Varavu Selavu
                {data.company.gstNumber
                  ? ` · GSTIN: ${data.company.gstNumber}`
                  : ""}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Active User / Director Switcher */}
            {data.users.length > 1 && (
              <div className="hidden md:flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5">
                <span className="text-[11px] text-slate-500">Acting as:</span>
                <select
                  value={data.currentUser.id}
                  onChange={(e) => handleSwitchUser(e.target.value)}
                  className="bg-transparent text-xs font-semibold text-emerald-700 focus:outline-none cursor-pointer"
                >
                  {data.users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.role})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <Button onClick={() => setExpenseModalOpen(true)} className="px-2.5 sm:px-3.5">
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Log Expense</span>
              <span className="sm:hidden">Expense</span>
            </Button>

            <button
              onClick={handleLogout}
              title="Sign Out"
              className="hidden md:inline-flex p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-500 hover:text-slate-900 transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>

            {/* Mobile Sandwich (Hamburger) Menu Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={mobileMenuOpen}
              className="md:hidden p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 transition cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Sandwich Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-3 py-3 space-y-3 shadow-lg">
            <nav className="space-y-1">
              {tabs.map((t) => {
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(t.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                      active
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      {t.icon}
                      {t.label}
                    </span>
                    {t.badge ? (
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-semibold">
                        {t.badge}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </nav>

            {data.users.length > 1 && (
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-500 shrink-0">
                  Acting as:
                </span>
                <select
                  value={data.currentUser.id}
                  onChange={(e) => {
                    handleSwitchUser(e.target.value);
                    setMobileMenuOpen(false);
                  }}
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-emerald-700 focus:outline-none"
                >
                  {data.users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.role})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
              <span className="text-[11px] text-slate-500 truncate">
                Signed in as{" "}
                <strong className="text-slate-700">{data.currentUser.name}</strong>
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          </div>
        )}

        {/* Desktop Navigation Tabs */}
        <div className="hidden md:flex max-w-7xl mx-auto px-6 items-center gap-1 overflow-x-auto">
          {tabs.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition whitespace-nowrap cursor-pointer ${
                  active
                    ? "border-emerald-600 text-emerald-700"
                    : "border-transparent text-slate-500 hover:text-slate-900"
                }`}
              >
                {t.icon}
                {t.label}
                {t.badge ? (
                  <span className="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-semibold">
                    {t.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6">
        {activeTab === "overview" && (
          <OverviewTab
            data={data}
            onNavigate={setActiveTab}
            onOpenNewExpense={() => setExpenseModalOpen(true)}
          />
        )}
        {activeTab === "expenses" && (
          <ExpensesTab
            data={data}
            onRefresh={loadApp}
            onOpenNewExpense={() => setExpenseModalOpen(true)}
            onNotify={notify}
          />
        )}
        {activeTab === "team" && (
          <TeamBudgetsTab
            data={data}
            onRefresh={loadApp}
            onNotify={notify}
          />
        )}
        {activeTab === "saas" && (
          <SaasImportTab
            data={data}
            onRefresh={loadApp}
            onNotify={notify}
          />
        )}
        {activeTab === "debt" && (
          <DebtTab
            data={data}
            onRefresh={loadApp}
            onNotify={notify}
          />
        )}
      </main>

      <LogExpenseModal
        open={expenseModalOpen}
        onClose={() => setExpenseModalOpen(false)}
        onCreated={() => {
          notify("Expense logged successfully");
          loadApp();
        }}
        currentUser={data.currentUser}
        users={data.users}
        budgets={data.budgets}
        defaultCurrency={data.company.baseCurrency}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
