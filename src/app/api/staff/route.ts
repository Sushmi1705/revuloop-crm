import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getScopeWhere } from "@/lib/rbac";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const branchId = req.nextUrl.searchParams.get("branchId") || "";
  const month = req.nextUrl.searchParams.get("month") || ""; // YYYY-MM
  const serviceId = req.nextUrl.searchParams.get("serviceId") || "";

  const scope = getScopeWhere(user, undefined, branchId || undefined);
  const businessFilter = scope.businessId ? { businessId: scope.businessId } : {};

  const staffWhere: Record<string, unknown> = {
    ...businessFilter,
    role: { in: ["STAFF", "BRANCH_MANAGER"] },
    isActive: true,
  };
  if (scope.branchId) staffWhere.branchId = scope.branchId;
  if (user.role === "STAFF") staffWhere.id = user.id;

  const [staffMembers, branches, services] = await Promise.all([
    prisma.user.findMany({
      where: staffWhere,
      include: { branch: { select: { id: true, name: true } } },
      orderBy: { name: "asc" },
    }),
    prisma.branch.findMany({
      where: {
        ...businessFilter,
        ...(scope.branchId ? { id: scope.branchId } : {}),
      },
    }),
    prisma.service.findMany({ where: businessFilter }),
  ]);

  let dateRange: { gte?: Date; lt?: Date } | undefined;
  if (month && /^\d{4}-\d{2}$/.test(month)) {
    const [y, m] = month.split("-").map(Number);
    dateRange = {
      gte: new Date(y, m - 1, 1),
      lt: new Date(y, m, 1),
    };
  }

  const performance = await Promise.all(
    staffMembers.map(async (member) => {
      const fbWhere: Record<string, unknown> = {
        staffId: member.id,
        submittedAt: dateRange ? dateRange : { not: null },
      };
      if (serviceId) fbWhere.serviceId = serviceId;
      if (branchId) fbWhere.branchId = branchId;

      const visitWhere: Record<string, unknown> = {
        staffId: member.id,
        ...(dateRange ? { visitDate: dateRange } : {}),
        ...(serviceId ? { serviceId } : {}),
        ...(branchId ? { branchId } : {}),
      };

      const cmpWhere: Record<string, unknown> = {
        staffId: member.id,
        ...(serviceId ? { serviceId } : {}),
        ...(branchId ? { branchId } : {}),
      };

      const [feedbacks, visits, complaints] = await Promise.all([
        prisma.privateFeedback.findMany({
          where: fbWhere,
          include: {
            customer: { select: { name: true } },
            service: { select: { name: true } },
            visit: { select: { id: true, visitCode: true, visitDate: true } },
          },
          orderBy: { submittedAt: "desc" },
        }),
        prisma.visit.findMany({
          where: visitWhere,
          include: {
            customer: { select: { id: true, name: true } },
            service: { select: { name: true } },
            branch: { select: { name: true } },
          },
          orderBy: { visitDate: "desc" },
          take: 20,
        }),
        prisma.complaintTicket.findMany({ where: cmpWhere }),
      ]);

      const rated = feedbacks.filter((f) => typeof f.staffRating === "number");
      const responseCount = rated.length;

      // Section 13 Rule: If there are no responses, show null ("No data") rather than misleading 0!
      const avgStaffRating =
        responseCount > 0
          ? Number(
              (
                rated.reduce((s, f) => s + (f.staffRating || 0), 0) /
                responseCount
              ).toFixed(2)
            )
          : null;

      const distribution: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
      for (const f of rated) {
        if (f.staffRating && distribution[f.staffRating] !== undefined) {
          distribution[f.staffRating]++;
        }
      }

      return {
        id: member.id,
        name: member.name,
        email: member.email,
        title: member.title,
        role: member.role,
        branch: member.branch,
        responseCount,
        avgStaffRating, // null means "No data"
        distribution,
        openComplaints: complaints.filter((c) => c.status !== "RESOLVED").length,
        resolvedComplaints: complaints.filter((c) => c.status === "RESOLVED")
          .length,
        totalVisits: visits.length,
        recentVisits: visits,
      };
    })
  );

  return NextResponse.json({ performance, branches, services });
}

