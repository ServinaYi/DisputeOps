import { z } from "zod";

export type DisputeStatus =
  | "NEW"
  | "INVESTIGATING"
  | "AWAITING_APPROVAL"
  | "RESOLVED";

export type RiskLevel = "LOW" | "MEDIUM" | "HIGH";

export type RecommendationAction =
  | "FULL_REFUND"
  | "PARTIAL_VOUCHER"
  | "RESHIP"
  | "REJECT";

export type DecisionMode = "APPROVE" | "MODIFY" | "REJECT";

export type InvestigationSource = "ai" | "fallback";

export interface ScoreBreakdown {
  history: number; // W_hist: 0-40
  timing: number; // W_time: 0-20
  visual: number; // W_vis: 0-25
  value: number; // W_val: 0-15
}

export interface EvidenceVisualHint {
  detectedObject: string;
  skuMatch: boolean;
  damageClearlyVisible: boolean;
  damageSeverity: "CLEAR" | "AMBIGUOUS" | "NONE";
  isDuplicateHash: boolean;
  confidence: number;
  notes: string;
}

export interface StorePolicy {
  id: string;
  storeName: string;
  maxClaimHours: number;
  lowRiskMaxScore: number;
  mediumRiskMaxScore: number;
  anomalyValueThreshold: number;
  voucherCompensationPercent: number;
  requireUnboxingVideoOnHighRisk: boolean;
  updatedAt: string;
}

export interface Buyer {
  id: string;
  name: string;
  email: string;
  phone: string;
  totalOrders90d: number;
  totalClaims90d: number;
  refundRatio90d: number;
  accountAgeDays: number;
}

export interface Order {
  id: string;
  buyerId: string;
  sku: string;
  productName: string;
  unitPrice: number;
  quantity: number;
  totalAmount: number;
  courierName: string;
  trackingNumber: string;
  deliveryStatus: "DELIVERED" | "IN_TRANSIT" | "LOST";
  shippedAt: string;
  deliveredAt: string;
  expectedVisualDesc: string;
}

export interface Dispute {
  id: string;
  orderId: string;
  buyerId: string;
  complaintText: string;
  claimedAt: string;
  evidencePhotoUrl: string;
  evidencePhotoHash: string;
  evidenceVisualHint: EvidenceVisualHint;
  preferredResolution: "FULL_REFUND" | "RESHIP";
  status: DisputeStatus;
  fraudScore: number | null;
  riskLevel: RiskLevel | null;
  scoreBreakdown: ScoreBreakdown | null;
  recommendation: RecommendationAction | null;
  investigationSource: InvestigationSource | null;
  investigationSummary: string | null;
  draftResponse: string | null;
  investigationDurationMs: number | null;
  finalAction: RecommendationAction | null;
  finalAmount: number | null;
  savedAmount: number;
  resolutionRef: string | null;
  resolvedAt: string | null;
  createdAt: string;
}

export interface AgentTrace {
  id: string;
  disputeId: string;
  stepOrder: number;
  toolName: string;
  phase: "INVESTIGATION" | "EXECUTION";
  status: "COMPLETED" | "ERROR";
  summary: string;
  durationMs: number;
  toolInput: Record<string, unknown>;
  toolOutput: Record<string, unknown>;
  source: "ai" | "fallback" | "hitl";
  createdAt: string;
}

export interface AuditLog {
  id: string;
  disputeId: string;
  orderId: string;
  buyerName: string;
  sku: string;
  actor: string;
  decisionMode: DecisionMode;
  agentRecommendation: RecommendationAction;
  finalAction: RecommendationAction;
  disputeAmount: number;
  compensatedAmount: number;
  savedMarginAmount: number;
  fraudScore: number;
  responseSent: string;
  transactionRef: string;
  notes?: string | null;
  createdAt: string;
}

export interface DisputeWithRelations extends Dispute {
  buyer: Buyer;
  order: Order;
}

export interface DisputeDetail extends DisputeWithRelations {
  policy: StorePolicy;
  traces: AgentTrace[];
  auditLog: AuditLog | null;
}

export interface DashboardMetrics {
  savedAmountTotal: number;
  avgInvestigationMs: number;
  awaitingHitlCount: number;
  totalDisputes: number;
  resolvedCount: number;
}

