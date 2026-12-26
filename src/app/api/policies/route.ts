import { NextResponse } from "next/server";
import { getRepository } from "@/lib/db/repository";
import { StorePolicyUpdateSchema } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const repo = getRepository();
  const policy = await repo.getPolicy();
  return NextResponse.json({ policy });
}

export async function PUT(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = StorePolicyUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validasi kebijakan toko gagal.",
        issues: parsed.error.flatten(),
      },
      { status: 400 },
    );
  }

  const repo = getRepository();
  const policy = await repo.updatePolicy(parsed.data);
  return NextResponse.json({ policy });
}
