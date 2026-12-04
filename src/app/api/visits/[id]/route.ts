import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { triggerVisitCompletionWorkflow } from "@/lib/workflows";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const visit = await prisma.visit.findUnique({
    where: { id },
    include: {
      branch: true,
      customer: true,
      staff: { select: { id: true, name: true, title: true } },
      service: true,
      posBill: { include: { items: { include: { staff: { select: { name: true } } } }, payments: true } },
      feedback: true,
      complaints: { include: { assignedTo: { select: { name: true } } } },
      whatsappMessages: { orderBy: { sentAt: "desc" } },
      followUps: { include: { assignedTo: { select: { name: true } } } },
    },
  });

  if (!visit) {
    return NextResponse.json({ error: "Visit not found" }, { status: 404 });
  }
  if (
    user.role !== "IGHNA_ADMIN" &&
    user.businessId &&
    visit.businessId !== user.businessId
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json({ visit });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await req.json();

  const existingVisit = await prisma.visit.findUnique({ where: { id } });
  if (!existingVisit) {
    return NextResponse.json({ error: "Visit not found" }, { status: 404 });
  }
  if (
    user.role !== "IGHNA_ADMIN" &&
    user.businessId &&
    existingVisit.businessId !== user.businessId
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const updated = await prisma.visit.update({
    where: { id },
    data: {
      ...(body.status !== undefined ? { status: body.status } : {}),
      ...(body.notes !== undefined ? { notes: body.notes } : {}),
      ...(body.paymentStatus !== undefined
        ? { paymentStatus: body.paymentStatus }
        : {}),
    },
  });

  let workflowResult = null;
  if (body.status === "COMPLETED") {
    workflowResult = await triggerVisitCompletionWorkflow(updated.id);
  }

  return NextResponse.json({ visit: updated, workflowResult });
}

