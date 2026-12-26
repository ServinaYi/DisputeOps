import type {
  FraudAssessment,
  InvestigationFacts,
  RecommendationAction,
  RiskLevel,
  ScoreBreakdown,
  StorePolicy,
} from "./types";

/**
 * Deterministic Fraud Risk Scoring Engine (0–100)
 * Evaluates 4 auditable weights:
 * - W_hist (history): 0–40
 * - W_time (timing): 0–20
 * - W_vis (visual): 0–25
 * - W_val (value): 0–15
 */
export function calculateFraudScore(
  facts: InvestigationFacts,
  policy: StorePolicy,
): FraudAssessment {
  // 1. W_hist: Buyer claim history (0–40)
  let history = 0;
  if (facts.claims90d >= 3 || facts.refundRatio >= 0.35) {
    history = 40;
  } else if (facts.claims90d === 2 || facts.refundRatio >= 0.2) {
    history = 25;
  } else if (facts.claims90d === 1) {
    history = 5;
  }

  // 2. W_time: Courier delivery vs claim timing (0–20)
  let timing = 0;
  if (
    facts.deliveryStatus !== "DELIVERED" ||
    facts.hoursSinceDelivery > policy.maxClaimHours
  ) {
    timing = 20;
  } else if (facts.hoursSinceDelivery > 24) {
    timing = 10;
  }

  // 3. W_vis: Visual evidence & hash deduplication (0–25)
  let visual = 0;
  if (!facts.skuMatch || facts.isDuplicateHash) {
    visual = 25;
  } else if (
    facts.damageSeverity === "AMBIGUOUS" ||
    !facts.damageClearlyVisible
  ) {
    visual = 15;
  }

  // 4. W_val: Order value anomaly (0–15)
  let value = 0;
  if (facts.orderAmount >= policy.anomalyValueThreshold * 1.5) {
    value = 15;
  } else if (facts.orderAmount >= policy.anomalyValueThreshold) {
    value = 10;
  }

  const scoreBreakdown: ScoreBreakdown = {
    history,
    timing,
    visual,
    value,
  };

  const fraudScore = Math.min(100, history + timing + visual + value);

  let riskLevel: RiskLevel = "LOW";
  if (fraudScore > policy.mediumRiskMaxScore) {
    riskLevel = "HIGH";
  } else if (fraudScore > policy.lowRiskMaxScore) {
    riskLevel = "MEDIUM";
  }

  let recommendation: RecommendationAction;
  if (riskLevel === "HIGH") {
    recommendation = "REJECT";
  } else if (riskLevel === "MEDIUM") {
    recommendation = "PARTIAL_VOUCHER";
  } else {
    recommendation =
      facts.preferredResolution === "RESHIP" ? "RESHIP" : "FULL_REFUND";
  }

  return {
    fraudScore,
    riskLevel,
    scoreBreakdown,
    recommendation,
  };
}

export function formatIdrPlain(amount: number): string {
  return `Rp ${Math.round(amount).toLocaleString("id-ID")}`;
}

