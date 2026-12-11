import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Varavu Selavu — Startup Spend, Burn & Runway Command Center",
  description:
    "Multi-user startup expense tracker with Director Company-Money vs Reimbursable tracking, Burn & Runway simulator, SaaS intelligence, and GST compliance.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <body
        className="min-h-full flex flex-col bg-[#f8fafc] text-slate-900 font-sans"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
