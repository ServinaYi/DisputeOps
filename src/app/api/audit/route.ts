import { NextResponse } from "next/server";
import { getRepository } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

export async function GET() {
  const repo = getRepository();
  const logs = await repo.listAuditLogs();

  const totalSaved = logs.reduce((s, l) => s + l.savedMarginAmount, 0);
  const totalCompensated = logs.reduce((s, l) => s + l.compensatedAmount, 0);
  const overrideCount = logs.filter((l) => l.decisionMode !== "APPROVE").length;

  return NextResponse.json({
    logs,
    summary: {
      totalEntries: logs.length,
      totalSaved,
      totalCompensated,
      overrideCount,
    },
  });
}
