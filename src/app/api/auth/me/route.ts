import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    // Also return demo accounts if seeded so login screen can offer 1-click demo entry
    const demoCompany = await prisma.company.findFirst({
      where: { name: "NovaStack Labs Pvt Ltd" },
      include: {
        users: {
          select: { id: true, name: true, email: true, role: true, title: true },
          orderBy: { createdAt: "asc" },
        },
      },
    });
    return NextResponse.json({
      user: null,
      demoUsers: demoCompany?.users ?? [],
    });
  }

  return NextResponse.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      title: user.title,
      department: user.department,
      monthlySpendLimit: user.monthlySpendLimit,
      companyId: user.companyId,
    },
    company: user.company,
  });
}
