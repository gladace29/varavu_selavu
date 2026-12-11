import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, setSessionCookie } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const { userId } = await req.json();
    if (!userId) {
      return NextResponse.json({ error: "userId is required" }, { status: 400 });
    }

    const currentUser = await getSessionUser();
    const targetUser = await prisma.user.findUnique({
      where: { id: String(userId) },
      include: { company: true },
    });

    if (!targetUser || !targetUser.isActive) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Allow switching if already in the same company OR if entering the seeded demo company
    const isDemoCompany = targetUser.company.name === "NovaStack Labs Pvt Ltd";
    const isSameCompany = currentUser && currentUser.companyId === targetUser.companyId;

    if (!isSameCompany && !isDemoCompany) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await setSessionCookie(targetUser.id, targetUser.companyId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Switch user error:", err);
    return NextResponse.json({ error: "Failed to switch user" }, { status: 500 });
  }
}
