import { NextResponse } from "next/server";
import { executeHitlTools } from "@/lib/agent/tools";
import { getRepository } from "@/lib/db/repository";
import { computeFinancialImpact } from "@/lib/fraud-engine";
import { ResolveDisputeSchema } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const repo = getRepository();
  const detail = await repo.getDisputeDetail(id);

  if (!detail) {
    return NextResponse.json(
      { error: `Tiket ${id} tidak ditemukan.` },
      { status: 404 },
    );
  }

  // Mandatory HITL gate check
  if (detail.status === "NEW" || detail.status === "INVESTIGATING") {
    return NextResponse.json(
      {
        error:
          "Gerbang HITL terkunci: jalankan investigasi agen terlebih dahulu sebelum memutuskan.",
      },
      { status: 400 },
    );
  }

  if (detail.status === "RESOLVED") {
    return NextResponse.json(
      { error: `Tiket ${detail.id} sudah berstatus RESOLVED.` },
      { status: 400 },
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = ResolveDisputeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Data keputusan HITL tidak valid.",
        issues: parsed.error.flatten(),
      },
      { status: 400 },
    );
  }

  const payload = parsed.data;
  const { compensatedAmount, savedAmount } = computeFinancialImpact(
    detail.order.totalAmount,
    payload.finalAction,
    payload.modifiedAmount,
    detail.policy,
  );

  const execution = await executeHitlTools({
    detail,
    finalAction: payload.finalAction,
    compensatedAmount,
    savedAmount,
    draftResponse: payload.draftResponse,
    decisionMode: payload.decisionMode,
    actor: payload.actor,
    notes: payload.notes,
    repo,
  });

  const updated = await repo.getDisputeDetail(detail.id);

  return NextResponse.json({
    dispute: updated,
    transactionRef: execution.transactionRef,
    executionTraces: execution.executionTraces,
    auditLog: execution.auditLog,
  });
}
