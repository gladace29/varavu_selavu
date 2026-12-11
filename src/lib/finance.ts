export function convertToBase(
  amount: number,
  currency: string,
  baseCurrency: string,
  usdToInrRate: number
): number {
  if (currency === baseCurrency) return Math.round(amount * 100) / 100;
  if (baseCurrency === "INR" && currency === "USD") {
    return Math.round(amount * usdToInrRate * 100) / 100;
  }
  if (baseCurrency === "USD" && currency === "INR") {
    return Math.round((amount / usdToInrRate) * 100) / 100;
  }
  return amount;
}

export function formatMoney(amount: number, currency = "INR"): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (currency === "USD") {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(safe);
  }
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(safe);
}

export const EXPENSE_CATEGORIES = [
  "Cloud & Infrastructure",
  "SaaS & Software",
  "Payroll & Contractors",
  "Marketing & Ads",
  "Travel & Meals",
  "Office & Ops",
  "Legal & Tax",
  "Other",
] as const;

export const PAYMENT_METHODS = [
  "Company Card (HDFC Corp)",
  "Company Bank (ICICI Current)",
  "Petty Cash",
  "Personal Card / UPI",
] as const;

export function inferCategoryFromText(text: string): string {
  const lower = text.toLowerCase();
  if (/(aws|gcp|azure|cloud|vercel|digitalocean|heroku|server)/.test(lower)) {
    return "Cloud & Infrastructure";
  }
  if (/(openai|figma|linear|notion|slack|github|saas|zoom|jira|datadog|hubspot)/.test(lower)) {
    return "SaaS & Software";
  }
  if (/(payroll|salary|razorpayx|deel|gusto|contractor|freelance)/.test(lower)) {
    return "Payroll & Contractors";
  }
  if (/(google ads|meta ads|linkedin|facebook|marketing|seo|sponsor|adwords)/.test(lower)) {
    return "Marketing & Ads";
  }
  if (/(indigo|air|flight|uber|ola|hotel|taj|marriott|dinner|lunch|travel|cab)/.test(lower)) {
    return "Travel & Meals";
  }
  if (/(wework|rent|office|electricity|internet|broadband|furniture|supplies)/.test(lower)) {
    return "Office & Ops";
  }
  if (/(legal|khaitan|ca |chartered|audit|gst|tax|mca|roc|trademark)/.test(lower)) {
    return "Legal & Tax";
  }
  return "Other";
}

export function canApproveExpenses(role: string): boolean {
  return role === "FOUNDER" || role === "DIRECTOR" || role === "FINANCE";
}

export function canManageCompany(role: string): boolean {
  return role === "FOUNDER" || role === "FINANCE";
}
