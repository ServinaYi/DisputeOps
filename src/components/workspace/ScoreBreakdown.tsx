"use client";

import React from "react";
import type {
  DisputeDetail,
  ScoreBreakdown as ScoreBreakdownType,
} from "@/lib/types";

export interface ScoreBreakdownProps {
  breakdown: ScoreBreakdownType | null;
  totalScore: number | null;
  detail: DisputeDetail;
}

export function ScoreBreakdown({
  breakdown,
  totalScore,
  detail,
}: ScoreBreakdownProps) {
  const revealed = breakdown !== null && totalScore !== null;
  const pctRatio = Math.round(detail.buyer.refundRatio90d * 100);

  const deliveredMs = new Date(detail.order.deliveredAt).getTime();
  const claimedMs = new Date(detail.claimedAt).getTime();
  const elapsedHours = Math.max(
    0,
    Math.round(((claimedMs - deliveredMs) / 3600_000) * 10) / 10,
  );

  const factors = [
    {
      name: "Riwayat klaim berulang pembeli",
      note: revealed
        ? `${detail.buyer.totalClaims90d} klaim dalam 90 hari (rasio ${pctRatio}%)`
        : "Menunggu hasil eksekusi alat agen",
      pts: breakdown?.history ?? 0,
      toneClass:
        (breakdown?.history ?? 0) >= 35
          ? "bg-[var(--risk-bg)] text-[var(--risk)]"
          : (breakdown?.history ?? 0) >= 15
            ? "bg-[var(--caution-bg)] text-[#8F5F0F]"
            : "bg-[var(--safe-bg)] text-[var(--safe)]",
    },
    {
      name: "Selisih waktu klaim & garansi",
      note: revealed
        ? `Klaim diajukan ${elapsedHours} jam setelah status Delivered`
        : "Menunggu hasil eksekusi alat agen",
      pts: breakdown?.timing ?? 0,
      toneClass:
        (breakdown?.timing ?? 0) >= 20
          ? "bg-[var(--risk-bg)] text-[var(--risk)]"
          : (breakdown?.timing ?? 0) >= 10
            ? "bg-[var(--caution-bg)] text-[#8F5F0F]"
            : "bg-[var(--safe-bg)] text-[var(--safe)]",
    },
    {
      name: "Kecocokan bukti foto & hash",
      note: revealed
        ? detail.evidenceVisualHint.notes
        : "Menunggu hasil eksekusi alat agen",
      pts: breakdown?.visual ?? 0,
      toneClass:
        (breakdown?.visual ?? 0) >= 20
          ? "bg-[var(--risk-bg)] text-[var(--risk)]"
          : (breakdown?.visual ?? 0) >= 10
            ? "bg-[var(--caution-bg)] text-[#8F5F0F]"
            : "bg-[var(--safe-bg)] text-[var(--safe)]",
    },
    {
      name: "Anomali nilai transaksi",
      note: revealed
        ? `Nilai pesanan Rp ${detail.order.totalAmount.toLocaleString("id-ID")} vs ambang Rp ${detail.policy.anomalyValueThreshold.toLocaleString("id-ID")}`
        : "Menunggu hasil eksekusi alat agen",
      pts: breakdown?.value ?? 0,
      toneClass:
        (breakdown?.value ?? 0) >= 15
          ? "bg-[var(--risk-bg)] text-[var(--risk)]"
          : (breakdown?.value ?? 0) >= 10
            ? "bg-[var(--caution-bg)] text-[#8F5F0F]"
            : "bg-[var(--safe-bg)] text-[var(--safe)]",
    },
  ];

  return (
    <article className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-display text-[19px] font-bold tracking-[-0.015em] text-[var(--ink)]">
          Rincian pembentuk skor
        </h2>
        <span className="text-[13.5px] text-[var(--ink-2)]">
          Kalkulasi deterministik
        </span>
      </div>

      <div className="flex flex-col">
        {factors.map((f, idx) => (
          <div
            key={f.name}
            className={`flex items-center justify-between gap-4 py-3 ${
              idx < factors.length - 1
                ? "border-b border-[var(--border)]"
                : "pb-0"
            }`}
          >
            <div className="min-w-0">
              <div className="text-[14.5px] font-medium text-[var(--ink)]">
                {f.name}
              </div>
              <div className="mt-0.5 text-[13px] text-[var(--ink-2)]">
                {f.note}
              </div>
            </div>
            <span
              className={`tabular-nums shrink-0 rounded-[8px] px-2.5 py-1 font-mono text-[13.5px] font-medium ${
                revealed
                  ? f.toneClass
                  : "bg-[var(--band)] text-[var(--ink)]"
              }`}
            >
              {revealed ? `+${f.pts}` : "—"}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-3.5 flex items-center justify-between border-t border-[var(--ink)] pt-3.5 text-[15px] font-bold text-[var(--ink)]">
        <span>Total skor risiko</span>
        <span className="tabular-nums font-mono">
          {revealed ? `${totalScore} / 100` : "0 / 100"}
        </span>
      </div>
    </article>
  );
}
