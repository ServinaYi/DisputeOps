import { getRepository } from "../src/lib/db/repository";

async function main() {
  const repo = getRepository();
  console.log(`[db:seed] Seeding DisputeOps Agent (${repo.mode} mode)...`);
  const { disputes, metrics } = await repo.resetDemo();
  console.log(
    `[db:seed] Seeded ${disputes.length} disputes. Saved total: Rp ${metrics.savedAmountTotal.toLocaleString("id-ID")}, Awaiting HITL: ${metrics.awaitingHitlCount}.`,
  );
}

main().catch((err) => {
  console.error("[db:seed] Failed:", err);
  process.exit(1);
});
