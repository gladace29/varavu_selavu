import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { withAuth, jsonError } from "@/lib/apiHandler";
import { prisma } from "@/lib/prisma";

export async function GET() {
  return withAuth(async (user) => {
    const users = await prisma.user.findMany({
      where: { companyId: user.companyId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        title: true,
        department: true,
        monthlySpendLimit: true,
        isActive: true,
        createdAt: true,
      },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json({ users });
  });
}

export async function POST(req: Request) {
  return withAuth(
    async (user) => {
      const {
        name,
        email,
        role = "DIRECTOR",
        title = "Director",
        department = "General",
        monthlySpendLimit,
        password = "password123",
      } = await req.json();

      if (!name || !email) {
        return jsonError("Name and email are required");
      }

      const cleanEmail = String(email).toLowerCase().trim();
      const existing = await prisma.user.findUnique({
        where: { email: cleanEmail },
      });
      if (existing) {
        return jsonError("A user with this email already exists", 409);
      }

      const passwordHash = await bcrypt.hash(String(password), 10);

      const newMember = await prisma.user.create({
        data: {
          companyId: user.companyId,
          name: String(name).trim(),
          email: cleanEmail,
          passwordHash,
          role: ["FOUNDER", "DIRECTOR", "FINANCE", "EMPLOYEE"].includes(role)
            ? role
            : "DIRECTOR",
          title: String(title).trim(),
          department: String(department).trim(),
          monthlySpendLimit: monthlySpendLimit
            ? Number(monthlySpendLimit)
            : null,
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          title: true,
          department: true,
          monthlySpendLimit: true,
          isActive: true,
        },
      });

      await prisma.auditLog.create({
        data: {
          companyId: user.companyId,
          actorUserId: user.id,
          action: "USER_ADDED",
          details: `Added ${newMember.name} as ${newMember.role} (${newMember.title})`,
        },
      });

      return NextResponse.json({ user: newMember }, { status: 201 });
    },
    { allowedRoles: ["FOUNDER", "FINANCE"] }
  );
}
