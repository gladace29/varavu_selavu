import { NextResponse } from "next/server";
import { getSessionUser, canApproveExpenses } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const body = await req.json();
    const { action } = body; // APPROVE | REJECT | REIMBURSE | DISMISS_FLAG

    const existing = await prisma.expense.findFirst({
      where: { id, companyId: user.companyId },
    });

    if (!existing) {
      return NextResponse.json({ error: "Expense not found" }, { status: 404 });
    }

    if (action === "DISMISS_FLAG") {
      const updated = await prisma.expense.update({
        where: { id },
        data: {
          isDuplicateFlag: false,
          isAnomalyFlag: false,
          anomalyReason: null,
        },
      });
      return NextResponse.json({ expense: updated });
    }

    if (!canApproveExpenses(user.role)) {
      return NextResponse.json(
        { error: "Only Founders, Directors, or Finance can approve or settle expenses" },
        { status: 403 }
      );
    }

    if (action === "APPROVE" && existing.status === "PENDING") {
      const updated = await prisma.expense.update({
        where: { id },
        data: { status: "APPROVED", approvedByUserId: user.id },
      });

      // Deduct from company cash if paid from Company Money
      if (existing.fundingSource === "COMPANY_MONEY") {
        await prisma.company.update({
          where: { id: user.companyId },
          data: { cashBalance: { decrement: existing.amountInBase } },
        });
      }

      await prisma.auditLog.create({
        data: {
          companyId: user.companyId,
          actorUserId: user.id,
          action: "EXPENSE_APPROVED",
          details: `${user.name} approved ${existing.vendor} (${existing.currency} ${existing.amount})`,
        },
      });

      return NextResponse.json({ expense: updated });
    }

    if (action === "REIMBURSE" && existing.fundingSource === "REIMBURSABLE" && existing.status !== "REIMBURSED") {
      const updated = await prisma.expense.update({
        where: { id },
        data: { status: "REIMBURSED", approvedByUserId: user.id },
      });

      // Settling a director/employee reimbursement deducts from Company Cash
      await prisma.company.update({
        where: { id: user.companyId },
        data: { cashBalance: { decrement: existing.amountInBase } },
      });

      await prisma.auditLog.create({
        data: {
          companyId: user.companyId,
          actorUserId: user.id,
          action: "REIMBURSEMENT_SETTLED",
          details: `${user.name} settled reimbursement for ${existing.vendor} (${existing.currency} ${existing.amount})`,
        },
      });

      return NextResponse.json({ expense: updated });
    }

    if (action === "REJECT") {
      // If it was previously approved & Company Money, refund cashBalance
      if (existing.status === "APPROVED" && existing.fundingSource === "COMPANY_MONEY") {
        await prisma.company.update({
          where: { id: user.companyId },
          data: { cashBalance: { increment: existing.amountInBase } },
        });
      }
      const updated = await prisma.expense.update({
        where: { id },
        data: { status: "REJECTED", approvedByUserId: user.id },
      });

      await prisma.auditLog.create({
        data: {
          companyId: user.companyId,
          actorUserId: user.id,
          action: "EXPENSE_REJECTED",
          details: `${user.name} rejected ${existing.vendor} (${existing.currency} ${existing.amount})`,
        },
      });

      return NextResponse.json({ expense: updated });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (err) {
    console.error("Update expense error:", err);
    return NextResponse.json({ error: "Failed to update expense" }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const existing = await prisma.expense.findFirst({
      where: { id, companyId: user.companyId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    if (
      (existing.status === "APPROVED" && existing.fundingSource === "COMPANY_MONEY") ||
      existing.status === "REIMBURSED"
    ) {
      await prisma.company.update({
        where: { id: user.companyId },
        data: { cashBalance: { increment: existing.amountInBase } },
      });
    }

    await prisma.expense.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Delete expense error:", err);
    return NextResponse.json({ error: "Failed to delete" }, { status: 500 });
  }
}
