import { NextResponse } from "next/server";
import { investigateDispute } from "@/lib/agent/orchestrator";
import { getRepository } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const repo = getRepository();
  const existing = await repo.getDisputeDetail(id);

  if (!existing) {
    return NextResponse.json(
      { error: `Tiket ${id} tidak ditemukan.` },
      { status: 404 },
    );
  }

  let forceFallback = false;
  try {
    const body = (await req.json().catch(() => ({}))) as {
      forceFallback?: boolean;
    };
    forceFallback = Boolean(body?.forceFallback);
  } catch {
    forceFallback = false;
  }

  const accept = req.headers.get("accept") || "";
  if (accept.includes("application/x-ndjson")) {
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        const send = (payload: unknown) => {
          controller.enqueue(
            encoder.encode(`${JSON.stringify(payload)}\n`),
          );
        };
        try {
          const result = await investigateDispute(existing.id, {
            forceFallback,
            paceMs: 260,
            repo,
            onEvent: async (ev) => {
              send(ev);
            },
          });
          send({ type: "complete", result });
        } catch (err) {
          send({
            type: "error",
            error:
              err instanceof Error
                ? err.message
                : "Investigasi agen mengalami kendala.",
          });
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
      },
    });
  }

  const result = await investigateDispute(existing.id, {
    forceFallback,
    repo,
  });

  return NextResponse.json({
    source: result.source,
    fraudScore: result.fraudScore,
    riskLevel: result.riskLevel,
    scoreBreakdown: result.scoreBreakdown,
    recommendation: result.recommendation,
    summary: result.summary,
    draftResponse: result.draftResponse,
    status: result.status,
    durationMs: result.durationMs,
    traces: result.traces,
  });
}
