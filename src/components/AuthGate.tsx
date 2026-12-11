"use client";

import React, { useState } from "react";
import { Building2, ShieldCheck, Sparkles, UserPlus, LogIn } from "lucide-react";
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
  const [mode, setMode] = useState<"login" | "register">("login");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [email, setEmail] = useState("aarav@novastack.io");
  const [password, setPassword] = useState("password123");

  const [companyName, setCompanyName] = useState("");
  const [baseCurrency, setBaseCurrency] = useState<"INR" | "USD">("INR");
  const [cashBalance, setCashBalance] = useState("5000000");
  const [monthlyRevenue, setMonthlyRevenue] = useState("250000");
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
    <div className="min-h-screen bg-[#090d16] text-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl grid md:grid-cols-2 gap-6 bg-[#0f1623] border border-slate-800/80 rounded-2xl p-6 md:p-8 shadow-2xl">
        <div className="flex flex-col justify-between space-y-6 pr-0 md:pr-4 border-b md:border-b-0 md:border-r border-slate-800/80 pb-6 md:pb-0">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-medium mb-4">
              <Sparkles className="w-3.5 h-3.5" />
              Startup Spend &amp; Runway OS
            </div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white">
              LedgerFlow OS
            </h1>
            <p className="text-slate-400 text-sm mt-2 leading-relaxed">
              Built for founders, directors, and finance teams. Track{" "}
              <span className="text-slate-200 font-medium">Company Money</span>{" "}
              vs{" "}
              <span className="text-slate-200 font-medium">Out-of-Pocket</span>{" "}
              spend, monitor real-time burn &amp; runway, and stay GST/audit
              ready.
            </p>
          </div>

          {demoUsers.length > 0 && (
            <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                1-Click Demo: NovaStack Labs Pvt Ltd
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
                    className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg bg-slate-800/60 hover:bg-slate-800 border border-slate-700/60 hover:border-emerald-500/40 transition text-left group"
                  >
                    <div>
                      <div className="text-sm font-medium text-white group-hover:text-emerald-300 transition">
                        {u.name}
                      </div>
                      <div className="text-xs text-slate-400">{u.title}</div>
                    </div>
                    <RoleBadge role={u.role} />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div>
          <div className="flex gap-2 p-1 bg-slate-900/90 rounded-lg border border-slate-800 mb-5">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError("");
              }}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-md transition ${
                mode === "login"
                  ? "bg-emerald-500 text-slate-950"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError("");
              }}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-md transition ${
                mode === "register"
                  ? "bg-emerald-500 text-slate-950"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              New Company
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
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Work Email
                </label>
                <Input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Password
                </label>
                <Input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Demo password: <code className="text-slate-300">password123</code>
                </p>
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
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Company Name
                </label>
                <div className="relative">
                  <Building2 className="w-4 h-4 text-slate-500 absolute left-3 top-2" />
                  <Input
                    type="text"
                    required
                    placeholder="Acme AI Pvt Ltd"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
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
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    Cash Balance
                  </label>
                  <Input
                    type="number"
                    value={cashBalance}
                    onChange={(e) => setCashBalance(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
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
                  <label className="block text-xs font-medium text-slate-400 mb-1">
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
                  <label className="block text-xs font-medium text-slate-400 mb-1">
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
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Password
                </label>
                <Input
                  type="password"
                  required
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
