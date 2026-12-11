export interface Company {
  id: string;
  name: string;
  baseCurrency: "INR" | "USD";
  exchangeRateUsdToInr: number;
  cashBalance: number;
  monthlyRevenue: number;
  gstNumber: string | null;
}

export interface CompanyUser {
  id: string;
  name: string;
  email: string;
  role: "FOUNDER" | "DIRECTOR" | "FINANCE" | "EMPLOYEE";
  title: string;
  department: string;
  monthlySpendLimit: number | null;
  isActive?: boolean;
  companyMoneySpent?: number;
  reimbursableOwed?: number;
  total30d?: number;
}

export interface DepartmentBudget {
  id: string;
  name: string;
  monthlyLimit: number;
  alertThreshold: number;
  spent: number;
  utilization: number;
  isOverThreshold: boolean;
  isOverBudget: boolean;
}

export interface SaasSubscription {
  id: string;
  vendorName: string;
  category: string;
  departmentId: string | null;
  department?: { id: string; name: string } | null;
  amount: number;
  currency: "INR" | "USD";
  billingCycle: "MONTHLY" | "YEARLY";
  nextRenewalDate: string;
  seatsCount: number;
  status: "ACTIVE" | "PAUSED" | "CANCELLED";
  notes: string | null;
}

export interface ExpenseItem {
  id: string;
  spentByUserId: string;
  spentBy: { id: string; name: string; role: string; title: string };
  approvedBy?: { id: string; name: string } | null;
  departmentId: string | null;
  department?: { id: string; name: string } | null;
  vendor: string;
  description: string;
  amount: number;
  currency: "INR" | "USD";
  amountInBase: number;
  fundingSource: "COMPANY_MONEY" | "REIMBURSABLE";
  paymentMethod: string;
  category: string;
  status: "PENDING" | "APPROVED" | "REIMBURSED" | "REJECTED";
  isTaxDeductible: boolean;
  gstRate: number;
  gstAmount: number;
  receiptRef: string | null;
  isRecurring: boolean;
  isDuplicateFlag: boolean;
  isAnomalyFlag: boolean;
  anomalyReason: string | null;
  expenseDate: string;
}

export interface AuditLogItem {
  id: string;
  action: string;
  details: string;
  createdAt: string;
  actor?: { id: string; name: string; role: string } | null;
}

export interface DashboardData {
  currentUser: CompanyUser;
  company: Company;
  metrics: {
    grossBurnMonthly: number;
    netBurnMonthly: number;
    runwayMonths: number;
    companyMoneyTotal30d: number;
    reimbursablePendingTotal: number;
    pendingApprovalsCount: number;
    gstInputCredit30d: number;
    missingReceiptsCount: number;
    flaggedAnomaliesCount: number;
    activeSaasMonthly: number;
  };
  monthlyTrend: Array<{
    label: string;
    burn: number;
    companyMoney: number;
    reimbursable: number;
  }>;
  categoryBreakdown: Array<{ category: string; amount: number }>;
  directorSpendSummary: CompanyUser[];
  budgets: DepartmentBudget[];
  subscriptions: SaasSubscription[];
  expenses: ExpenseItem[];
  auditLogs: AuditLogItem[];
  users: CompanyUser[];
}
