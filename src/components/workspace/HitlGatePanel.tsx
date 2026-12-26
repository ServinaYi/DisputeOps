"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Lock } from "lucide-react";
import { formatRupiah } from "@/lib/format";
import type { DisputeDetail, RecommendationAction } from "@/lib/types";

export interface HitlGatePanelProps {
  detail: DisputeDetail;
  draftResponse: string;
  onChangeDraft: (val: string) => void;
  isInvestigating: boolean;
  isSubmitting: boolean;
  onDecide: (payload: {
    decision: "APPROVE" | "MODIFY" | "HOLD" | "REJECT";
    finalAction?: RecommendationAction;
    modifiedAmount?: number;
    notes?: string;
  }) => Promise<void>;
}

function getApproveLabel(
  action: RecommendationAction | null,
  orderAmount: number,
  voucherPercent: number,
): string {
  switch (action) {
    case "REJECT":
      return "Tolak klaim & kirim bukti";
    case "FULL_REFUND":
      return `Cairkan refund ${formatRupiah(orderAmount)}`;
    case "PARTIAL_VOUCHER":
      return `Kirim voucher ${formatRupiah(
        Math.round(orderAmount * (voucherPercent / 100)),
      )}`;
    case "RESHIP":
      return "Kirim ulang barang baru";
    default:
      return "Setujui rekomendasi";
  }
}

function getRecBadge(action: RecommendationAction | null, orderAmount: number, voucherPercent: number) {
  switch (action) {
    case "REJECT":
      return {
        text: "Rekomendasi: Tolak klaim (indikasi fraud)",
        cls: "bg-[var(--risk-bg)] text-[var(--risk)]",
      };
    case "FULL_REFUND":
      return {
        text: `Rekomendasi: Cairkan refund penuh ${formatRupiah(orderAmount)}`,
        cls: "bg-[var(--safe-bg)] text-[var(--safe)]",
      };
    case "PARTIAL_VOUCHER":
      return {
        text: `Rekomendasi: Kirim voucher kompensasi ${voucherPercent}%`,
        cls: "bg-[var(--caution-bg)] text-[#8F5F0F]",
      };
    case "RESHIP":
      return {
        text: "Rekomendasi: Kirim ulang unit pengganti",
        cls: "bg-[var(--safe-bg)] text-[var(--safe)]",
      };
    default:
      return {
        text: "Rekomendasi agen",
        cls: "bg-[var(--band)] text-[var(--ink)]",
      };
  }
}

