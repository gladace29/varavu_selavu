import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { setSessionCookie } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const {
      companyName,
      baseCurrency = "INR",
      cashBalance = 5000000,
      monthlyRevenue = 0,
      name,
      email,
      password,
    } = await req.json();

    if (!companyName || !name || !email || !password) {
      return NextResponse.json(
        { error: "Company name, your name, email, and password are required" },
        { status: 400 }
      );
    }

    const cleanEmail = String(email).toLowerCase().trim();
    const existing = await prisma.user.findUnique({ where: { email: cleanEmail } });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists" },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(String(password), 10);

    const company = await prisma.company.create({
      data: {
        name: String(companyName).trim(),
        baseCurrency: baseCurrency === "USD" ? "USD" : "INR",
        cashBalance: Number(cashBalance) || 0,
        monthlyRevenue: Number(monthlyRevenue) || 0,
      },
    });

    const founder = await prisma.user.create({
      data: {
        companyId: company.id,
        name: String(name).trim(),
        email: cleanEmail,
        passwordHash,
        role: "FOUNDER",
        title: "Founder & CEO",
        department: "Executive",
      },
    });

    // Create default department budgets
    const multiplier = company.baseCurrency === "USD" ? 1 : 80;
    await prisma.departmentBudget.createMany({
      data: [
        { companyId: company.id, name: "Engineering & Cloud", monthlyLimit: 8000 * multiplier },
        { companyId: company.id, name: "Marketing & Growth", monthlyLimit: 5000 * multiplier },
        { companyId: company.id, name: "Operations & Admin", monthlyLimit: 4000 * multiplier },
        { companyId: company.id, name: "Sales & Travel", monthlyLimit: 2500 * multiplier },
      ],
    });

    await prisma.auditLog.create({
      data: {
        companyId: company.id,
        actorUserId: founder.id,
        action: "COMPANY_CREATED",
        details: `Created company workspace ${company.name}`,
      },
    });

    await setSessionCookie(founder.id, company.id);
    return NextResponse.json({ user: founder, company }, { status: 201 });
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "Registration failed" }, { status: 500 });
  }
}
