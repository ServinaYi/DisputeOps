import { describe, expect, it } from "vitest";
import {
  buildDeterministicSummaryAndDraft,
  calculateFraudScore,
  computeFinancialImpact,
} from "../src/lib/fraud-engine";
import { createInitialSeedState } from "../src/lib/seed-data";
import type { InvestigationFacts } from "../src/lib/types";

const defaultPolicy = createInitialSeedState().policy;

function makeFacts(overrides: Partial<InvestigationFacts>): InvestigationFacts {
  return {
    disputeId: "DSP-TEST",
    buyerName: "Test Pembeli",
    productName: "Produk Uji",
    sku: "SKU-TEST-01",
    trackingNumber: "JNE-123456",
    courierName: "JNE Express",
    deliveryStatus: "DELIVERED",
    hoursSinceDelivery: 12,
    claims90d: 0,
    orders90d: 10,
    refundRatio: 0,
    orderAmount: 150000,
    skuMatch: true,
    damageClearlyVisible: true,
    damageSeverity: "CLEAR",
    isDuplicateHash: false,
    detectedObject: "Produk Uji",
    visualNotes: "Cocok",
    preferredResolution: "FULL_REFUND",
    ...overrides,
  };
}

describe("Deterministic Fraud Risk Score Engine", () => {
  it("scores DSP-1001 (Repeat Fraud + SKU Mismatch) at 75 HIGH REJECT", () => {
    const res = calculateFraudScore(
      makeFacts({
        disputeId: "DSP-1001",
        claims90d: 3,
        orders90d: 7,
        refundRatio: 3 / 7,
        hoursSinceDelivery: 30,
        skuMatch: false,
        orderAmount: 245000,
      }),
      defaultPolicy,
    );

    expect(res.scoreBreakdown).toEqual({
      history: 40,
      timing: 10,
      visual: 25,
      value: 0,
    });
    expect(res.fraudScore).toBe(75);
    expect(res.riskLevel).toBe("HIGH");
    expect(res.recommendation).toBe("REJECT");
  });

  it("scores DSP-1002 (Valid Damage) at 15 LOW FULL_REFUND", () => {
    const res = calculateFraudScore(
      makeFacts({
        disputeId: "DSP-1002",
        claims90d: 1,
        orders90d: 14,
        refundRatio: 1 / 14,
        hoursSinceDelivery: 26,
        skuMatch: true,
        damageClearlyVisible: true,
        orderAmount: 120000,
      }),
      defaultPolicy,
    );

    expect(res.scoreBreakdown).toEqual({
      history: 5,
      timing: 10,
      visual: 0,
      value: 0,
    });
    expect(res.fraudScore).toBe(15);
    expect(res.riskLevel).toBe("LOW");
    expect(res.recommendation).toBe("FULL_REFUND");
  });

  it("scores DSP-1003 (Minor Cosmetic Scratch) at 50 MEDIUM PARTIAL_VOUCHER", () => {
    const res = calculateFraudScore(
      makeFacts({
        disputeId: "DSP-1003",
        claims90d: 2,
        orders90d: 8,
        refundRatio: 0.25,
        hoursSinceDelivery: 36,
        skuMatch: true,
        damageClearlyVisible: false,
        damageSeverity: "AMBIGUOUS",
        orderAmount: 310000,
      }),
      defaultPolicy,
    );

    expect(res.scoreBreakdown).toEqual({
      history: 25,
      timing: 10,
      visual: 15,
      value: 0,
    });
    expect(res.fraudScore).toBe(50);
    expect(res.riskLevel).toBe("MEDIUM");
    expect(res.recommendation).toBe("PARTIAL_VOUCHER");
  });

  it("scores DSP-1004 (Expired + Duplicate Hash + High Value) at 85 HIGH REJECT", () => {
    const res = calculateFraudScore(
      makeFacts({
        disputeId: "DSP-1004",
        claims90d: 2,
        orders90d: 7,
        refundRatio: 2 / 7,
        hoursSinceDelivery: 64,
        skuMatch: true,
        damageClearlyVisible: false,
        damageSeverity: "NONE",
        isDuplicateHash: true,
        orderAmount: 850000,
      }),
      defaultPolicy,
    );

    expect(res.scoreBreakdown).toEqual({
      history: 25,
      timing: 20,
      visual: 25,
      value: 15,
    });
    expect(res.fraudScore).toBe(85);
    expect(res.riskLevel).toBe("HIGH");
    expect(res.recommendation).toBe("REJECT");
  });

  it("scores DSP-1005 (Clean Buyer + Fast Claim + Reship) at 0 LOW RESHIP", () => {
    const res = calculateFraudScore(
      makeFacts({
        disputeId: "DSP-1005",
        claims90d: 0,
        orders90d: 11,
        refundRatio: 0,
        hoursSinceDelivery: 2,
        skuMatch: true,
        damageClearlyVisible: true,
        orderAmount: 185000,
        preferredResolution: "RESHIP",
      }),
      defaultPolicy,
    );

    expect(res.scoreBreakdown).toEqual({
      history: 0,
      timing: 0,
      visual: 0,
      value: 0,
    });
    expect(res.fraudScore).toBe(0);
    expect(res.riskLevel).toBe("LOW");
    expect(res.recommendation).toBe("RESHIP");
  });

  it("respects risk level boundaries (34, 35, 64, 65, 100) and custom policy overrides", () => {
    // 25 (history) + 10 (timing) = 35 -> MEDIUM
    const at35 = calculateFraudScore(
      makeFacts({ claims90d: 2, hoursSinceDelivery: 25 }),
      defaultPolicy,
    );
    expect(at35.fraudScore).toBe(35);
    expect(at35.riskLevel).toBe("MEDIUM");

    // 40 (history) + 10 (timing) + 15 (visual) = 65 -> HIGH
    const at65 = calculateFraudScore(
      makeFacts({
        claims90d: 3,
        hoursSinceDelivery: 25,
        damageClearlyVisible: false,
        damageSeverity: "AMBIGUOUS",
      }),
      defaultPolicy,
    );
    expect(at65.fraudScore).toBe(65);
    expect(at65.riskLevel).toBe("HIGH");

    // Max cap = 100
    const at100 = calculateFraudScore(
      makeFacts({
        claims90d: 5,
        hoursSinceDelivery: 72,
        skuMatch: false,
        orderAmount: 1500000,
      }),
      defaultPolicy,
    );
    expect(at100.fraudScore).toBe(100);
    expect(at100.riskLevel).toBe("HIGH");

    // Custom policy raising maxClaimHours to 72 drops timing weight on 64h from 20 to 10
    const customPolicy = { ...defaultPolicy, maxClaimHours: 72 };
    const lowered = calculateFraudScore(
      makeFacts({
        claims90d: 0,
        hoursSinceDelivery: 64,
        orderAmount: 100000,
      }),
      customPolicy,
    );
    expect(lowered.scoreBreakdown.timing).toBe(10);
    expect(lowered.riskLevel).toBe("LOW");
  });

  it("computes financial saved margin accurately across all actions", () => {
    expect(
      computeFinancialImpact(245000, "REJECT", undefined, defaultPolicy),
    ).toEqual({ compensatedAmount: 0, savedAmount: 245000 });

    expect(
      computeFinancialImpact(
        310000,
        "PARTIAL_VOUCHER",
        undefined,
        defaultPolicy,
      ),
    ).toEqual({ compensatedAmount: 77500, savedAmount: 232500 });

    expect(
      computeFinancialImpact(120000, "FULL_REFUND", undefined, defaultPolicy),
    ).toEqual({ compensatedAmount: 120000, savedAmount: 0 });

    expect(
      computeFinancialImpact(185000, "RESHIP", undefined, defaultPolicy),
    ).toEqual({ compensatedAmount: 185000, savedAmount: 0 });
  });

  it("builds Indonesian summary & draft response without empty text", () => {
    const facts = makeFacts({
      disputeId: "DSP-1001",
      buyerName: "Andi Saputra",
      claims90d: 3,
      refundRatio: 0.42,
      skuMatch: false,
    });
    const assessment = calculateFraudScore(facts, defaultPolicy);
    const copy = buildDeterministicSummaryAndDraft(
      facts,
      assessment,
      defaultPolicy,
    );

    expect(copy.summary).toContain("3 klaim");
    expect(copy.draftResponse.toLowerCase()).toContain("video unboxing");
  });
});
