import { NextResponse } from "next/server";
import { withAuth, jsonError } from "@/lib/apiHandler";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  return withAuth(async (user) => {
    const {
      vendorName,
      category = "SaaS & Software",
      departmentId = null,
      amount,
      currency = "USD",
      billingCycle = "MONTHLY",
      nextRenewalDate,
      seatsCount = 1,
      notes = "",
    } = await req.json();

    if (!vendorName || !amount) {
      return jsonError("Vendor name and amount are required");
    }

    const sub = await prisma.saasSubscription.create({
      data: {
        companyId: user.companyId,
        vendorName: String(vendorName).trim(),
        category,
        departmentId: departmentId || null,
        amount: Number(amount),
        currency,
        billingCycle,
        nextRenewalDate: nextRenewalDate
          ? new Date(nextRenewalDate)
          : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        seatsCount: Number(seatsCount) || 1,
        notes: notes ? String(notes).trim() : null,
      },
    });

    return NextResponse.json({ subscription: sub }, { status: 201 });
  });
}

export async function PATCH(req: Request) {
  return withAuth(async (user) => {
    const { id, status } = await req.json();
    const existing = await prisma.saasSubscription.findFirst({
      where: { id, companyId: user.companyId },
    });
    if (!existing) {
      return jsonError("Subscription not found", 404);
    }

    const updated = await prisma.saasSubscription.update({
      where: { id },
      data: { status },
    });

    return NextResponse.json({ subscription: updated });
  });
}