export function HitlGatePanel({
  detail,
  draftResponse,
  onChangeDraft,
  isInvestigating,
  isSubmitting,
  onDecide,
}: HitlGatePanelProps) {
  const [modifyOpen, setModifyOpen] = useState(false);
  const [selectedAction, setSelectedAction] = useState<RecommendationAction>(
    detail.recommendation ?? "REJECT",
  );
  const [modifiedAmount, setModifiedAmount] = useState<number>(
    detail.recommendation === "PARTIAL_VOUCHER"
      ? Math.round(
          detail.order.totalAmount *
            (detail.policy.voucherCompensationPercent / 100),
        )
      : detail.recommendation === "REJECT"
        ? 0
        : detail.order.totalAmount,
  );

  const isLocked =
    detail.status === "NEW" ||
    detail.status === "INVESTIGATING" ||
    isInvestigating;
  const isResolved = detail.status === "RESOLVED";

  const resolvedTimeStr = detail.resolvedAt
    ? `${new Date(detail.resolvedAt)
        .toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
          timeZone: "Asia/Jakarta",
        })
        .replace(":", ".")} WIB`
    : "";

  const recBadge = getRecBadge(
    detail.recommendation,
    detail.order.totalAmount,
    detail.policy.voucherCompensationPercent,
  );

  return (
    <article className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-display text-[19px] font-bold tracking-[-0.015em] text-[var(--ink)]">
          Gerbang kendali manusia (HITL)
        </h2>
        <span className="font-mono text-[13px] text-[var(--ink-2)]">
          {isLocked
            ? "Terkunci"
            : isResolved
              ? "Terotorisasi"
              : "Menunggu persetujuan"}
        </span>
      </div>

      {isLocked ? (
        <div className="flex flex-col items-center gap-2.5 rounded-[12px] border border-dashed border-[var(--border)] bg-[var(--bg)] px-5 py-7 text-center text-[var(--ink-2)]">
          <Lock className="h-6 w-6 stroke-[1.75]" />
          <p className="m-0 max-w-[34ch] text-[14px]">
            Aksi eksternal terkunci sebelum investigasi selesai dan kamu
            setujui.
          </p>
        </div>
      ) : (
        <div className="anim-fade-slide flex flex-col gap-4">
          <div
            className={`inline-flex w-fit items-center gap-2 rounded-[8px] px-3 py-1.5 text-[13.5px] font-semibold ${recBadge.cls}`}
          >
            {recBadge.text}
          </div>

          {detail.investigationSummary ? (
            <p className="m-0 text-[14.5px] leading-[1.55] text-[var(--ink)]">
              {detail.investigationSummary}
            </p>
          ) : null}

          <div>
            <label
              htmlFor="draftReply"
              className="mb-1.5 block text-[13.5px] font-semibold text-[var(--ink)]"
            >
              Draf balasan ke pembeli (dapat disunting)
            </label>
            <textarea
              id="draftReply"
              disabled={isResolved}
              value={draftResponse}
              onChange={(e) => onChangeDraft(e.target.value)}
              className="min-h-[98px] w-full resize-y rounded-[10px] border border-[var(--border)] bg-[var(--surface)] p-3 text-[14px] leading-[1.5] text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none disabled:bg-[var(--bg)] disabled:text-[var(--ink-2)]"
            />
          </div>

          {/* Inline Modify Drawer */}
          {!isResolved && modifyOpen ? (
            <div className="flex flex-col gap-3 rounded-[12px] border border-[var(--border)] bg-[var(--bg)] p-3.5">
              <div>
                <label
                  htmlFor="overrideAction"
                  className="mb-1.5 block text-[13.5px] font-semibold text-[var(--ink)]"
                >
                  Ubah jenis keputusan
                </label>
                <select
                  id="overrideAction"
                  value={selectedAction}
                  onChange={(e) => {
                    const next = e.target.value as RecommendationAction;
                    setSelectedAction(next);
                    if (next === "REJECT") setModifiedAmount(0);
                    else if (next === "PARTIAL_VOUCHER") {
                      setModifiedAmount(
                        Math.round(
                          detail.order.totalAmount *
                            (detail.policy.voucherCompensationPercent / 100),
                        ),
                      );
                    } else setModifiedAmount(detail.order.totalAmount);
                  }}
                  className="h-[42px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-3 text-[14px] text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
                >
                  <option value="REJECT">Tolak klaim &amp; kirim bukti</option>
                  <option value="FULL_REFUND">Cairkan refund penuh</option>
                  <option value="PARTIAL_VOUCHER">
                    Kirim voucher kompensasi
                  </option>
                  <option value="RESHIP">Kirim ulang barang baru</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="overrideNominal"
                  className="mb-1.5 block text-[13.5px] font-semibold text-[var(--ink)]"
                >
                  Nominal kompensasi / refund (Rp)
                </label>
                <input
                  id="overrideNominal"
                  type="number"
                  min={0}
                  step={1000}
                  value={modifiedAmount}
                  onChange={(e) => setModifiedAmount(Number(e.target.value))}
                  className="tabular-nums h-[42px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-3 font-mono text-[14px] text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
                />
              </div>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={async () => {
                  await onDecide({
                    decision: "MODIFY",
                    finalAction: selectedAction,
                    modifiedAmount,
                  });
                  setModifyOpen(false);
                }}
                className="inline-flex h-[46px] w-full items-center justify-center rounded-full bg-[var(--ink)] px-5 text-[14.5px] font-semibold text-[var(--on-ink)] transition hover:bg-[var(--ink-hover)] active:scale-[0.97] disabled:opacity-70"
              >
                Konfirmasi perubahan &amp; eksekusi
              </button>
            </div>
          ) : null}

          {/* Action Buttons */}
          {!isResolved ? (
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() =>
                  onDecide({
                    decision: "APPROVE",
                    finalAction: detail.recommendation ?? "REJECT",
                  })
                }
                className="inline-flex h-[46px] w-full items-center justify-center rounded-full bg-[var(--ink)] px-5 text-[14.5px] font-semibold text-[var(--on-ink)] transition hover:bg-[var(--ink-hover)] active:scale-[0.97] disabled:opacity-70"
              >
                {isSubmitting
                  ? "Mengeksekusi…"
                  : getApproveLabel(
                      detail.recommendation,
                      detail.order.totalAmount,
                      detail.policy.voucherCompensationPercent,
                    )}
              </button>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setModifyOpen((v) => !v)}
                className="inline-flex h-11 w-full items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 text-[14px] font-semibold text-[var(--ink)] transition hover:border-[var(--ink-2)] hover:bg-[var(--bg)] active:scale-[0.97]"
              >
                Ubah keputusan
              </button>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => onDecide({ decision: "HOLD" })}
                className="inline-flex h-10 w-full items-center justify-center rounded-full px-4 text-[13.5px] font-medium text-[var(--ink-2)] transition hover:bg-[var(--band)] hover:text-[var(--ink)]"
              >
                Tahan untuk tinjauan manual
              </button>
            </div>
          ) : (
            /* Rubber-Stamp Confirmation Box */
            <div className="space-y-3">
              <div className="anim-stamp rounded-[10px] border-2 border-[var(--safe)] bg-[var(--safe-bg)] px-3.5 py-3 text-center font-mono text-[13.5px] font-medium tracking-[0.04em] text-[var(--safe)]">
                TEROTORISASI · {resolvedTimeStr}
              </div>
              <div className="flex items-center justify-between text-[13px] text-[var(--ink-2)]">
                <span className="font-mono">Ref: {detail.resolutionRef}</span>
                <Link
                  href="/audit"
                  className="font-semibold text-[var(--ink)] hover:underline"
                >
                  Lihat log audit
                </Link>
              </div>
            </div>
          )}
        </div>
      )}
    </article>
  );
}
