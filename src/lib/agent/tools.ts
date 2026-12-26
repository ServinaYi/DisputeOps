import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import {
  computePhotoHash,
  type DisputeRepository,
} from "@/lib/db/repository";
import { KNOWN_DUPLICATE_HASHES } from "@/lib/seed-data";
import type {
  AgentTrace,
  AuditLog,
  DisputeDetail,
  EvidenceVisualHint,
  RecommendationAction,
} from "@/lib/types";

export const INVESTIGATION_TOOL_NAMES = [
  "check_courier_tracking",
  "query_order_and_buyer",
  "analyze_evidence_photo",
  "check_store_policy",
] as const;

export type InvestigationToolName = (typeof INVESTIGATION_TOOL_NAMES)[number];

// ============================================================================
// Zod Input Schemas for Strict Argument Validation
// ============================================================================

export const CheckCourierTrackingArgsSchema = z.object({
  dispute_id: z.string().min(1),
  tracking_number: z.string().optional(),
});

export const QueryOrderAndBuyerArgsSchema = z.object({
  dispute_id: z.string().min(1),
});

export const AnalyzeEvidencePhotoArgsSchema = z.object({
  dispute_id: z.string().min(1),
});

export const CheckStorePolicyArgsSchema = z.object({
  dispute_id: z.string().min(1),
  hours_since_delivery: z.number().optional(),
  order_amount: z.number().optional(),
});

// ============================================================================
// Gemini Interactions API Function Declarations (4 Investigation Tools Only!)
// HITL execution tools are NEVER exposed during /investigate.
// ============================================================================

export const GEMINI_INVESTIGATION_TOOLS = [
  {
    type: "function" as const,
    name: "check_courier_tracking",
    description:
      "Validate courier delivery status, delivery timestamp, and calculate hours elapsed between delivery and dispute claim.",
    parameters: {
      type: "object",
      properties: {
        dispute_id: {
          type: "string",
          description: "Dispute ticket ID, e.g. DSP-1001",
        },
        tracking_number: {
          type: "string",
          description: "Courier airway bill / tracking number",
        },
      },
      required: ["dispute_id"],
    },
  },
  {
    type: "function" as const,
    name: "query_order_and_buyer",
    description:
      "Query order SKU, product name, order total amount (IDR), and buyer 90-day claim history and refund ratio.",
    parameters: {
      type: "object",
      properties: {
        dispute_id: {
          type: "string",
          description: "Dispute ticket ID, e.g. DSP-1001",
        },
      },
      required: ["dispute_id"],
    },
  },
  {
    type: "function" as const,
    name: "analyze_evidence_photo",
    description:
      "Inspect buyer evidence photo via Vision AI and SHA-256 deduplication hash to verify SKU match and damage visibility.",
    parameters: {
      type: "object",
      properties: {
        dispute_id: {
          type: "string",
          description: "Dispute ticket ID, e.g. DSP-1001",
        },
      },
      required: ["dispute_id"],
    },
  },
  {
    type: "function" as const,
    name: "check_store_policy",
    description:
      "Check store warranty claim window (maxClaimHours), risk thresholds, and anomaly value threshold against gathered facts.",
    parameters: {
      type: "object",
      properties: {
        dispute_id: {
          type: "string",
          description: "Dispute ticket ID, e.g. DSP-1001",
        },
        hours_since_delivery: {
          type: "number",
          description: "Hours elapsed between delivery and claim",
        },
        order_amount: {
          type: "number",
          description: "Order value in IDR",
        },
      },
      required: ["dispute_id"],
    },
  },
];

// ============================================================================
// Helper: Load local image bytes or data URI for SHA-256 + Gemini Vision
// ============================================================================

