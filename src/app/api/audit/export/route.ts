import { getRepository } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

function csvCell(val: string | number | null | undefined): string {
  const str = String(val ?? "");
  const escaped = str.replace(/"/g, '""');
  return `"${escaped}"`;
}

export async function GET() {
  const repo = getRepository();
  const logs = await repo.listAuditLogs();

  const headers = [
    "Audit ID",
    "Dispute ID",
    "Order ID",
    "Pembeli",
    "SKU",
    "Actor",
    "Decision Mode",
    "Agent Recommendation",
    "Final Action",
    "Fraud Score",
    "Nilai Sengketa (IDR)",
    "Kompensasi (IDR)",
    "Dana Terselamatkan (IDR)",
    "Ref Transaksi",
    "Pesan Terkirim",
    "Waktu Keputusan",
  ];

  const rows = logs.map((l) =>
    [
      l.id,
      l.disputeId,
      l.orderId,
      l.buyerName,
      l.sku,
      l.actor,
      l.decisionMode,
      l.agentRecommendation,
      l.finalAction,
      l.fraudScore,
      l.disputeAmount,
      l.compensatedAmount,
      l.savedMarginAmount,
      l.transactionRef,
      l.responseSent,
      l.createdAt,
    ]
      .map(csvCell)
      .join(","),
  );

  // UTF-8 BOM for clean Excel opening on Windows
  const csvBody = "\uFEFF" + [headers.map(csvCell).join(","), ...rows].join("\r\n");

  return new Response(csvBody, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="disputeops-audit-trail.csv"',
    },
  });
}
