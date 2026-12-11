import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LedgerFlow OS — Startup Spend, Burn & Runway Command Center",
  description:
    "Multi-user startup expense tracker with Director Company-Money vs Reimbursable tracking, Burn & Runway simulator, SaaS intelligence, and GST compliance.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased dark">
      <body className="min-h-full flex flex-col bg-[#090d16] text-slate-100 font-sans">
        {children}
      </body>
    </html>
  );
}