function loadEvidenceImageBase64(
  evidencePhotoUrl: string,
): { base64: string; mimeType: string; byteLength: number; fileSha256: string } | null {
  try {
    if (evidencePhotoUrl.startsWith("data:")) {
      const m = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(
        evidencePhotoUrl,
      );
      if (!m) return null;
      const mimeType = m[1];
      const base64 = m[2];
      const buf = Buffer.from(base64, "base64");
      const fileSha256 = crypto
        .createHash("sha256")
        .update(buf)
        .digest("hex")
        .slice(0, 16);
      return { base64, mimeType, byteLength: buf.length, fileSha256 };
    }

    if (evidencePhotoUrl.startsWith("/")) {
      const rel = evidencePhotoUrl.replace(/^\/+/, "");
      const filePath = path.resolve(process.cwd(), "public", rel);
      if (fs.existsSync(filePath)) {
        const buf = fs.readFileSync(filePath);
        const ext = path.extname(filePath).toLowerCase();
        const mimeType =
          ext === ".jpg" || ext === ".jpeg"
            ? "image/jpeg"
            : ext === ".webp"
              ? "image/webp"
              : "image/png";
        const fileSha256 = crypto
          .createHash("sha256")
          .update(buf)
          .digest("hex")
          .slice(0, 16);
        return {
          base64: buf.toString("base64"),
          mimeType,
          byteLength: buf.length,
          fileSha256,
        };
      }
    }
  } catch {
    // Ignore file read errors and fall back to metadata
  }
  return null;
}

const VisionAnalysisSchema = z.object({
  detectedObject: z.string(),
  skuMatch: z.boolean(),
  damageClearlyVisible: z.boolean(),
  damageSeverity: z.enum(["CLEAR", "AMBIGUOUS", "NONE"]),
  notes: z.string(),
});

// ============================================================================
// Tool 1–4 Execution Handlers (Investigation Phase)
// ============================================================================

export async function runCheckCourierTracking(detail: DisputeDetail) {
  const started = Date.now();
  const deliveredMs = new Date(detail.order.deliveredAt).getTime();
  const claimedMs = new Date(detail.claimedAt).getTime();
  const rawHours = Math.max(0, (claimedMs - deliveredMs) / 3600_000);
  const hoursSinceDelivery = Math.round(rawHours * 10) / 10;

  const toolInput = {
    disputeId: detail.id,
    courier: detail.order.courierName,
    trackingNumber: detail.order.trackingNumber,
  };
  const toolOutput = {
    courier: detail.order.courierName,
    trackingNumber: detail.order.trackingNumber,
    deliveryStatus: detail.order.deliveryStatus,
    deliveredAt: detail.order.deliveredAt,
    claimedAt: detail.claimedAt,
    hoursSinceDelivery,
    withinWarrantyHours: hoursSinceDelivery <= detail.policy.maxClaimHours,
  };

  const summary =
    hoursSinceDelivery > detail.policy.maxClaimHours
      ? `Resi ${detail.order.trackingNumber} tiba ${hoursSinceDelivery} jam lalu — melebihi batas ${detail.policy.maxClaimHours} jam.`
      : `Resi ${detail.order.trackingNumber} berstatus ${detail.order.deliveryStatus}, tiba ${hoursSinceDelivery} jam sebelum klaim.`;

  const durationMs = Math.max(120, Date.now() - started + 140);
  return { toolInput, toolOutput, summary, durationMs };
}

export async function runQueryOrderAndBuyer(detail: DisputeDetail) {
  const started = Date.now();
  const pct = Math.round(detail.buyer.refundRatio90d * 100);
  const toolInput = {
    disputeId: detail.id,
    orderId: detail.order.id,
    buyerId: detail.buyer.id,
  };
  const toolOutput = {
    orderId: detail.order.id,
    sku: detail.order.sku,
    productName: detail.order.productName,
    orderAmount: detail.order.totalAmount,
    buyerName: detail.buyer.name,
    claims90d: detail.buyer.totalClaims90d,
    orders90d: detail.buyer.totalOrders90d,
    refundRatio: detail.buyer.refundRatio90d,
    accountAgeDays: detail.buyer.accountAgeDays,
  };

  const summary = `Pembeli ${detail.buyer.name}: ${detail.buyer.totalClaims90d} klaim / ${detail.buyer.totalOrders90d} pesanan 90 hari (rasio ${pct}%).`;
  const durationMs = Math.max(85, Date.now() - started + 95);
  return { toolInput, toolOutput, summary, durationMs };
}

