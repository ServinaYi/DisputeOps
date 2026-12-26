import type {
  DisputeStatus,
  RecommendationAction,
  RiskLevel,
} from "./types";

export function formatRupiah(amount: number): string {
  return `Rp ${Math.round(amount).toLocaleString("id-ID")}`;
}

export function formatDurationSeconds(ms: number): string {
  const sec = (ms / 1000).toFixed(1).replace(".", ",");
  return `${sec} detik`;
}

export function formatLatencyNumber(ms: number): string {
  return Math.round(ms).toLocaleString("id-ID");
}

export function formatTimestampId(iso: string | null): string {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const datePart = d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  });
  const timePart = d
    .toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "Asia/Jakarta",
    })
    .replace(":", ".");
  return `${datePart}, ${timePart} WIB`;
}

export function formatActionLabel(
  action: RecommendationAction | null,
): string {
  switch (action) {
    case "FULL_REFUND":
      return "Full Refund";
    case "PARTIAL_VOUCHER":
      return "Partial Voucher";
    case "RESHIP":
      return "Reship — Kirim Ulang";
    case "REJECT":
      return "Reject — Tolak Klaim";
    default:
      return "Menunggu Analisis";
  }
}

export function formatStatusLabel(status: DisputeStatus): string {
  switch (status) {
    case "NEW":
      return "Baru";
    case "INVESTIGATING":
      return "Sedang Diinvestigasi";
    case "AWAITING_APPROVAL":
      return "Menunggu Persetujuan";
    case "RESOLVED":
      return "Selesai";
  }
}

export function formatRiskLabel(level: RiskLevel | null): string {
  switch (level) {
    case "LOW":
      return "RENDAH";
    case "MEDIUM":
      return "SEDANG";
    case "HIGH":
      return "TINGGI";
    default:
      return "BELUM DIUJI";
  }
}

export function formatRiskContextLabel(level: RiskLevel | null): string {
  switch (level) {
    case "LOW":
      return "RENDAH · Klaim Valid";
    case "MEDIUM":
      return "SEDANG · Rekomendasi Voucher";
    case "HIGH":
      return "TINGGI · Indikasi Fraud";
    default:
      return "BELUM DIINVESTIGASI";
  }
}

export function shortBuyerName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length <= 1) return fullName;
  return `${parts[0]} ${parts[1][0].toUpperCase()}.`;
}
