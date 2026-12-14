"use client";

import React, { useState } from "react";
import {
  Building2,
  ShieldCheck,
  UserPlus,
  LogIn,
  CheckCircle2,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  Landmark,
} from "lucide-react";
import { apiRequest } from "@/lib/apiClient";
import { Input, Button, AlertBanner } from "./ui/Primitives";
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

interface CoinSpec {
  id: number;
  left: string;
  size: number;
  duration: string;
  tumbleDuration: string;
  delay: string;
  drift: string;
  rot: string;
  opacity: number;
  blur?: boolean;
  symbol: "₹" | "$";
}

const FALLING_COINS: CoinSpec[] = [
  { id: 1, left: "6%", size: 96, duration: "6.8s", tumbleDuration: "3.1s", delay: "-1.2s", drift: "22px", rot: "320deg", opacity: 0.92, symbol: "₹" },
  { id: 2, left: "24%", size: 68, duration: "8.4s", tumbleDuration: "2.6s", delay: "-4.5s", drift: "-18px", rot: "-290deg", opacity: 0.65, blur: true, symbol: "$" },
  { id: 3, left: "46%", size: 106, duration: "7.2s", tumbleDuration: "3.6s", delay: "-2.8s", drift: "28px", rot: "360deg", opacity: 0.95, symbol: "₹" },
  { id: 4, left: "68%", size: 78, duration: "6.2s", tumbleDuration: "2.8s", delay: "-0.6s", drift: "-24px", rot: "280deg", opacity: 0.85, symbol: "₹" },
  { id: 5, left: "82%", size: 92, duration: "8.9s", tumbleDuration: "3.4s", delay: "-5.1s", drift: "-14px", rot: "-340deg", opacity: 0.72, blur: true, symbol: "$" },
  { id: 6, left: "14%", size: 60, duration: "7.6s", tumbleDuration: "2.4s", delay: "-6.0s", drift: "16px", rot: "300deg", opacity: 0.55, blur: true, symbol: "₹" },
  { id: 7, left: "36%", size: 84, duration: "6.5s", tumbleDuration: "3.0s", delay: "-3.4s", drift: "-20px", rot: "330deg", opacity: 0.88, symbol: "$" },
  { id: 8, left: "58%", size: 64, duration: "9.2s", tumbleDuration: "2.9s", delay: "-1.9s", drift: "19px", rot: "-260deg", opacity: 0.6, blur: true, symbol: "₹" },
  { id: 9, left: "74%", size: 102, duration: "7.8s", tumbleDuration: "3.8s", delay: "-4.0s", drift: "25px", rot: "350deg", opacity: 0.9, symbol: "₹" },
  { id: 10, left: "-2%", size: 80, duration: "8.1s", tumbleDuration: "3.3s", delay: "-2.1s", drift: "20px", rot: "290deg", opacity: 0.78, symbol: "$" },
];

