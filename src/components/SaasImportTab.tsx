"use client";

import React, { useState } from "react";
import { Repeat, Upload, Sparkles, CalendarClock, Plus } from "lucide-react";
import { DashboardData } from "@/types/spend";
import { formatMoney } from "@/lib/finance";
import { apiRequest } from "@/lib/apiClient";
import { Card, SectionHeader, Input, Select, Button } from "./ui/Primitives";

interface SaasImportTabProps {
  data: DashboardData;
  onRefresh: () => void;
}

const SAMPLE_CSV = `date,vendor,description,amount,currency,fundingSource
2026-12-10,Vercel Pro,Frontend & edge hosting,120,USD,COMPANY_MONEY
2026-12-09,Amazon Web Services,Production EKS cluster,3420,USD,COMPANY_MONEY
2026-12-08,Uber Business,Airport cab for client meeting,1450,INR,REIMBURSABLE
2026-12-07,Linear,Engineering sprint tracking,160,USD,COMPANY_MONEY`;

export default function SaasImportTab({ data, onRefresh }: SaasImportTabProps) {
  const curr = data.company.baseCurrency;

  const [vendorName, setVendorName] = useState("");
  const [amount, setAmount] = useState("");
  const [subCurrency, setSubCurrency] = useState<"USD" | "INR">("USD");
  const [billingCycle, setBillingCycle] = useState<"MONTHLY" | "YEARLY">(
    "MONTHLY"
  );
  const [seatsCount, setSeatsCount] = useState("5");

  const [csvText, setCsvText] = useState("");
  const [importStatus, setImportStatus] = useState("");
  const [importing, setImporting] = useState(false);

  const handleAddSub = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest("/api/subscriptions", {
      method: "POST",
      body: {
        vendorName,
        amount: Number(amount),
        currency: subCurrency,
        billingCycle,
        seatsCount: Number(seatsCount),
      },
    });
    setVendorName("");
    setAmount("");
    onRefresh();
  };

  const handleToggleSub = async (id: string, status: string) => {
    await apiRequest("/api/subscriptions", {
      method: "PATCH",
      body: { id, status },
    });
    onRefresh();
  };

  const handleCsvImport = async () => {
    setImporting(true);
    setImportStatus("");
    try {
      const lines = csvText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length < 2) {
        setImportStatus(
          "Please include a header row and at least 1 transaction row."
        );
        return;
      }

      const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
      const rows = lines.slice(1).map((line) => {
        const cols = line.split(",").map((c) => c.trim());
        const obj: Record<string, string> = {};
        headers.forEach((h, idx) => {
          obj[h] = cols[idx] ?? "";
        });
        return {
          date: obj.date || undefined,
          vendor: obj.vendor || obj.merchant || "Unknown Vendor",
          description: obj.description || obj.memo || obj.vendor,
          amount: Number(obj.amount || 0),
          currency: obj.currency || curr,
          fundingSource: obj.fundingsource || "COMPANY_MONEY",
        };
      });

      const out = await apiRequest<{
        importedCount: number;
        flaggedCount: number;
      }>("/api/import-csv", { method: "POST", body: { rows } });
      setImportStatus(
        `Imported ${out.importedCount} transactions (${out.flaggedCount} flagged as potential duplicates).`
      );
      onRefresh();
    } catch (err) {
      setImportStatus(err instanceof Error ? err.message : "Import failed");
    } finally {
      setImporting(false);
    }
  };

  const in14Days = Date.now() + 14 * 24 * 60 * 60 * 1000;

  return (
    <div className="space-y-6">
      <Card>
        <SectionHeader
          title="SaaS & Recurring Spend Intelligence"
          subtitle={`Active SaaS Monthly Burn: ${formatMoney(data.metrics.activeSaasMonthly, curr)}/mo`}
          icon={<Repeat className="w-4 h-4 text-indigo-400" />}
          action={
            <form
              onSubmit={handleAddSub}
              className="flex flex-wrap items-center gap-2"
            >
              <Input
                type="text"
                required
                placeholder="SaaS Vendor (e.g. Notion)"
                value={vendorName}
                onChange={(e) => setVendorName(e.target.value)}
                className="w-40 py-1.5"
              />
              <Input
                type="number"
                required
                placeholder="Amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-24 py-1.5"
              />
              <Select
                value={subCurrency}
                onChange={(e) =>
                  setSubCurrency(e.target.value as "USD" | "INR")
                }
                className="w-auto py-1.5"
              >
                <option value="USD">USD</option>
                <option value="INR">INR</option>
              </Select>
              <Select
                value={billingCycle}
                onChange={(e) =>
                  setBillingCycle(e.target.value as "MONTHLY" | "YEARLY")
                }
                className="w-auto py-1.5"
              >
                <option value="MONTHLY">Monthly</option>
                <option value="YEARLY">Yearly</option>
              </Select>
              <Input
                type="number"
                placeholder="Seats"
                value={seatsCount}
                onChange={(e) => setSeatsCount(e.target.value)}
                className="w-16 py-1.5"
              />
              <Button type="submit" variant="indigo" className="py-1.5">
                <Plus className="w-3.5 h-3.5" />
                Add SaaS
              </Button>
            </form>
          }
        />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {data.subscriptions.map((s) => {
            const renewingSoon =
              s.status === "ACTIVE" &&
              new Date(s.nextRenewalDate).getTime() <= in14Days;
            return (
              <div
                key={s.id}
                className={`p-4 rounded-xl border ${
                  renewingSoon
                    ? "bg-amber-950/15 border-amber-500/30"
                    : "bg-slate-900/60 border-slate-800/80"
                }`}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <div className="text-sm font-semibold text-white">
                      {s.vendorName}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {s.seatsCount} seats · {s.billingCycle}
                    </div>
                  </div>
                  <div className="text-right tabular-nums">
                    <div className="text-sm font-bold text-white">
                      {formatMoney(s.amount, s.currency)}
                    </div>
                    <span
                      className={`text-[10px] font-semibold ${
                        s.status === "ACTIVE"
                          ? "text-emerald-400"
                          : "text-slate-500"
                      }`}
                    >
                      {s.status}
                    </span>
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
                  <span
                    className={`flex items-center gap-1 ${
                      renewingSoon
                        ? "text-amber-300 font-medium"
                        : "text-slate-400"
                    }`}
                  >
                    <CalendarClock className="w-3.5 h-3.5" />
                    Renews {new Date(s.nextRenewalDate).toLocaleDateString()}
                  </span>

                  <button
                    onClick={() =>
                      handleToggleSub(
                        s.id,
                        s.status === "ACTIVE" ? "PAUSED" : "ACTIVE"
                      )
                    }
                    className="text-slate-300 hover:text-white underline"
                  >
                    {s.status === "ACTIVE" ? "Pause" : "Resume"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <Card className="space-y-4">
        <SectionHeader
          title="CSV Bank & Card Statement Importer"
          subtitle="Auto-categorizes vendors, computes GST, and flags duplicate charges within 72 hours."
          icon={<Upload className="w-4 h-4 text-emerald-400" />}
          action={
            <Button
              type="button"
              variant="outline"
              onClick={() => setCsvText(SAMPLE_CSV)}
              className="text-emerald-300 py-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Load Sample Bank CSV
            </Button>
          }
        />

        <textarea
          rows={6}
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          placeholder="date,vendor,description,amount,currency,fundingSource"
          className="w-full p-3 rounded-xl bg-slate-900 border border-slate-700 font-mono text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          {importStatus ? (
            <div className="text-xs text-emerald-300">{importStatus}</div>
          ) : (
            <div className="text-xs text-slate-500">
              Columns:{" "}
              <code>
                date, vendor, description, amount, currency, fundingSource
              </code>
            </div>
          )}

          <Button
            type="button"
            disabled={importing || !csvText.trim()}
            onClick={handleCsvImport}
          >
            {importing
              ? "Importing & Scanning..."
              : "Import & Auto-Categorize"}
          </Button>
        </div>
      </Card>
    </div>
  );
}
