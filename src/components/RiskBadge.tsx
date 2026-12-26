import React from "react";
import { formatRiskLabel, formatStatusLabel } from "@/lib/format";
import type { DisputeStatus, RiskLevel } from "@/lib/types";

export function RiskBadge({
  score,
  level,
}: {
  score: number | null;
  level: RiskLevel | null;
}) {
  if (score === null || level === null) {
    return (
      <span className="inline-flex items-center gap-2 rounded-full bg-[var(--band)] px-3 py-1 font-mono text-[13px] font-medium text-[var(--ink-2)]">
        Belum diuji
      </span>
    );
  }

  const label = formatRiskLabel(level);
  const colorVar =
    level === "HIGH"
      ? "var(--risk)"
      : level === "MEDIUM"
        ? "var(--caution)"
        : "var(--safe)";
  const bgVar =
    level === "HIGH"
      ? "var(--risk-bg)"
      : level === "MEDIUM"
        ? "var(--caution-bg)"
        : "var(--safe-bg)";

  return (
    <span
      className="tabular-nums inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[13px] font-semibold"
      style={{ backgroundColor: bgVar, color: colorVar }}
    >
      <span
        className="h-2 w-2 rounded-full"
        style={{ backgroundColor: colorVar }}
      />
      <span>
        {score} · {label}
      </span>
    </span>
  );
}

export function StatusBadge({ status }: { status: DisputeStatus }) {
  const label = formatStatusLabel(status);

  if (status === "AWAITING_APPROVAL") {
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-semibold"
        style={{
          backgroundColor: "var(--caution-bg)",
          color: "#8F5F0F",
        }}
      >
        <span
          className="h-2 w-2 rounded-full"
          style={{ backgroundColor: "var(--caution)" }}
        />
        <span>{label}</span>
      </span>
    );
  }

  if (status === "RESOLVED") {
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-semibold"
        style={{
          backgroundColor: "var(--safe-bg)",
          color: "var(--safe)",
        }}
      >
        <span
          className="h-2 w-2 rounded-full"
          style={{ backgroundColor: "var(--safe)" }}
        />
        <span>{label}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--band)] px-3 py-1 text-[13px] font-semibold text-[var(--ink-2)]">
      <span className="h-2 w-2 rounded-full bg-[var(--ink-2)]" />
      <span>{label}</span>
    </span>
  );
}
