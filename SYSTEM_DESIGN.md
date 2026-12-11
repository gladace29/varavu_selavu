# LedgerFlow OS — System Design & Component Architecture

## 1. High-Level Architecture
LedgerFlow OS is a full-stack Next.js (App Router) + Prisma (SQLite) spend management system built around **multi-user company workspaces**, **funding-source separation** (`COMPANY_MONEY` vs `REIMBURSABLE`), and **real-time burn & runway modeling**.

```
[Client UI (React)]
   ├── Reusable UI Primitives (Card, Button, Input, Select, KpiCard, ProgressBar, Badges)
   ├── Feature Modules (OverviewTab, ExpensesTab, TeamBudgetsTab, SaasImportTab, LogExpenseModal)
   └── Shared Client Fetcher (src/lib/apiClient.ts)
          │
          ▼ HTTP / JSON + Signed HttpOnly Cookie
[API Layer (Next.js Route Handlers)]
   ├── Auth & RBAC Wrapper (src/lib/apiHandler.ts -> withAuth)
   ├── Domain Logic & Finance Math (src/lib/finance.ts)
   └── Prisma ORM (src/lib/prisma.ts)
          │
          ▼
[SQLite Database (prisma/dev.db)]
   └── Company ─┬─ User (FOUNDER | DIRECTOR | FINANCE | EMPLOYEE)
                ├─ DepartmentBudget
                ├─ SaasSubscription
                ├─ Expense (COMPANY_MONEY | REIMBURSABLE)
                ├─ CashTransaction (REVENUE | FUNDING | ADJUSTMENT)
                └─ AuditLog
```

---

## 2. Core Domain & Financial Rules

### Funding Source Separation
Every `Expense` must declare a `fundingSource`:
- **`COMPANY_MONEY`**: Paid via Company Card, Company Bank, or Petty Cash.
  - When `APPROVED`, immediately decrements `Company.cashBalance`.
- **`REIMBURSABLE`**: Paid out-of-pocket by a Director or Member (Personal Card / UPI).
  - Tracked as **Owed to Director/Member** until settled (`REIMBURSE` action), at which point `Company.cashBalance` is decremented.

### Burn Rate & Runway Engine
- **Gross Burn (30d)**: Sum of `amountInBase` for all non-rejected expenses in the trailing 30 days.
- **Net Burn**: `Gross Burn (30d) - Company.monthlyRevenue`.
- **Runway (Months)**: `Company.cashBalance / Net Burn` (or `Cash-Flow Positive` when `Net Burn <= 0`).

### Role-Based Access Control (RBAC)
| Role | Log Expense | Approve / Settle | Manage Team & Company Cash |
| :--- | :---: | :---: | :---: |
| `FOUNDER` | Yes | Yes | Yes |
| `FINANCE` | Yes | Yes | Yes |
| `DIRECTOR` | Yes | Yes | No |
| `EMPLOYEE` | Yes | No | No |

---

## 3. DRY & Component Reuse Standards
1. **UI Primitives (`src/components/ui/`)**: All cards, form controls, buttons, KPI tiles, progress bars, and status/funding/role badges are centralized and reused across every tab and modal.
2. **Client API (`src/lib/apiClient.ts`)**: Single `apiRequest<T>()` wrapper handles JSON serialization, headers, and error extraction.
3. **Server Route Guard (`src/lib/apiHandler.ts`)**: `withAuth()` centralizes session validation, role enforcement, and structured JSON error handling across all API routes.