export interface InvestigationFacts {
  disputeId: string;
  buyerName: string;
  productName: string;
  sku: string;
  trackingNumber: string;
  courierName: string;
  deliveryStatus: "DELIVERED" | "IN_TRANSIT" | "LOST";
  hoursSinceDelivery: number;
  claims90d: number;
  orders90d: number;
  refundRatio: number;
  orderAmount: number;
  skuMatch: boolean;
  damageClearlyVisible: boolean;
  damageSeverity: "CLEAR" | "AMBIGUOUS" | "NONE";
  isDuplicateHash: boolean;
  detectedObject: string;
  visualNotes: string;
  preferredResolution: "FULL_REFUND" | "RESHIP";
}

export interface FraudAssessment {
  fraudScore: number;
  riskLevel: RiskLevel;
  scoreBreakdown: ScoreBreakdown;
  recommendation: RecommendationAction;
}

export interface InvestigationResult {
  source: InvestigationSource;
  fraudScore: number;
  riskLevel: RiskLevel;
  scoreBreakdown: ScoreBreakdown;
  recommendation: RecommendationAction;
  summary: string;
  draftResponse: string;
  status: "AWAITING_APPROVAL";
  durationMs: number;
  traces: AgentTrace[];
}

export interface DisputeOpsStore {
  policy: StorePolicy;
  buyers: Buyer[];
  orders: Order[];
  disputes: Dispute[];
  traces: AgentTrace[];
  auditLogs: AuditLog[];
}

// ============================================================================
// Zod Validation Schemas
// ============================================================================

export const StorePolicyUpdateSchema = z
  .object({
    storeName: z.string().trim().min(2).max(100),
    maxClaimHours: z.coerce.number().int().min(1).max(720),
    lowRiskMaxScore: z.coerce.number().int().min(5).max(80),
    mediumRiskMaxScore: z.coerce.number().int().min(10).max(95),
    anomalyValueThreshold: z.coerce.number().int().min(50000).max(100000000),
    voucherCompensationPercent: z.coerce.number().int().min(5).max(100),
    requireUnboxingVideoOnHighRisk: z.boolean(),
  })
  .refine((data) => data.lowRiskMaxScore < data.mediumRiskMaxScore, {
    message: "Ambang skor rendah harus lebih kecil dari ambang skor sedang.",
    path: ["mediumRiskMaxScore"],
  });

export const CreateSimulatedDisputeSchema = z.object({
  buyerName: z.string().trim().min(2).max(80),
  buyerClaims90d: z.coerce.number().int().min(0).max(50),
  buyerOrders90d: z.coerce.number().int().min(1).max(500),
  productName: z.string().trim().min(2).max(120),
  sku: z.string().trim().min(2).max(40),
  orderAmount: z.coerce.number().int().min(10000).max(100000000),
  courierName: z.string().trim().min(2).max(40),
  trackingNumber: z.string().trim().min(4).max(40),
  hoursSinceDelivery: z.coerce.number().min(0.5).max(720),
  complaintText: z.string().trim().min(5).max(1000),
  preferredResolution: z.enum(["FULL_REFUND", "RESHIP"]).default("FULL_REFUND"),
  evidencePhotoUrl: z.string().trim().min(1),
  skuMatch: z.boolean().default(true),
  damageClearlyVisible: z.boolean().default(true),
  damageSeverity: z.enum(["CLEAR", "AMBIGUOUS", "NONE"]).default("CLEAR"),
  isDuplicateHash: z.boolean().default(false),
  detectedObject: z.string().trim().max(120).optional(),
});

export const ResolveDisputeSchema = z.object({
  decisionMode: z.enum(["APPROVE", "MODIFY", "REJECT"]),
  finalAction: z.enum(["FULL_REFUND", "PARTIAL_VOUCHER", "RESHIP", "REJECT"]),
  modifiedAmount: z.coerce.number().int().min(0).max(100000000).optional(),
  draftResponse: z.string().trim().min(5).max(2000),
  notes: z.string().trim().max(500).optional(),
  actor: z.string().trim().min(2).max(80).default("Guest Demo Seller"),
});
