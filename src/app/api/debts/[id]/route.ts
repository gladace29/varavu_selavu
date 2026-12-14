import { NextResponse } from "next/server";
import { withAuth, jsonError } from "@/lib/apiHandler";
import { prisma } from "@/lib/prisma";
import { convertToBase } from "@/lib/finance";

function advanceDueDate(current: Date, frequency: string): Date {
  const next = new Date(current);
  if (frequency === "WEEKLY") {
    next.setDate(next.getDate() + 7);
  } else if (frequency === "QUARTERLY") {
    next.setMonth(next.getMonth() + 3);
  } else {
    next.setMonth(next.getMonth() + 1);
  }
  return next;
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withAuth(
    async (user) => {
      const { id } = await params;
      const body = await req.json();

      const existing = await prisma.debt.findFirst({
        where: { id, companyId: user.companyId },
      });
      if (!existing) {
        return jsonError("Debt record not found", 404);
      }

      if (body.action === "REPAY") {
        const payAmount = Number(body.amount);
        if (!Number.isFinite(payAmount) || payAmount <= 0) {
          return jsonError("Repayment amount must be positive");
        }

        const principalPaid =
          body.principalPaid !== undefined && body.principalPaid !== ""
            ? Math.max(0, Number(body.principalPaid))
            : payAmount;
        const interestPaid =
          body.interestPaid !== undefined && body.interestPaid !== ""
            ? Math.max(0, Number(body.interestPaid))
            : Math.max(0, payAmount - principalPaid);

        const paymentDate = body.paymentDate ? new Date(body.paymentDate) : new Date();
        if (Number.isNaN(paymentDate.getTime())) {
          return jsonError("Invalid payment date");
        }

        const amountInBase = convertToBase(
          payAmount,
          existing.currency,
          user.company.baseCurrency,
          user.company.exchangeRateUsdToInr
        );

        const newRemaining = Math.max(0, existing.remainingBalance - principalPaid);
        const newStatus = newRemaining <= 0 ? "PAID_OFF" : existing.status;
        const nextDue =
          newStatus === "PAID_OFF"
            ? existing.nextDueDate
            : advanceDueDate(existing.nextDueDate, existing.repaymentFrequency);

        const result = await prisma.$transaction(async (tx) => {
          const repayment = await tx.debtRepayment.create({
            data: {
              debtId: existing.id,
              companyId: user.companyId,
              amount: payAmount,
              principalPaid,
              interestPaid,
              currency: existing.currency,
              amountInBase,
              paymentDate,
              notes: body.notes ? String(body.notes).trim() : null,
            },
          });

          const debt = await tx.debt.update({
            where: { id: existing.id },
            data: {
              remainingBalance: newRemaining,
              status: newStatus,
              nextDueDate: nextDue,
            },
            include: {
              repayments: { orderBy: { paymentDate: "desc" } },
            },
          });

          await tx.company.update({
            where: { id: user.companyId },
            data: { cashBalance: { decrement: amountInBase } },
          });

          await tx.auditLog.create({
            data: {
              companyId: user.companyId,
              actorUserId: user.id,
              action: "DEBT_REPAYMENT",
              details: `${user.name} paid ${existing.currency} ${payAmount.toLocaleString()} toward ${existing.platformName} (Remaining: ${existing.currency} ${newRemaining.toLocaleString()})`,
            },
          });

          return { debt, repayment };
        });

        return NextResponse.json(result);
      }

      if (body.action === "STATUS") {
        const status = body.status;
        if (!["ACTIVE", "PAUSED", "PAID_OFF"].includes(status)) {
          return jsonError("Invalid debt status");
        }

        const updated = await prisma.debt.update({
          where: { id: existing.id },
          data: { status },
          include: { repayments: { orderBy: { paymentDate: "desc" } } },
        });

        await prisma.auditLog.create({
          data: {
            companyId: user.companyId,
            actorUserId: user.id,
            action: "DEBT_UPDATED",
            details: `${user.name} marked ${existing.platformName} debt as ${status}`,
          },
        });

        return NextResponse.json({ debt: updated });
      }

      return jsonError("Unsupported action");
    },
    { allowedRoles: ["FOUNDER", "FINANCE"] }
  );
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withAuth(
    async (user) => {
      const { id } = await params;
      const existing = await prisma.debt.findFirst({
        where: { id, companyId: user.companyId },
      });
      if (!existing) {
        return jsonError("Debt record not found", 404);
      }

      await prisma.debt.delete({ where: { id } });

      await prisma.auditLog.create({
        data: {
          companyId: user.companyId,
          actorUserId: user.id,
          action: "DEBT_DELETED",
          details: `${user.name} removed debt record for ${existing.platformName}`,
        },
      });

      return NextResponse.json({ deleted: true });
    },
    { allowedRoles: ["FOUNDER", "FINANCE"] }
  );
}
