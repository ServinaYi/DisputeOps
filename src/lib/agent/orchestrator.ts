import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { getRepository, type DisputeRepository } from "@/lib/db/repository";
import {
  buildDeterministicSummaryAndDraft,
  calculateFraudScore,
} from "@/lib/fraud-engine";
import {
  AnalyzeEvidencePhotoArgsSchema,
  CheckCourierTrackingArgsSchema,
  CheckStorePolicyArgsSchema,
  GEMINI_INVESTIGATION_TOOLS,
  INVESTIGATION_TOOL_NAMES,
  QueryOrderAndBuyerArgsSchema,
  runAnalyzeEvidencePhoto,
  runCheckCourierTracking,
  runCheckStorePolicy,
  runQueryOrderAndBuyer,
} from "./tools";
import type {
  AgentTrace,
  DisputeDetail,
  EvidenceVisualHint,
  InvestigationFacts,
  InvestigationResult,
  InvestigationSource,
} from "@/lib/types";

const AI_TIMEOUT_MS = 8000;

export function getGeminiConfig(): {
  apiKey: string | null;
  model: string;
  aiConfigured: boolean;
} {
  const rawKey = process.env.GEMINI_API_KEY?.trim();
  const apiKey =
    rawKey &&
    rawKey.length > 8 &&
    !rawKey.includes("your-gemini-api-key")
      ? rawKey
      : null;
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-4-hydrogen";
  return {
    apiKey,
    model,
    aiConfigured: apiKey !== null,
  };
}

export type StreamStepEvent =
  | {
      type: "step_start";
      stepOrder: number;
      toolName: string;
      label: string;
    }
  | {
      type: "step_done";
      trace: AgentTrace;
    };

const TOOL_LABELS: Record<string, string> = {
  check_courier_tracking: "Cek Resi Ekspedisi",
  query_order_and_buyer: "Cek Database Pesanan & Pembeli",
  analyze_evidence_photo: "Analisis Foto Bukti (Vision AI)",
  check_store_policy: "Validasi Kebijakan Garansi Toko",
};

const AgentNarrativeSchema = z.object({
  summary: z.string().min(10),
  draftResponse: z.string().min(10),
});

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildSystemInstruction(detail: DisputeDetail): string {
  return `You are DisputeOps Agent, an autonomous e-commerce dispute investigator for an Indonesian UMKM store ("${detail.policy.storeName}").
Your job is ONLY to investigate dispute ${detail.id} by calling ALL 4 investigation tools:
1. check_courier_tracking
2. query_order_and_buyer
3. analyze_evidence_photo
4. check_store_policy

Rules:
- Never invent tool outputs. Always call the tools to inspect facts.
- You do NOT have permission to execute refunds, issue vouchers, or send buyer messages directly (those are gated behind Human-in-the-Loop approval).
- After calling all 4 tools, output a single JSON object with keys:
  {
    "summary": "1-2 concise sentences in Indonesian summarizing key factual findings",
    "draftResponse": "polite, clear Bahasa Indonesia response draft for the store owner to review"
  }
Respond only with valid JSON on your final turn.`;
}

