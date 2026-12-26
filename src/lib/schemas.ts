import { z } from "zod";
export {
  StorePolicyUpdateSchema,
  CreateSimulatedDisputeSchema,
  ResolveDisputeSchema,
} from "./types";

export const DecideDisputeSchema = z.object({
  decision: z.enum(["APPROVE", "MODIFY", "HOLD", "REJECT"]),
  finalAction: z
    .enum(["FULL_REFUND", "PARTIAL_VOUCHER", "RESHIP", "REJECT"])
    .optional(),
  modifiedAmount: z.coerce.number().int().min(0).max(100000000).optional(),
  draftResponse: z.string().trim().min(5).max(2000),
  notes: z.string().trim().max(500).optional(),
  actor: z.string().trim().min(2).max(80).default("Guest Demo Seller"),
});

export type DecideDisputeInput = z.infer<typeof DecideDisputeSchema>;
