import { beforeEach, describe, expect, it } from "vitest";
import { investigateDispute } from "../src/lib/agent/orchestrator";
import { executeHitlTools } from "../src/lib/agent/tools";
import { getRepository } from "../src/lib/db/repository";
import { computeFinancialImpact } from "../src/lib/fraud-engine";

describe("Agent Orchestrator & Mandatory HITL Gate", () => {
  beforeEach(async () => {
    const repo = getRepository();
    await repo.resetDemo();
  });

  it("starts with Rp 1.450.000 saved and 2 tickets awaiting HITL", async () => {
    const repo = getRepository();
    const { disputes, metrics } = await repo.listDisputes();

    expect(disputes).toHaveLength(5);
    expect(metrics.savedAmountTotal).toBe(1450000);
    expect(metrics.awaitingHitlCount).toBe(2);
    expect(metrics.avgInvestigationMs).toBe(6400);
  });

  it("runs all 4 investigation tools in fallback mode and pauses at AWAITING_APPROVAL", async () => {
    const repo = getRepository();
    const result = await investigateDispute("dsp-1001", {
      forceFallback: true,
      repo,
    });

    expect(result.source).toBe("fallback");
    expect(result.status).toBe("AWAITING_APPROVAL");
    expect(result.fraudScore).toBe(75);
    expect(result.riskLevel).toBe("HIGH");
    expect(result.recommendation).toBe("REJECT");
    expect(result.traces).toHaveLength(4);
    expect(result.traces.map((t) => t.toolName)).toEqual([
      "check_courier_tracking",
      "query_order_and_buyer",
      "analyze_evidence_photo",
      "check_store_policy",
    ]);
    expect(result.traces.every((t) => t.phase === "INVESTIGATION")).toBe(true);

    // Ensure HITL execution tools have NOT executed yet
    const detail = await repo.getDisputeDetail("DSP-1001");
    expect(detail?.status).toBe("AWAITING_APPROVAL");
    expect(detail?.resolutionRef).toBeNull();
  });

  it("executes HITL APPROVE & MODIFY decisions, updates saved margin, and resets cleanly", async () => {
    const repo = getRepository();
    await investigateDispute("DSP-1001", { forceFallback: true, repo });

    const detail1001 = (await repo.getDisputeDetail("DSP-1001"))!;
    const impact1001 = computeFinancialImpact(
      detail1001.order.totalAmount,
      "REJECT",
      undefined,
      detail1001.policy,
    );

    const hitlRes = await executeHitlTools({
      detail: detail1001,
      finalAction: "REJECT",
      compensatedAmount: impact1001.compensatedAmount,
      savedAmount: impact1001.savedAmount,
      draftResponse: detail1001.draftResponse ?? "Draf penolakan resmi",
      decisionMode: "APPROVE",
      actor: "Tester",
      repo,
    });

    expect(hitlRes.transactionRef).toMatch(/^REJ-/);
    expect(hitlRes.executionTraces.map((t) => t.toolName)).toEqual([
      "send_dispute_response",
    ]);

    const afterApprove = await repo.listDisputes();
    expect(afterApprove.metrics.savedAmountTotal).toBe(1450000 + 245000);

    // Modify DSP-1003 from PARTIAL_VOUCHER to custom voucher Rp 50.000
    const detail1003 = (await repo.getDisputeDetail("DSP-1003"))!;
    const impact1003 = computeFinancialImpact(
      detail1003.order.totalAmount,
      "PARTIAL_VOUCHER",
      50000,
      detail1003.policy,
    );
    const modRes = await executeHitlTools({
      detail: detail1003,
      finalAction: "PARTIAL_VOUCHER",
      compensatedAmount: impact1003.compensatedAmount,
      savedAmount: impact1003.savedAmount,
      draftResponse: "Voucher Rp 50.000 diterbitkan.",
      decisionMode: "MODIFY",
      actor: "Tester",
      repo,
    });

    expect(modRes.transactionRef).toMatch(/^VCHR-/);
    expect(modRes.executionTraces.map((t) => t.toolName)).toEqual([
      "issue_voucher_or_reship",
      "send_dispute_response",
    ]);

    const afterModify = await repo.listDisputes();
    expect(afterModify.metrics.savedAmountTotal).toBe(
      1450000 + 245000 + (310000 - 50000),
    );

    // 1-Click Reset restores exact initial seed state
    const reset = await repo.resetDemo();
    expect(reset.metrics.savedAmountTotal).toBe(1450000);
    expect(reset.metrics.awaitingHitlCount).toBe(2);
  });
});