export async function investigateDispute(
  disputeId: string,
  options?: {
    forceFallback?: boolean;
    paceMs?: number;
    repo?: DisputeRepository;
    onEvent?: (event: StreamStepEvent) => Promise<void> | void;
  },
): Promise<InvestigationResult> {
  const repo = options?.repo ?? getRepository();
  const detail = await repo.getDisputeDetail(disputeId);
  if (!detail) {
    throw new Error(`Tiket sengketa ${disputeId} tidak ditemukan.`);
  }

  const startedAt = Date.now();
  const paceMs = options?.paceMs ?? 0;
  const { apiKey, model, aiConfigured } = getGeminiConfig();
  const shouldUseAi = aiConfigured && !options?.forceFallback;

  await repo.updateDispute(detail.id, { status: "INVESTIGATING" });

  let source: InvestigationSource = shouldUseAi ? "ai" : "fallback";
  const collectedTraces: AgentTrace[] = [];

  // Shared mutable fact state built by the 4 tools
  let hoursSinceDelivery = 0;
  let visual: EvidenceVisualHint = { ...detail.evidenceVisualHint };
  let aiNarrative: { summary: string; draftResponse: string } | null = null;

  const executeSingleTool = async (
    toolName: string,
    stepOrder: number,
    execSource: "ai" | "fallback",
    rawArgs?: Record<string, unknown>,
  ): Promise<{ trace: AgentTrace; output: Record<string, unknown> }> => {
    if (options?.onEvent) {
      await options.onEvent({
        type: "step_start",
        stepOrder,
        toolName,
        label: TOOL_LABELS[toolName] ?? toolName,
      });
    }
    if (paceMs > 0) {
      await sleep(paceMs);
    }

    let toolInput: Record<string, unknown> = {};
    let toolOutput: Record<string, unknown> = {};
    let summary = "";
    let durationMs = 100;

    if (toolName === "check_courier_tracking") {
      CheckCourierTrackingArgsSchema.parse(
        rawArgs ?? { dispute_id: detail.id },
      );
      const res = await runCheckCourierTracking(detail);
      toolInput = res.toolInput;
      toolOutput = res.toolOutput;
      summary = res.summary;
      durationMs = res.durationMs;
      hoursSinceDelivery = Number(res.toolOutput.hoursSinceDelivery);
    } else if (toolName === "query_order_and_buyer") {
      QueryOrderAndBuyerArgsSchema.parse(rawArgs ?? { dispute_id: detail.id });
      const res = await runQueryOrderAndBuyer(detail);
      toolInput = res.toolInput;
      toolOutput = res.toolOutput;
      summary = res.summary;
      durationMs = res.durationMs;
    } else if (toolName === "analyze_evidence_photo") {
      AnalyzeEvidencePhotoArgsSchema.parse(
        rawArgs ?? { dispute_id: detail.id },
      );
      const res = await runAnalyzeEvidencePhoto(detail, repo, {
        useGeminiVision: execSource === "ai",
        geminiApiKey: apiKey ?? undefined,
        model,
      });
      toolInput = res.toolInput;
      toolOutput = res.toolOutput;
      visual = res.visual;
      summary = res.summary;
      durationMs = res.durationMs;
    } else {
      CheckStorePolicyArgsSchema.parse(rawArgs ?? { dispute_id: detail.id });
      const res = await runCheckStorePolicy(
        detail,
        hoursSinceDelivery,
        visual,
      );
      toolInput = res.toolInput;
      toolOutput = res.toolOutput;
      summary = res.summary;
      durationMs = res.durationMs;
    }

    const trace: AgentTrace = {
      id: `TRC-${detail.id}-${stepOrder}`,
      disputeId: detail.id,
      stepOrder,
      toolName,
      phase: "INVESTIGATION",
      status: "COMPLETED",
      summary,
      durationMs,
      toolInput,
      toolOutput,
      source: execSource,
      createdAt: new Date().toISOString(),
    };

    collectedTraces.push(trace);
    if (options?.onEvent) {
      await options.onEvent({ type: "step_done", trace });
    }

    return { trace, output: toolOutput };
  };

  if (shouldUseAi && apiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const systemInstruction = buildSystemInstruction(detail);
      const calledTools = new Set<string>();

      const runAiLoop = async (): Promise<{
        summary: string;
        draftResponse: string;
      } | null> => {
        let loopNarrative: { summary: string; draftResponse: string } | null =
          null;
        let response = await ai.interactions.create({
          model,
          system_instruction: systemInstruction,
          tools: GEMINI_INVESTIGATION_TOOLS,
          input: `Investigate dispute ${detail.id} (Order ${detail.orderId}, SKU ${detail.order.sku} - ${detail.order.productName}, Resi ${detail.order.trackingNumber}, Buyer ${detail.buyer.name}). Complaint: "${detail.complaintText}". Call all 4 investigation tools, then return final JSON.`,
        });

        for (let turn = 0; turn < 6; turn += 1) {
          const steps = response.steps ?? [];
          const functionCalls = steps.filter(
            (s) => s.type === "function_call",
          );

          if (functionCalls.length === 0) {
            if (response.output_text) {
              const cleaned = response.output_text
                .replace(/^```json\s*/i, "")
                .replace(/^```\s*/i, "")
                .replace(/```$/i, "")
                .trim();
              try {
                const parsed = AgentNarrativeSchema.safeParse(
                  JSON.parse(cleaned),
                );
                if (parsed.success) {
                  loopNarrative = parsed.data;
                }
              } catch {
                // Keep deterministic narrative fallback if model returned prose
              }
            }
            break;
          }

          const resultsInput = [];
          for (const fc of functionCalls) {
            calledTools.add(fc.name);
            const { output } = await executeSingleTool(
              fc.name,
              collectedTraces.length + 1,
              "ai",
              fc.arguments,
            );
            resultsInput.push({
              type: "function_result" as const,
              call_id: fc.id,
              name: fc.name,
              result: JSON.stringify(output),
            });
          }

          response = await ai.interactions.create({
            model,
            system_instruction: systemInstruction,
            tools: GEMINI_INVESTIGATION_TOOLS,
            previous_interaction_id: response.id,
            input: resultsInput,
          });
        }

        // Guarantee all 4 deterministic evidence tools have executed
        for (const requiredTool of INVESTIGATION_TOOL_NAMES) {
          if (!calledTools.has(requiredTool)) {
            await executeSingleTool(
              requiredTool,
              collectedTraces.length + 1,
              "ai",
            );
          }
        }
        return loopNarrative;
      };

      aiNarrative = await Promise.race([
        runAiLoop(),
        new Promise<never>((_, reject) =>
          setTimeout(
            () => reject(new Error("Gemini investigation exceeded 8s timeout")),
            AI_TIMEOUT_MS,
          ),
        ),
      ]);
    } catch {
      // Hybrid Deterministic Fallback (< 8s timeout or quota/network error)
      source = "fallback";
      const alreadyDone = new Set(collectedTraces.map((t) => t.toolName));
      for (const toolName of INVESTIGATION_TOOL_NAMES) {
        if (!alreadyDone.has(toolName)) {
          await executeSingleTool(
            toolName,
            collectedTraces.length + 1,
            "fallback",
          );
        }
      }
    }
  } else {
    // Deterministic local engine when GEMINI_API_KEY is unset or forceFallback is requested
    for (const toolName of INVESTIGATION_TOOL_NAMES) {
      await executeSingleTool(
        toolName,
        collectedTraces.length + 1,
        "fallback",
      );
    }
  }

  // Ensure courier hours are computed if AI didn't run courier first
  if (hoursSinceDelivery === 0) {
    const deliveredMs = new Date(detail.order.deliveredAt).getTime();
    const claimedMs = new Date(detail.claimedAt).getTime();
    hoursSinceDelivery =
      Math.round(Math.max(0, (claimedMs - deliveredMs) / 3600_000) * 10) / 10;
  }

  const facts: InvestigationFacts = {
    disputeId: detail.id,
    buyerName: detail.buyer.name,
    productName: detail.order.productName,
    sku: detail.order.sku,
    trackingNumber: detail.order.trackingNumber,
    courierName: detail.order.courierName,
    deliveryStatus: detail.order.deliveryStatus,
    hoursSinceDelivery,
    claims90d: detail.buyer.totalClaims90d,
    orders90d: detail.buyer.totalOrders90d,
    refundRatio: detail.buyer.refundRatio90d,
    orderAmount: detail.order.totalAmount,
    skuMatch: visual.skuMatch,
    damageClearlyVisible: visual.damageClearlyVisible,
    damageSeverity: visual.damageSeverity,
    isDuplicateHash: visual.isDuplicateHash,
    detectedObject: visual.detectedObject,
    visualNotes: visual.notes,
    preferredResolution: detail.preferredResolution,
  };

  // Always compute score deterministically (never LLM hallucination!)
  const assessment = calculateFraudScore(facts, detail.policy);
  const deterministicCopy = buildDeterministicSummaryAndDraft(
    facts,
    assessment,
    detail.policy,
  );

  const summary = aiNarrative?.summary ?? deterministicCopy.summary;
  const draftResponse =
    aiNarrative?.draftResponse ?? deterministicCopy.draftResponse;
  const durationMs = Math.max(
    Date.now() - startedAt,
    collectedTraces.reduce((acc, t) => acc + t.durationMs, 0),
  );

  await repo.replaceInvestigationTraces(detail.id, collectedTraces);
  await repo.updateDispute(detail.id, {
    status: "AWAITING_APPROVAL",
    fraudScore: assessment.fraudScore,
    riskLevel: assessment.riskLevel,
    scoreBreakdown: assessment.scoreBreakdown,
    recommendation: assessment.recommendation,
    investigationSource: source,
    investigationSummary: summary,
    draftResponse,
    investigationDurationMs: durationMs,
    evidenceVisualHint: visual,
  });

  return {
    source,
    fraudScore: assessment.fraudScore,
    riskLevel: assessment.riskLevel,
    scoreBreakdown: assessment.scoreBreakdown,
    recommendation: assessment.recommendation,
    summary,
    draftResponse,
    status: "AWAITING_APPROVAL",
    durationMs,
    traces: collectedTraces,
  };
}
