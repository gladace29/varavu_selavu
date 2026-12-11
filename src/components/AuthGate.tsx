"use client";

import React, { useState } from "react";
import {
  Building2,
  ShieldCheck,
  Sparkles,
  UserPlus,
  LogIn,
  CheckCircle2,
} from "lucide-react";
import { apiRequest } from "@/lib/apiClient";
import { Input, Select, Button, AlertBanner } from "./ui/Primitives";
import { RoleBadge } from "./ui/Badges";

interface DemoUser {
  id: string;
  name: string;
  email: string;
  role: string;
  title: string;
}

interface AuthGateProps {
  demoUsers: DemoUser[];
  onAuthenticated: () => void;
}

export default function AuthGate({ demoUsers, onAuthenticated }: AuthGateProps) {
  const [mode, setMode] = useState<"login" | "register">(
    demoUsers.length > 0 ? "login" : "register"
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [companyName, setCompanyName] = useState("");
  const [baseCurrency, setBaseCurrency] = useState<"INR" | "USD">("INR");
  const [cashBalance, setCashBalance] = useState("5000000");
  const [monthlyRevenue, setMonthlyRevenue] = useState("0");
  const [name, setName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");

  const runAuthAction = async (fn: () => Promise<unknown>) => {
    setLoading(true);
    setError("");
    try {
      await fn();
      onAuthenticated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl grid md:grid-cols-2 gap-8 bg-white border border-slate-200 rounded-2xl p-6 md:p-8 shadow-sm">
        {/* Left: Product Highlights */}
        <div className="flex flex-col justify-between space-y-6 pr-0 md:pr-6 border-b md:border-b-0 md:border-r border-slate-200 pb-6 md:pb-0">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold mb-4">
              <Sparkles className="w-3.5 h-3.5" />
              Varavu Selavu · Startup Spend OS
            </div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
              Company Money, Burn &amp; Runway — Unified
            </h1>
            <p className="text-slate-600 text-sm mt-2.5 leading-relaxed">
              Built for founders, directors, and finance teams. Separate{" "}
              <span className="text-slate-900 font-semibold">Company Money</span>{" "}
              from{" "}
              <span className="text-slate-900 font-semibold">Out-of-Pocket</span>{" "}
              spend, monitor live runway, and stay GST/audit ready.
            </p>
          </div>

          <div className="space-y-2.5 bg-slate-50 border border-slate-200/80 rounded-xl p-4">
            {[
              "Add Directors & team members with role-based spend limits",
              "Mark every expense: Company Money vs. Out-of-Pocket Reimbursable",
              "Real-time Burn Rate, Runway & What-If Scenario Simulator",
              "Department budgets, SaaS renewal alerts & CSV duplicate scanner",
            ].map((item) => (
              <div key={item} className="flex items-start gap-2.5 text-xs text-slate-700">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{item}</span>
              </div>
            ))}
          </div>

          {demoUsers.length > 0 && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Quick Workspace Entry
              </div>
              <div className="space-y-2">
                {demoUsers.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    disabled={loading}
                    onClick={() =>
                      runAuthAction(() =>
                        apiRequest("/api/auth/switch", {
                          method: "POST",
                          body: { userId: u.id },
                        })
                      )
                    }
                    className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg bg-white hover:bg-emerald-50/50 border border-slate-200 hover:border-emerald-300 transition text-left cursor-pointer"
                  >
                    <div>
                      <div className="text-sm font-medium text-slate-900">
                        {u.name}
                      </div>
                      <div className="text-xs text-slate-500">{u.title}</div>
                    </div>
                    <RoleBadge role={u.role} />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Login / Register Form */}
        <div>
          <div className="flex gap-2 p-1 bg-slate-100 rounded-lg border border-slate-200 mb-5">
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError("");
              }}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-md transition cursor-pointer ${
                mode === "register"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              New Company
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError("");
              }}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-md transition cursor-pointer ${
                mode === "login"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              Sign In
            </button>
          </div>

          <div className="mb-4">
            <AlertBanner message={error} tone="error" />
          </div>

          {mode === "login" ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                runAuthAction(() =>
                  apiRequest("/api/auth/login", {
                    method: "POST",
                    body: { email, password },
                  })
                );
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Work Email
                </label>
                <Input
                  type="email"
                  required
                  placeholder="founder@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Password
                </label>
                <Input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={loading} className="w-full py-2.5">
                {loading ? "Signing in..." : "Sign In to Workspace"}
              </Button>
            </form>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                runAuthAction(() =>
                  apiRequest("/api/auth/register", {
                    method: "POST",
                    body: {
                      companyName,
                      baseCurrency,
                      cashBalance: Number(cashBalance),
                      monthlyRevenue: Number(monthlyRevenue),
                      name,
                      email: regEmail,
                      password: regPassword,
                    },
                  })
                );
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Company Name
                </label>
                <div className="relative">
                  <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-2" />
                  <Input
                    type="text"
                    required
                    placeholder="Acme Tech Pvt Ltd"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Currency
                  </label>
                  <Select
                    value={baseCurrency}
                    onChange={(e) =>
                      setBaseCurrency(e.target.value as "INR" | "USD")
                    }
                  >
                    <option value="INR">INR (₹)</option>
                    <option value="USD">USD ($)</option>
                  </Select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Cash Balance
                  </label>
                  <Input
                    type="number"
                    value={cashBalance}
                    onChange={(e) => setCashBalance(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Monthly Rev
                  </label>
                  <Input
                    type="number"
                    value={monthlyRevenue}
                    onChange={(e) => setMonthlyRevenue(e.target.value)}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Your Name
                  </label>
                  <Input
                    type="text"
                    required
                    placeholder="Founder Name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Work Email
                  </label>
                  <Input
                    type="email"
                    required
                    placeholder="you@company.com"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Password
                </label>
                <Input
                  type="password"
                  required
                  placeholder="Create a password"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={loading} className="w-full py-2.5">
                {loading ? "Creating Company..." : "Create Company Workspace"}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
