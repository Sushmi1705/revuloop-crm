import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { processPrivateFeedbackSubmission } from "@/lib/workflows";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const feedback = await prisma.privateFeedback.findUnique({
    where: { token },
    include: {
      business: { select: { name: true } },
      branch: { select: { name: true, address: true } },
      customer: { select: { name: true, preferredLanguage: true } },
      staff: { select: { name: true, title: true } },
      service: { select: { name: true } },
      visit: { select: { visitCode: true, visitDate: true } },
    },
  });

  if (!feedback) {
    return NextResponse.json({ error: "Feedback link not found" }, { status: 404 });
  }

  return NextResponse.json({ feedback });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const body = await req.json();

  const staffRating = Number(body.staffRating);
  const serviceRating = Number(body.serviceRating);
  if (
    !Number.isInteger(staffRating) ||
    staffRating < 1 ||
    staffRating > 5 ||
    !Number.isInteger(serviceRating) ||
    serviceRating < 1 ||
    serviceRating > 5
  ) {
    return NextResponse.json(
      { error: "Staff and service ratings must be between 1 and 5" },
      { status: 400 }
    );
  }

  try {
    const result = await processPrivateFeedbackSubmission({
      token,
      staffRating,
      serviceRating,
      comment: String(body.comment || ""),
    });
    return NextResponse.json(result);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed to submit feedback" },
      { status: 400 }
    );
  }
}