export function buildDeterministicSummaryAndDraft(
  facts: InvestigationFacts,
  assessment: FraudAssessment,
  policy: StorePolicy,
): { summary: string; draftResponse: string } {
  const firstName = facts.buyerName.split(" ")[0] || facts.buyerName;
  const pctRatio = Math.round(facts.refundRatio * 100);
  const reasons: string[] = [];

  if (facts.claims90d >= 2) {
    reasons.push(
      `Pembeli memiliki ${facts.claims90d} klaim dalam 90 hari (rasio ${pctRatio}%)`,
    );
  }
  if (!facts.skuMatch) {
    reasons.push(`foto bukti tidak sesuai SKU pesanan (${facts.sku})`);
  }
  if (facts.isDuplicateHash) {
    reasons.push("hash foto terdeteksi duplikat dengan arsip/katalog");
  }
  if (facts.hoursSinceDelivery > policy.maxClaimHours) {
    reasons.push(
      `klaim diajukan ${Math.round(facts.hoursSinceDelivery)} jam setelah paket tiba (melebihi batas garansi ${policy.maxClaimHours} jam)`,
    );
  }
  if (facts.orderAmount >= policy.anomalyValueThreshold) {
    reasons.push(
      `nilai pesanan ${formatIdrPlain(facts.orderAmount)} melampaui ambang audit toko`,
    );
  }

  if (reasons.length === 0) {
    if (assessment.riskLevel === "MEDIUM") {
      reasons.push(
        `paket tiba ${Math.round(facts.hoursSinceDelivery)} jam lalu dengan kerusakan kosmetik ringan yang masih dapat digunakan`,
      );
    } else {
      reasons.push(
        `resi ${facts.trackingNumber} terverifikasi tiba ${Math.round(facts.hoursSinceDelivery)} jam lalu, riwayat pembeli bersih (${facts.claims90d} klaim/90 hari), dan foto sesuai SKU ${facts.sku}`,
      );
    }
  }

  const summary =
    reasons[0].charAt(0).toUpperCase() +
    reasons[0].slice(1) +
    (reasons.length > 1 ? `, serta ${reasons.slice(1).join(" dan ")}.` : ".");

  let draftResponse = "";
  if (assessment.recommendation === "REJECT") {
    if (!facts.skuMatch) {
      draftResponse = `Halo Kak ${firstName}, setelah kami verifikasi resi ${facts.trackingNumber} dan foto barang, produk pada foto tidak sesuai dengan SKU yang dikirim (${facts.productName}). ${policy.requireUnboxingVideoOnHighRisk ? "Mohon lampirkan video unboxing lengkap tanpa jeda dalam 24 jam." : "Untuk sementara pengajuan klaim belum dapat kami setujui."}`;
    } else if (facts.isDuplicateHash) {
      draftResponse = `Halo Kak ${firstName}, hasil verifikasi sistem mendeteksi foto bukti yang dilampirkan tidak menampilkan kerusakan fisik unik pada unit pesanan ${facts.productName}. Mohon kirimkan foto kondisi aktual beserta video unboxing lengkap dalam 24 jam.`;
    } else {
      draftResponse = `Halo Kak ${firstName}, setelah kami periksa resi ${facts.trackingNumber}, paket diterima ${Math.round(facts.hoursSinceDelivery)} jam lalu dan belum memenuhi syarat klaim garansi ${policy.maxClaimHours} jam. Mohon lampirkan bukti video unboxing jika terdapat kendala pada saat paket dibuka.`;
    }
  } else if (assessment.recommendation === "PARTIAL_VOUCHER") {
    const voucherAmount = Math.round(
      facts.orderAmount * (policy.voucherCompensationPercent / 100),
    );
    draftResponse = `Halo Kak ${firstName}, terima kasih telah menghubungi kami terkait pesanan ${facts.productName}. Setelah peninjauan foto, kondisi unit masih dapat digunakan namun kami mohon maaf atas ketidaknyamanannya. Kami tawarkan voucher kompensasi ${policy.voucherCompensationPercent}% (${formatIdrPlain(voucherAmount)}) untuk pesanan Kakak berikutnya.`;
  } else if (assessment.recommendation === "RESHIP") {
    draftResponse = `Halo Kak ${firstName}, mohon maaf atas kendala pada ${facts.productName}. Verifikasi resi ${facts.trackingNumber} dan foto kerusakan telah sesuai. Kami siap segera mengirimkan unit pengganti baru tanpa biaya tambahan setelah Kakak mengonfirmasi alamat pengiriman.`;
  } else {
    draftResponse = `Halo Kak ${firstName}, mohon maaf atas kerusakan pada ${facts.productName}. Setelah memverifikasi resi ${facts.trackingNumber} dan foto bukti, pengajuan pengembalian dana penuh sebesar ${formatIdrPlain(facts.orderAmount)} telah disetujui untuk diproses ke metode pembayaran awal.`;
  }

  return { summary, draftResponse };
}

export function computeFinancialImpact(
  disputeAmount: number,
  finalAction: RecommendationAction,
  modifiedAmount: number | undefined,
  policy: StorePolicy,
): { compensatedAmount: number; savedAmount: number } {
  if (finalAction === "REJECT") {
    return {
      compensatedAmount: 0,
      savedAmount: disputeAmount,
    };
  }

  if (finalAction === "PARTIAL_VOUCHER") {
    const defaultVoucher = Math.round(
      disputeAmount * (policy.voucherCompensationPercent / 100),
    );
    const compensatedAmount = Math.min(
      disputeAmount,
      Math.max(0, modifiedAmount ?? defaultVoucher),
    );
    return {
      compensatedAmount,
      savedAmount: Math.max(0, disputeAmount - compensatedAmount),
    };
  }

  if (finalAction === "FULL_REFUND") {
    const compensatedAmount = Math.min(
      disputeAmount,
      Math.max(0, modifiedAmount ?? disputeAmount),
    );
    return {
      compensatedAmount,
      savedAmount: Math.max(0, disputeAmount - compensatedAmount),
    };
  }

  // RESHIP
  const compensatedAmount = Math.min(
    disputeAmount,
    Math.max(0, modifiedAmount ?? disputeAmount),
  );
  return {
    compensatedAmount,
    savedAmount: 0,
  };
}
