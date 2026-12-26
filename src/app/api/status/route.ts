import { NextResponse } from "next/server";
import { getGeminiConfig } from "@/lib/agent/orchestrator";
import { getRepository } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

export async function GET() {
  const { aiConfigured, model } = getGeminiConfig();
  const repo = getRepository();

  return NextResponse.json({
    aiConfigured,
    model,
    storageMode: repo.mode,
  });
}