export async function runAnalyzeEvidencePhoto(
  detail: DisputeDetail,
  repo: DisputeRepository,
  options: { useGeminiVision: boolean; geminiApiKey?: string; model: string },
) {
  const started = Date.now();
  const imagePayload = loadEvidenceImageBase64(detail.evidencePhotoUrl);
  const computedHash = imagePayload
    ? `sha256:${imagePayload.fileSha256}`
    : detail.evidencePhotoHash || computePhotoHash(detail.evidencePhotoUrl);

  const allDisputes = await repo.getAllDisputes();
  const duplicateInOtherDispute = allDisputes.some(
    (other) =>
      other.id !== detail.id &&
      (other.evidencePhotoHash === detail.evidencePhotoHash ||
        other.evidencePhotoHash === computedHash),
  );

  const isDuplicateHash =
    detail.evidenceVisualHint.isDuplicateHash ||
    KNOWN_DUPLICATE_HASHES.has(detail.evidencePhotoHash) ||
    duplicateInOtherDispute;

  let visual: EvidenceVisualHint = {
    ...detail.evidenceVisualHint,
    isDuplicateHash,
  };
  let visionProvider: "gemini-vision" | "deterministic-vision" =
    "deterministic-vision";

  // Attempt live Gemini multimodal Vision analysis when AI mode is active
  if (options.useGeminiVision && options.geminiApiKey && imagePayload) {
    try {
      const ai = new GoogleGenAI({ apiKey: options.geminiApiKey });
      const visionInteraction = await Promise.race([
        ai.interactions.create({
          model: options.model,
          input: [
            {
              type: "text",
              text: `You are an e-commerce return inspector. Expected product SKU: ${detail.order.sku} (${detail.order.productName} - ${detail.order.expectedVisualDesc}). Buyer complaint: "${detail.complaintText}". Inspect the attached photo and reply strictly in JSON.`,
            },
            {
              type: "image",
              data: imagePayload.base64,
              mime_type: imagePayload.mimeType,
            },
          ],
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: {
              type: "object",
              properties: {
                detectedObject: { type: "string" },
                skuMatch: { type: "boolean" },
                damageClearlyVisible: { type: "boolean" },
                damageSeverity: {
                  type: "string",
                  enum: ["CLEAR", "AMBIGUOUS", "NONE"],
                },
                notes: { type: "string" },
              },
              required: [
                "detectedObject",
                "skuMatch",
                "damageClearlyVisible",
                "damageSeverity",
                "notes",
              ],
            },
          },
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("Vision timeout")), 4500),
        ),
      ]);

      if (visionInteraction.output_text) {
        const parsed = VisionAnalysisSchema.safeParse(
          JSON.parse(visionInteraction.output_text),
        );
        if (parsed.success) {
          visual = {
            ...visual,
            detectedObject: parsed.data.detectedObject,
            skuMatch: parsed.data.skuMatch,
            damageClearlyVisible: parsed.data.damageClearlyVisible,
            damageSeverity: parsed.data.damageSeverity,
            notes: parsed.data.notes,
          };
          visionProvider = "gemini-vision";
        }
      }
    } catch {
      // Gracefully keep structured evidenceVisualHint when vision times out or offline
    }
  }

  const toolInput = {
    disputeId: detail.id,
    imageUrl: detail.evidencePhotoUrl.startsWith("data:")
      ? "[uploaded-data-uri]"
      : detail.evidencePhotoUrl,
    expectedSku: detail.order.sku,
    expectedProduct: detail.order.productName,
  };
  const toolOutput = {
    detectedObject: visual.detectedObject,
    skuMatch: visual.skuMatch,
    damageClearlyVisible: visual.damageClearlyVisible,
    damageSeverity: visual.damageSeverity,
    isDuplicateHash: visual.isDuplicateHash,
    photoHash: detail.evidencePhotoHash,
    computedFileHash: computedHash,
    visionProvider,
    notes: visual.notes,
  };

  let summary = "";
  if (!visual.skuMatch) {
    summary = `SKU tidak cocok! Foto menunjukkan ${visual.detectedObject}, bukan ${detail.order.productName}.`;
  } else if (visual.isDuplicateHash) {
    summary = `PERINGATAN: Hash foto terdeteksi duplikat (${detail.evidencePhotoHash}).`;
  } else if (visual.damageClearlyVisible) {
    summary = `Foto sesuai ${detail.order.sku} dan kerusakan fisik terlihat jelas.`;
  } else {
    summary = `SKU cocok, namun kerusakan tampak ambigu / minor (${visual.damageSeverity}).`;
  }

  const durationMs = Math.max(240, Date.now() - started + 280);
  return { toolInput, toolOutput, visual, summary, durationMs };
}

