import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  processEquipmentMaintenanceAction,
  processExpiredMembershipsAction,
  processExpiringMembershipsAction,
} from "@/lib/actions/cron-actions";
import { retryFailedNotifications } from "@/lib/notification-delivery";

const SUPPORTED_JOBS = new Set([
  "expirations",
  "auto-checkout",
  "retry-notifications",
  "all",
]);

async function runAutoCheckoutSweep(maxHours = 4) {
  const cutoff = new Date(Date.now() - maxHours * 3_600_000);
  const stale = await prisma.attendance.findMany({
    where: {
      checkOut: null,
      checkIn: { lte: cutoff },
    },
    select: { id: true, checkIn: true },
    take: 250,
  });

  if (stale.length > 0) {
    await prisma.$transaction(
      stale.map((item) =>
        prisma.attendance.update({
          where: { id: item.id },
          data: {
            checkOut: new Date(item.checkIn.getTime() + maxHours * 3_600_000),
          },
        })
      )
    );
  }

  return { closedCount: stale.length };
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ job: string }> }
) {
  const secret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");
  if (!secret || secret.trim() === "" || authHeader !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { job } = await context.params;
  if (!SUPPORTED_JOBS.has(job)) {
    return NextResponse.json(
      { success: false, error: `Unknown cron job: ${job}` },
      { status: 400 }
    );
  }

  const lockCutoff = new Date(Date.now() - 10 * 60_000);
  const activeRun = await prisma.cronRunLog.findFirst({
    where: {
      jobName: job,
      status: "RUNNING",
      startedAt: { gte: lockCutoff },
    },
    select: { id: true, startedAt: true },
  });

  if (activeRun) {
    return NextResponse.json(
      {
        success: false,
        error: "Job already running",
        runId: activeRun.id,
      },
      { status: 409 }
    );
  }

  const runLog = await prisma.cronRunLog.create({
    data: {
      jobName: job,
      status: "RUNNING",
    },
  });

  try {
    const summary: Record<string, unknown> = {};

    if (job === "expirations" || job === "all") {
      const [expiring, expired, maintenance] = await Promise.all([
        processExpiringMembershipsAction(),
        processExpiredMembershipsAction(),
        processEquipmentMaintenanceAction(),
      ]);
      summary.expirations = { expiring, expired, maintenance };
    }

    if (job === "auto-checkout" || job === "all") {
      summary.autoCheckout = await runAutoCheckoutSweep(4);
    }

    if (job === "retry-notifications" || job === "all") {
      summary.retryNotifications = await retryFailedNotifications(25);
    }

    await prisma.cronRunLog.update({
      where: { id: runLog.id },
      data: {
        status: "SUCCESS",
        finishedAt: new Date(),
        summary: summary as any,
      },
    });

    return NextResponse.json({
      success: true,
      job,
      runId: runLog.id,
      timestamp: new Date().toISOString(),
      summary,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected cron failure";
    await prisma.cronRunLog.update({
      where: { id: runLog.id },
      data: {
        status: "FAILED",
        finishedAt: new Date(),
        error: message.slice(0, 500),
      },
    });

    return NextResponse.json(
      { success: false, job, runId: runLog.id, error: message },
      { status: 500 }
    );
  }
}

export const POST = GET;
