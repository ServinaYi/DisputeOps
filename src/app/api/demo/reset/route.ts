import { NextResponse } from "next/server";
import { getRepository } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

export async function POST() {
  const repo = getRepository();
  const result = await repo.resetDemo();
  return NextResponse.json({
    ok: true,
    ...result,
  });
}