export async function runCheckStorePolicy(
  detail: DisputeDetail,
  hoursSinceDelivery: number,
  visual: EvidenceVisualHint,
) {
  const started = Date.now();
  const policy = detail.policy;
  const withinWarrantyWindow = hoursSinceDelivery <= policy.maxClaimHours;
  const highValueAnomaly =
    detail.order.totalAmount >= policy.anomalyValueThreshold;

  const violations: string[] = [];
  if (!withinWarrantyWindow) {
    violations.push(
      `Klaim ${hoursSinceDelivery} jam melebihi batas ${policy.maxClaimHours} jam`,
    );
  }
  if (!visual.skuMatch) {
    violations.push("Foto bukti melanggar kecocokan SKU");
  }
  if (visual.isDuplicateHash) {
    violations.push("Hash foto terdeteksi duplikat");
  }
  if (highValueAnomaly) {
    violations.push(
      `Nilai Rp ${detail.order.totalAmount.toLocaleString("id-ID")} >= ambang anomali`,
    );
  }

  const toolInput = {
    disputeId: detail.id,
    maxClaimHours: policy.maxClaimHours,
    lowRiskMaxScore: policy.lowRiskMaxScore,
    mediumRiskMaxScore: policy.mediumRiskMaxScore,
    anomalyValueThreshold: policy.anomalyValueThreshold,
  };
  const toolOutput = {
    withinWarrantyWindow,
    highValueAnomaly,
    skuCompliance: visual.skuMatch && !visual.isDuplicateHash,
    requireUnboxingVideoOnHighRisk: policy.requireUnboxingVideoOnHighRisk,
    violations,
  };

  const summary =
    violations.length > 0
      ? `Kebijakan terpicu: ${violations[0]}.`
      : `Memenuhi syarat garansi ${policy.maxClaimHours} jam & aturan bukti toko.`;

  const durationMs = Math.max(40, Date.now() - started + 42);
  return { toolInput, toolOutput, summary, durationMs };
}

// ============================================================================
// Tool 5–7 Execution Handlers (HITL Execution Phase ONLY)
// ============================================================================

