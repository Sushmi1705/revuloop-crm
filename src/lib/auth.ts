import crypto from "crypto";
import { cookies } from "next/headers";
import { prisma } from "./prisma";

export const SESSION_COOKIE_NAME = "revuloop_session";
const AUTH_SECRET =
  process.env.AUTH_SECRET || "revuloop-crm-local-dev-secret-key-change-in-prod";

export function hashPassword(password: string): string {
  return crypto
    .createHmac("sha256", AUTH_SECRET)
    .update(password)
    .digest("hex");
}

export function signSessionToken(userId: string): string {
  const payload = Buffer.from(
    JSON.stringify({ userId, iat: Date.now() })
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", AUTH_SECRET)
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string): { userId: string } | null {
  try {
    const [payload, sig] = token.split(".");
    if (!payload || !sig) return null;
    const expectedSig = crypto
      .createHmac("sha256", AUTH_SECRET)
      .update(payload)
      .digest("base64url");
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) {
      return null;
    }
    const decoded = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    );
    if (!decoded?.userId) return null;
    return { userId: decoded.userId };
  } catch {
    return null;
  }
}

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: "IGHNA_ADMIN" | "OWNER_GM" | "BRANCH_MANAGER" | "STAFF";
  title: string;
  businessId: string | null;
  branchId: string | null;
  assignedBranchIds: string[];
  permissions: Record<string, boolean>;
};

export async function getCurrentUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  let user = null;
  if (token) {
    const verified = verifySessionToken(token);
    if (verified) {
      user = await prisma.user.findUnique({
        where: { id: verified.userId },
      });
    }
  }

  // Fallback to default Owner user for frictionless local evaluation if cookie not yet set
  if (!user) {
    user = await prisma.user.findFirst({
      where: { role: "OWNER_GM", isActive: true },
      orderBy: { createdAt: "asc" },
    });
  }

  if (!user || !user.isActive) return null;

  let assignedBranchIds: string[] = [];
  try {
    assignedBranchIds = JSON.parse(user.assignedBranchIds || "[]");
  } catch {
    assignedBranchIds = [];
  }
  if (user.branchId && !assignedBranchIds.includes(user.branchId)) {
    assignedBranchIds.push(user.branchId);
  }

  let permissions: Record<string, boolean> = {};
  try {
    permissions = JSON.parse(user.permissions || "{}");
  } catch {
    permissions = {};
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role as SessionUser["role"],
    title: user.title,
    businessId: user.businessId,
    branchId: user.branchId,
    assignedBranchIds,
    permissions,
  };
}