function GoldCoinSvg({ size, symbol }: { size: number; symbol: "₹" | "$" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className="drop-shadow-[0_10px_20px_rgba(245,158,11,0.35)]"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`coinFace-${symbol}`} cx="32%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="30%" stopColor="#fde047" />
          <stop offset="68%" stopColor="#eab308" />
          <stop offset="100%" stopColor="#b45309" />
        </radialGradient>
        <linearGradient id={`coinRim-${symbol}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#d97706" />
          <stop offset="100%" stopColor="#78350f" />
        </linearGradient>
      </defs>
      {/* Outer metallic rim */}
      <circle cx="50" cy="50" r="47" fill={`url(#coinRim-${symbol})`} />
      {/* Main gold face */}
      <circle cx="50" cy="50" r="41" fill={`url(#coinFace-${symbol})`} />
      {/* Embossed inner ring */}
      <circle
        cx="50"
        cy="50"
        r="34"
        fill="none"
        stroke="#fef08a"
        strokeOpacity="0.65"
        strokeWidth="2"
        strokeDasharray="4 3"
      />
      {/* Diagonal specular highlight */}
      <path
        d="M22 34 C32 18, 54 14, 70 22"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.55"
        strokeWidth="4"
        strokeLinecap="round"
      />
      {/* Embossed currency symbol */}
      <text
        x="50"
        y="62"
        textAnchor="middle"
        fontSize="40"
        fontWeight="800"
        fill="#78350f"
        opacity="0.85"
      >
        {symbol}
      </text>
      <text
        x="49"
        y="60"
        textAnchor="middle"
        fontSize="40"
        fontWeight="800"
        fill="#fef9c3"
        opacity="0.7"
      >
        {symbol}
      </text>
    </svg>
  );
}

export default function AuthGate({ demoUsers, onAuthenticated }: AuthGateProps) {
  const [mode, setMode] = useState<"login" | "register">(
    demoUsers.length > 0 ? "login" : "register"
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [companyName, setCompanyName] = useState("");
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
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-emerald-50/50 text-slate-900 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-5xl grid md:grid-cols-12 bg-white border border-slate-200/90 rounded-3xl shadow-2xl shadow-slate-300/60 overflow-hidden">
        {/* Left: Executive Brand Panel with Falling Huge Gold Coins */}
        <div className="md:col-span-5 bg-gradient-to-br from-slate-950 via-slate-900 to-amber-950/90 text-white p-5 sm:p-7 md:p-9 flex flex-col justify-between space-y-5 md:space-y-8 relative overflow-hidden md:min-h-[520px]">
          {/* Ambient golden & emerald glow */}
          <div className="absolute -top-20 -left-16 w-72 h-72 rounded-full bg-amber-400/20 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -right-20 w-72 h-72 rounded-full bg-emerald-500/15 blur-3xl pointer-events-none" />

          {/* Animated Falling Gold Coins Layer */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            {FALLING_COINS.map((coin) => (
              <div
                key={coin.id}
                style={
                  {
                    left: coin.left,
                    "--fall-duration": coin.duration,
                    "--fall-delay": coin.delay,
                    "--coin-drift": coin.drift,
                    "--coin-rot": coin.rot,
                    "--coin-opacity": coin.opacity,
                  } as React.CSSProperties
                }
                className={`absolute top-0 animate-coin-fall ${
                  coin.blur ? "blur-[1px]" : ""
                }`}
              >
                <div
                  style={
                    {
                      "--tumble-duration": coin.tumbleDuration,
                    } as React.CSSProperties
                  }
                  className="animate-coin-tumble"
                >
                  <GoldCoinSvg size={coin.size} symbol={coin.symbol} />
                </div>
              </div>
            ))}
          </div>

          <div className="relative z-10 space-y-5">
            {/* Hero Brand Showcase: Varavu Selavu */}
            <div>
              <div className="text-3xl sm:text-4xl font-extrabold tracking-tight bg-gradient-to-r from-amber-200 via-amber-50 to-white bg-clip-text text-transparent leading-tight">
                Varavu Selavu
              </div>
              <div className="mt-1 text-xs font-semibold uppercase tracking-widest text-amber-300/90">
                Spend, Runway &amp; Debt OS
              </div>
            </div>

            <div className="rounded-2xl bg-slate-950/55 backdrop-blur-md border border-white/10 p-5 shadow-lg">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white leading-snug">
                Company Money, Burn &amp; Debt — Unified
              </h1>
              <p className="text-slate-200 text-xs sm:text-sm mt-2.5 leading-relaxed">
                Built for founders, directors, and finance teams. Separate{" "}
                <span className="text-amber-300 font-semibold">Company Money</span>{" "}
                from{" "}
                <span className="text-emerald-300 font-semibold">Out-of-Pocket</span>{" "}
                spend, track every loan&apos;s payment flow, and monitor live runway.
              </p>
            </div>

            <div className="hidden sm:block space-y-2.5 rounded-2xl bg-slate-950/55 backdrop-blur-md border border-white/10 p-4 shadow-lg">
              {[
                {
                  icon: <CheckCircle2 className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />,
                  text: "Role-based access & spend limits for Founders, Directors & Finance",
                },
                {
                  icon: <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />,
                  text: "Separate Company Money vs. Out-of-Pocket Reimbursables",
                },
                {
                  icon: <Landmark className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />,
                  text: "Unified Debt & Loans ledger with payoff flow & closure steps",
                },
                {
                  icon: <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />,
                  text: "Real-time Burn, Runway Simulator, SaaS & CSV duplicate scan",
                },
              ].map((item) => (
                <div
                  key={item.text}
                  className="flex items-start gap-2.5 text-xs text-slate-100 leading-relaxed"
                >
                  {item.icon}
                  <span>{item.text}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="relative z-10 hidden sm:flex px-3.5 py-2.5 rounded-xl bg-slate-950/55 backdrop-blur-md border border-white/10 items-center gap-2.5 text-[11px] text-slate-300">
            <ShieldCheck className="w-4 h-4 text-amber-300 shrink-0" />
            <span>Audit-logged financial controls &amp; encrypted session auth</span>
          </div>
        </div>

        {/* Right: Auth Form & Quick Switch */}
        <div className="md:col-span-7 p-5 sm:p-7 md:p-9 flex flex-col justify-center">
          <div className="max-w-md w-full mx-auto space-y-5">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                {mode === "login"
                  ? "Sign in to your workspace"
                  : "Create your company workspace"}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                {mode === "login"
                  ? "Enter your work credentials or pick a team profile below."
                  : "Set up your organization in seconds and invite directors anytime."}
              </p>
            </div>

            {/* Mode Tabs */}
            <div className="flex gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError("");
                }}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg transition cursor-pointer ${
                  mode === "login"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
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
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg transition cursor-pointer ${
                  mode === "register"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                New Company
              </button>
            </div>

            <AlertBanner message={error} tone="error" />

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
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Work Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <Input
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="founder@company.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="pl-9 py-2.5"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <Input
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="current-password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pl-9 pr-9 py-2.5"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 text-xs font-semibold"
                >
                  {loading ? "Signing in..." : "Sign In to Workspace"}
                  {!loading && <ArrowRight className="w-3.5 h-3.5" />}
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
                        name,
                        email: regEmail,
                        password: regPassword,
                      },
                    })
                  );
                }}
                className="space-y-3.5"
              >
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Company Name
                  </label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <Input
                      type="text"
                      required
                      placeholder="Acme Tech Pvt Ltd"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      className="pl-9 py-2.5"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Your Name
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <Input
                        type="text"
                        required
                        placeholder="Founder Name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="pl-9 py-2.5"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Work Email
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <Input
                        type="email"
                        required
                        placeholder="you@company.com"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        className="pl-9 py-2.5"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <Input
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="new-password"
                      placeholder="Create a strong password"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      className="pl-9 pr-9 py-2.5"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 text-xs font-semibold"
                >
                  {loading ? "Creating Company..." : "Create Company Workspace"}
                  {!loading && <ArrowRight className="w-3.5 h-3.5" />}
                </Button>
              </form>
            )}

            {/* Quick Workspace Entry */}
            {demoUsers.length > 0 && (
              <div className="pt-4 border-t border-slate-200">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Quick Workspace Entry
                  </span>
                  <span className="text-[11px] text-slate-400">
                    1-click role switch
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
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
                      className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 hover:bg-emerald-50/70 border border-slate-200 hover:border-emerald-300 transition text-left cursor-pointer disabled:opacity-50"
                    >
                      <div className="min-w-0 pr-2">
                        <div className="text-xs font-semibold text-slate-900 truncate">
                          {u.name}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {u.title}
                        </div>
                      </div>
                      <RoleBadge role={u.role} />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
