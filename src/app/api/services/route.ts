import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getScopeWhere, hasPermission } from "@/lib/rbac";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const scope = getScopeWhere(user);
  const where = scope.businessId ? { businessId: scope.businessId } : {};

  const services = await prisma.service.findMany({
    where,
    include: {
      _count: { select: { visits: true, feedbacks: true, complaints: true } },
    },
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });

  return NextResponse.json({ services });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPermission(user, "manage_services")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const businessId =
    user.businessId || (await prisma.business.findFirst())?.id;
  if (!businessId) {
    return NextResponse.json({ error: "Business required" }, { status: 400 });
  }

  const service = await prisma.service.create({
    data: {
      businessId,
      name: String(body.name).trim(),
      category: String(body.category || "General").trim(),
      price: Number(body.price || 0),
      durationMinutes: Number(body.durationMinutes || 45),
      serviceDueDays: Number(body.serviceDueDays || 30),
      isActive: true,
    },
  });

  return NextResponse.json({ service }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPermission(user, "manage_services")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const body = await req.json();
  const updated = await prisma.service.update({
    where: { id: body.id },
    data: {
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.category !== undefined ? { category: body.category } : {}),
      ...(body.price !== undefined ? { price: Number(body.price) } : {}),
      ...(body.durationMinutes !== undefined
        ? { durationMinutes: Number(body.durationMinutes) }
        : {}),
      ...(body.serviceDueDays !== undefined
        ? { serviceDueDays: Number(body.serviceDueDays) }
        : {}),
      ...(body.isActive !== undefined ? { isActive: Boolean(body.isActive) } : {}),
    },
  });
  return NextResponse.json({ service: updated });
}

