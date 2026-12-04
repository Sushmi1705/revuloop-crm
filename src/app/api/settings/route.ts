import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, hashPassword } from "@/lib/auth";
import { DEFAULT_ROLE_PERMISSIONS, hasPermission } from "@/lib/rbac";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const businessId =
    user.businessId || (await prisma.business.findFirst())?.id;

  const [business, allBusinesses, branches, users, invoices, notifications] =
    await Promise.all([
      businessId
        ? prisma.business.findUnique({ where: { id: businessId } })
        : null,
      user.role === "IGHNA_ADMIN"
        ? prisma.business.findMany({
            include: { branches: true, invoices: true },
          })
        : Promise.resolve([]),
      prisma.branch.findMany({
        where: businessId ? { businessId } : {},
      }),
      prisma.user.findMany({
        where: businessId ? { businessId } : {},
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          title: true,
          branchId: true,
          assignedBranchIds: true,
          permissions: true,
          isActive: true,
          branch: { select: { name: true } },
        },
        orderBy: { role: "asc" },
      }),
      prisma.platformInvoice.findMany({
        where: businessId ? { businessId } : {},
        orderBy: { dueDate: "desc" },
      }),
      prisma.notification.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        take: 15,
      }),
    ]);

  return NextResponse.json({
    business,
    allBusinesses,
    branches,
    users,
    invoices,
    notifications,
    defaultRolePermissions: DEFAULT_ROLE_PERMISSIONS,
    integrationStatus: {
      mode: process.env.INTEGRATION_MODE || "SIMULATOR",
      whatsappConfigured: Boolean(process.env.WHATSAPP_ACCESS_TOKEN),
      googleConfigured: Boolean(process.env.GOOGLE_PLACES_API_KEY),
      metaConfigured: Boolean(process.env.META_GRAPH_ACCESS_TOKEN),
      openaiConfigured: Boolean(process.env.OPENAI_API_KEY),
      stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY),
    },
  });
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const action = body.action || "UPDATE_BUSINESS";

  if (action === "MARK_NOTIFICATIONS_READ") {
    await prisma.notification.updateMany({
      where: { userId: user.id, isRead: false },
      data: { isRead: true },
    });
    return NextResponse.json({ ok: true });
  }

  if (!hasPermission(user, "manage_settings")) {
    return NextResponse.json(
      { error: "You do not have permission to modify workspace settings" },
      { status: 403 }
    );
  }

  if (action === "UPDATE_BUSINESS") {
    const updated = await prisma.business.update({
      where: { id: body.businessId },
      data: {
        ...(body.name !== undefined ? { name: body.name } : {}),
        ...(body.industry !== undefined ? { industry: body.industry } : {}),
        ...(body.slaHoursLow !== undefined
          ? { slaHoursLow: Number(body.slaHoursLow) }
          : {}),
        ...(body.slaHoursMedium !== undefined
          ? { slaHoursMedium: Number(body.slaHoursMedium) }
          : {}),
        ...(body.slaHoursHigh !== undefined
          ? { slaHoursHigh: Number(body.slaHoursHigh) }
          : {}),
        ...(body.slaHoursCritical !== undefined
          ? { slaHoursCritical: Number(body.slaHoursCritical) }
          : {}),
        ...(body.whatsappFrequencyLimitDays !== undefined
          ? {
              whatsappFrequencyLimitDays: Number(
                body.whatsappFrequencyLimitDays
              ),
            }
          : {}),
        ...(body.socialPublishingPilot !== undefined
          ? { socialPublishingPilot: Boolean(body.socialPublishingPilot) }
          : {}),
        ...(body.customFieldsSchema !== undefined
          ? { customFieldsSchema: JSON.stringify(body.customFieldsSchema) }
          : {}),
      },
    });
    return NextResponse.json({ business: updated });
  }

  if (action === "CREATE_BRANCH") {
    const branch = await prisma.branch.create({
      data: {
        businessId: body.businessId,
        name: String(body.name).trim(),
        code: String(body.code).trim().toUpperCase(),
        address: String(body.address || "").trim(),
        phone: String(body.phone || "").trim(),
      },
    });
    return NextResponse.json({ branch }, { status: 201 });
  }

  if (action === "UPDATE_USER_PERMISSIONS") {
    const updated = await prisma.user.update({
      where: { id: body.userId },
      data: {
        permissions: JSON.stringify(body.permissions || {}),
        ...(body.role !== undefined ? { role: body.role } : {}),
        ...(body.isActive !== undefined ? { isActive: Boolean(body.isActive) } : {}),
      },
    });
    return NextResponse.json({ user: updated });
  }

  if (action === "CREATE_USER") {
    const email = String(body.email || "").trim().toLowerCase();
    if (!email || !body.name) {
      return NextResponse.json({ error: "Name and email required" }, { status: 400 });
    }
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: "Email already exists" }, { status: 409 });
    }
    const newUser = await prisma.user.create({
      data: {
        businessId: body.businessId || user.businessId,
        branchId: body.branchId || null,
        assignedBranchIds: JSON.stringify(body.branchId ? [body.branchId] : []),
        name: String(body.name).trim(),
        email,
        passwordHash: hashPassword(body.password || "demo123"),
        role: body.role || "STAFF",
        title: String(body.title || "Team Member").trim(),
        isActive: true,
      },
    });
    return NextResponse.json({ user: newUser }, { status: 201 });
  }

  if (action === "MARK_INVOICE_PAID") {
    if (user.role !== "IGHNA_ADMIN") {
      return NextResponse.json({ error: "Platform Admin only" }, { status: 403 });
    }
    const updated = await prisma.platformInvoice.update({
      where: { id: body.invoiceId },
      data: { status: "PAID", paidAt: new Date() },
    });
    return NextResponse.json({ invoice: updated });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}