export async function executeHitlTools(params: {
  detail: DisputeDetail;
  finalAction: RecommendationAction;
  compensatedAmount: number;
  savedAmount: number;
  draftResponse: string;
  decisionMode: "APPROVE" | "MODIFY" | "REJECT";
  actor: string;
  notes?: string;
  repo: DisputeRepository;
}): Promise<{
  transactionRef: string;
  executionTraces: AgentTrace[];
  auditLog: AuditLog;
}> {
  const {
    detail,
    finalAction,
    compensatedAmount,
    savedAmount,
    draftResponse,
    decisionMode,
    actor,
    notes,
    repo,
  } = params;

  const nowIso = new Date().toISOString();
  const suffix = Math.floor(100000 + Math.random() * 900000);
  const existingTracesCount = detail.traces.length;
  const executionTraces: AgentTrace[] = [];

  let transactionRef = `REJ-${suffix}`;

  if (finalAction === "FULL_REFUND") {
    transactionRef = `RFND-${suffix}`;
    executionTraces.push({
      id: `TRC-${detail.id}-EXEC-1`,
      disputeId: detail.id,
      stepOrder: existingTracesCount + 1,
      toolName: "execute_refund",
      phase: "EXECUTION",
      status: "COMPLETED",
      summary: `Mencairkan simulasi Full Refund Rp ${compensatedAmount.toLocaleString("id-ID")} (Ref: ${transactionRef}).`,
      durationMs: 185,
      toolInput: {
        disputeId: detail.id,
        orderId: detail.orderId,
        amountIdr: compensatedAmount,
        actor,
      },
      toolOutput: {
        gatewayStatus: "SIMULATED_DISBURSED",
        transactionRef,
        webhookEvent: "refund.succeeded",
      },
      source: "hitl",
      createdAt: nowIso,
    });
  } else if (finalAction === "PARTIAL_VOUCHER" || finalAction === "RESHIP") {
    const isVoucher = finalAction === "PARTIAL_VOUCHER";
    transactionRef = isVoucher ? `VCHR-${suffix}` : `RSHP-${suffix}`;
    executionTraces.push({
      id: `TRC-${detail.id}-EXEC-1`,
      disputeId: detail.id,
      stepOrder: existingTracesCount + 1,
      toolName: "issue_voucher_or_reship",
      phase: "EXECUTION",
      status: "COMPLETED",
      summary: isVoucher
        ? `Menerbitkan voucher kompensasi Rp ${compensatedAmount.toLocaleString("id-ID")} (Kode: ${transactionRef}).`
        : `Membuat tiket pengiriman ulang SKU ${detail.order.sku} (Ref: ${transactionRef}).`,
      durationMs: 140,
      toolInput: {
        disputeId: detail.id,
        type: isVoucher ? "VOUCHER" : "RESHIP",
        amountIdr: compensatedAmount,
        sku: detail.order.sku,
      },
      toolOutput: {
        issuedCode: transactionRef,
        status: isVoucher ? "VOUCHER_ACTIVE" : "RESHIP_QUEUED",
      },
      source: "hitl",
      createdAt: nowIso,
    });
  }

  // Tool 7: send_dispute_response (always runs on HITL resolution)
  executionTraces.push({
    id: `TRC-${detail.id}-EXEC-${executionTraces.length + 1}`,
    disputeId: detail.id,
    stepOrder: existingTracesCount + executionTraces.length + 1,
    toolName: "send_dispute_response",
    phase: "EXECUTION",
    status: "COMPLETED",
    summary: `Mengirim balasan resmi ke ${detail.buyer.name} & menutup tiket (RESOLVED).`,
    durationMs: 95,
    toolInput: {
      disputeId: detail.id,
      buyerEmail: detail.buyer.email,
      finalAction,
      decisionMode,
      messagePreview: draftResponse.slice(0, 100),
    },
    toolOutput: {
      channel: "IN_APP_CHAT_AND_EMAIL_SIM",
      deliveryStatus: "SENT",
      disputeStatus: "RESOLVED",
      transactionRef,
    },
    source: "hitl",
    createdAt: new Date(Date.now() + 10).toISOString(),
  });

  const auditLog: AuditLog = {
    id: `AUD-${Date.now().toString().slice(-6)}`,
    disputeId: detail.id,
    orderId: detail.orderId,
    buyerName: detail.buyer.name,
    sku: detail.order.sku,
    actor,
    decisionMode,
    agentRecommendation: detail.recommendation ?? finalAction,
    finalAction,
    disputeAmount: detail.order.totalAmount,
    compensatedAmount,
    savedMarginAmount: savedAmount,
    fraudScore: detail.fraudScore ?? 0,
    responseSent: draftResponse,
    transactionRef,
    notes: notes ?? null,
    createdAt: nowIso,
  };

  await repo.appendTraces(executionTraces);
  await repo.appendAuditLog(auditLog);
  await repo.updateDispute(detail.id, {
    status: "RESOLVED",
    finalAction,
    finalAmount: compensatedAmount,
    savedAmount,
    draftResponse,
    resolutionRef: transactionRef,
    resolvedAt: nowIso,
  });

  return { transactionRef, executionTraces, auditLog };
}
