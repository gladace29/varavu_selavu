import { NextResponse } from "next/server";
import { withAuth, jsonError } from "@/lib/apiHandler";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  return withAuth(
    async (user) => {
      const { name, monthlyLimit, alertThreshold = 0.8 } = await req.json();
      if (!name || !monthlyLimit) {
        return jsonError("Department name and monthly limit are required");
      }

      const budget = await prisma.departmentBudget.create({
        data: {
          companyId: user.companyId,
          name: String(name).trim(),
          monthlyLimit: Number(monthlyLimit),
          alertThreshold: Number(alertThreshold),
        },
      });

      return NextResponse.json({ budget }, { status: 201 });
    },
    { allowedRoles: ["FOUNDER", "FINANCE"] }
  );
}
