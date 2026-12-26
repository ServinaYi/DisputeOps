import { NextResponse } from "next/server";
import { computePhotoHash, getRepository } from "@/lib/db/repository";
import { CreateSimulatedDisputeSchema } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const repo = getRepository();
  const data = await repo.listDisputes();
  return NextResponse.json(data);
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = CreateSimulatedDisputeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validasi input simulasi gagal.",
          issues: parsed.error.flatten(),
        },
        { status: 400 },
      );
    }

    const input = parsed.data;
    const repo = getRepository();
    const evidencePhotoHash = input.isDuplicateHash
      ? "sha256:dup-airfryer-9f1a7c4b0e21"
      : computePhotoHash(
          `${input.evidencePhotoUrl}:${input.sku}:${Date.now()}`,
        );

    const created = await repo.createSimulatedDispute({
      ...input,
      evidencePhotoHash,
    });

    return NextResponse.json({ dispute: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Gagal membuat tiket simulasi.",
      },
      { status: 500 },
    );
  }
}
