import { NextResponse } from "next/server";
import { executeHitlTools } from "@/lib/agent/tools";
import { getRepository } from "@/lib/db/repository";
import { computeFinancialImpact } from "@/lib/fraud-engine";
import { DecideDisputeSchema } from "@/lib/schemas";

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

  if (detail.status === "NEW" || detail.status === "INVESTIGATING") {
    return NextResponse.json(
      {
        error:
          "Gerbang HITL terkunci: jalankan investigasi agen terlebih dahulu sebelum mengambil keputusan.",
      },
      { status: 400 },
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = DecideDisputeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Payload keputusan HITL tidak valid.",
        issues: parsed.error.flatten(),
      },
      { status: 400 },
    );
  }

  const payload = parsed.data;

  // HOLD keeps the ticket in AWAITING_APPROVAL and persists edited draft response
  if (payload.decision === "HOLD") {
    await repo.updateDispute(detail.id, {
      draftResponse: payload.draftResponse,
      status: "AWAITING_APPROVAL",
    });
    const updated = await repo.getDisputeDetail(detail.id);
    return NextResponse.json({
      decision: "HOLD",
      dispute: updated,
      status: updated?.status ?? "AWAITING_APPROVAL",
      transactionRef: null,
      message: "Tiket ditahan untuk tinjauan lanjutan.",
    });
  }

  if (detail.status === "RESOLVED") {
    return NextResponse.json(
      { error: `Tiket ${detail.id} sudah berstatus RESOLVED.` },
      { status: 400 },
    );
  }

  const finalAction =
    payload.finalAction ?? detail.recommendation ?? "REJECT";

  const decisionMode =
    payload.decision === "REJECT"
      ? "REJECT"
      : payload.decision === "MODIFY"
        ? "MODIFY"
        : "APPROVE";

  const { compensatedAmount, savedAmount } = computeFinancialImpact(
    detail.order.totalAmount,
    finalAction,
    decisionMode === "APPROVE" ? undefined : payload.modifiedAmount,
    detail.policy,
  );

  const execution = await executeHitlTools({
    detail,
    finalAction,
    compensatedAmount,
    savedAmount,
    draftResponse: payload.draftResponse,
    decisionMode,
    actor: payload.actor,
    notes: payload.notes,
    repo,
  });

  const updated = await repo.getDisputeDetail(detail.id);

  return NextResponse.json({
    decision: decisionMode,
    dispute: updated,
    status: "RESOLVED",
    transactionRef: execution.transactionRef,
    executionTraces: execution.executionTraces,
    auditLog: execution.auditLog,
  });
}
