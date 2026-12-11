import { NextResponse } from "next/server";
import { getSessionUser } from "./auth";

export type SessionUserWithCompany = NonNullable<
  Awaited<ReturnType<typeof getSessionUser>>
>;

interface AuthOptions {
  allowedRoles?: string[];
}

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function withAuth(
  handler: (user: SessionUserWithCompany) => Promise<NextResponse>,
  options?: AuthOptions
): Promise<NextResponse> {
  try {
    const user = await getSessionUser();
    if (!user) {
      return jsonError("Unauthorized", 401);
    }
    if (options?.allowedRoles && !options.allowedRoles.includes(user.role)) {
      return jsonError("Forbidden: insufficient role permissions", 403);
    }
    return await handler(user);
  } catch (err) {
    console.error("API route error:", err);
    return jsonError("Internal server error", 500);
  }
}
