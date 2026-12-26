import { NextResponse } from "next/server";
import { getRepository } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const repo = getRepository();
  const detail = await repo.getDisputeDetail(id);

  if (!detail) {
    return NextResponse.json(
      { error: `Tiket ${id} tidak ditemukan.` },
      { status: 404 },
    );
  }

  return NextResponse.json({ dispute: detail });
}
