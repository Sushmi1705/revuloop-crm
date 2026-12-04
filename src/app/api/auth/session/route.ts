import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getCurrentUser,
  hashPassword,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from "@/lib/auth";

export async function GET() {
  const currentUser = await getCurrentUser();
  const demoUsers = await prisma.user.findMany({
    where: { isActive: true },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      title: true,
      businessId: true,
      branchId: true,
      business: { select: { name: true } },
      branch: { select: { name: true } },
    },
    orderBy: [{ role: "asc" }, { name: "asc" }],
  });

  let currentBusiness = null;
  if (currentUser?.businessId) {
    currentBusiness = await prisma.business.findUnique({
      where: { id: currentUser.businessId },
      include: { branches: true },
    });
  } else if (currentUser?.role === "IGHNA_ADMIN") {
    currentBusiness = await prisma.business.findFirst({
      include: { branches: true },
    });
  }

  return NextResponse.json({
    user: currentUser,
    business: currentBusiness,
    demoUsers,
  });
}

export async function POST(request: Request) {
  const body = await request.json();
  const { email, password, switchUserId } = body;

  let user = null;
  if (switchUserId) {
    user = await prisma.user.findUnique({
      where: { id: switchUserId },
    });
  } else if (email) {
    user = await prisma.user.findUnique({
      where: { email: String(email).trim().toLowerCase() },
    });
    if (user && password && user.passwordHash !== hashPassword(password)) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }
  }

  if (!user || !user.isActive) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const token = signSessionToken(user.id);
  const res = NextResponse.json({
    ok: true,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      title: user.title,
    },
  });

  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SESSION_COOKIE_NAME);
  return res;
}

