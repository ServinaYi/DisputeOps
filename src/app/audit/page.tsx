"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import { Download, ChevronDown, Check, Copy } from "lucide-react";
import { AnimatedNumber } from "@/components/AnimatedNumber";
import { PerisaiMata } from "@/components/stage/PerisaiMata";
import {
  formatActionLabel,
  formatRupiah,
  formatTimestampId,
} from "@/lib/format";
import { DUR, EASE_OUT, SPRING_SNAP } from "@/lib/motion";
import { useDisputeStore } from "@/store/useDisputeStore";
import type { AuditLog } from "@/lib/types";

interface AuditSummary {
  totalEntries: number;
  totalSaved: number;
  totalCompensated: number;
  overrideCount: number;
}

const MODE_TABS = [
  { key: "ALL", label: "Semua" },
  { key: "APPROVE", label: "APPROVE" },
  { key: "MODIFY", label: "MODIFY" },
  { key: "REJECT", label: "REJECT" },
] as const;

export default function AuditPage() {
  const reducedMotion = useDisputeStore((s) => s.reducedMotion);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [summary, setSummary] = useState<AuditSummary>({
    totalEntries: 0,
    totalSaved: 0,
    totalCompensated: 0,
    overrideCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [modeFilter, setModeFilter] = useState<string>("ALL");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadAudit = useCallback(async () => {
    try {
      const res = await fetch("/api/audit", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        logs: AuditLog[];
        summary: AuditSummary;
      };
      setLogs(data.logs);
      setSummary(data.summary);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAudit();
    const onUpdated = () => loadAudit();
    window.addEventListener("disputeops:updated", onUpdated);
    return () => window.removeEventListener("disputeops:updated", onUpdated);
  }, [loadAudit]);

  const filteredLogs = useMemo(() => {
    if (modeFilter === "ALL") return logs;
    return logs.filter((l) => l.decisionMode === modeFilter);
  }, [logs, modeFilter]);

  const buildWebhookPayload = (log: AuditLog) => ({
    event:
      log.finalAction === "FULL_REFUND"
        ? "refund.succeeded"
        : log.finalAction === "PARTIAL_VOUCHER"
          ? "voucher.issued"
          : log.finalAction === "RESHIP"
            ? "reship.queued"
            : "dispute.rejected",
    transaction_ref: log.transactionRef,
    dispute_id: log.disputeId,
    order_id: log.orderId,
    decision_mode: log.decisionMode,
    agent_recommendation: log.agentRecommendation,
    final_action: log.finalAction,
    compensated_idr: log.compensatedAmount,
    saved_margin_idr: log.savedMarginAmount,
    actor: log.actor,
    recorded_at: log.createdAt,
  });

  const exportCsvBlob = () => {
    const csvCell = (val: string | number | null | undefined) =>
      `"${String(val ?? "").replace(/"/g, '""')}"`;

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
      "Waktu",
    ];
    const rows = filteredLogs.map((l) =>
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
        l.createdAt,
      ]
        .map(csvCell)
        .join(","),
    );
    const content =
      "\uFEFF" + [headers.map(csvCell).join(","), ...rows].join("\r\n");
    const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "disputeops-audit-trail.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const copyPayload = async (log: AuditLog) => {
    try {
      await navigator.clipboard.writeText(
        JSON.stringify(buildWebhookPayload(log), null, 2),
      );
      setCopiedId(log.id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="space-y-8">
      {/* Kepala Halaman (8 + 4) */}
      <div className="grid grid-cols-1 items-end gap-4 lg:grid-cols-12 lg:gap-6">
        <div className="lg:col-span-8">
          <h1 className="text-balance font-display text-[26px] font-bold leading-[1.15] tracking-[-0.025em] text-[var(--ink)] md:text-[34px]">
            Log Audit Keputusan
          </h1>
          <p className="mt-2 max-w-[64ch] text-[15px] leading-[1.55] text-[var(--ink-2)]">
            Rekam jejak kronologis keputusan manusia, perbandingan terhadap
            rekomendasi agen, dan payload webhook simulasi.
          </p>
        </div>

        <div className="flex lg:col-span-4 lg:justify-end">
          <button
            type="button"
            onClick={exportCsvBlob}
            className="inline-flex h-[46px] items-center gap-2 rounded-full bg-[var(--ink)] px-5 text-[14px] font-semibold text-[var(--on-ink)] transition hover:bg-[var(--ink-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2"
          >
            <Download className="h-4 w-4 stroke-[2]" />
            <span>Ekspor CSV</span>
          </button>
        </div>
      </div>

      {/* Ringkasan Metrik */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
        <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-5">
          <span className="text-[14px] font-semibold text-[var(--ink-2)]">
            Total keputusan
          </span>
          <p className="mt-2 font-display text-[26px] font-bold leading-[1.05] text-[var(--ink)] md:text-[32px]">
            <AnimatedNumber value={summary.totalEntries} />
          </p>
        </div>
        <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-5">
          <span className="text-[14px] font-semibold text-[var(--ink-2)]">
            Margin terselamatkan
          </span>
          <p
            className="mt-2 font-display text-[26px] font-bold leading-[1.05] md:text-[32px]"
            style={{ color: "var(--safe)" }}
          >
            <AnimatedNumber
              value={summary.totalSaved}
              formatter={(n) => formatRupiah(n)}
            />
          </p>
        </div>
        <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-5">
          <span className="text-[14px] font-semibold text-[var(--ink-2)]">
            Kompensasi
          </span>
          <p className="mt-2 font-display text-[26px] font-bold leading-[1.05] text-[var(--ink)] md:text-[32px]">
            <AnimatedNumber
              value={summary.totalCompensated}
              formatter={(n) => formatRupiah(n)}
            />
          </p>
        </div>
        <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-5">
          <span className="text-[14px] font-semibold text-[var(--ink-2)]">
            Override manusia
          </span>
          <p
            className="mt-2 font-display text-[26px] font-bold leading-[1.05] md:text-[32px]"
            style={{ color: "#8F5F0F" }}
          >
            <AnimatedNumber value={summary.overrideCount} />
          </p>
        </div>
      </section>

      {/* Tabel Audit (12 kolom) */}
      <section className="overflow-hidden rounded-[16px] border border-[var(--border)] bg-[var(--surface)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] p-4 lg:px-6">
          <div
            role="tablist"
            aria-label="Filter mode keputusan"
            className="flex flex-wrap items-center gap-1 rounded-full bg-[var(--band)] p-1"
          >
            {MODE_TABS.map((tab) => {
              const active = modeFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setModeFilter(tab.key)}
                  className={`relative h-9 rounded-full px-3.5 text-[14px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] ${
                    active
                      ? "font-semibold text-[var(--ink)]"
                      : "font-medium text-[var(--ink-2)] hover:text-[var(--ink)]"
                  }`}
                >
                  {active ? (
                    <motion.span
                      layoutId="audit-tab-v2"
                      transition={SPRING_SNAP}
                      className="pill-active-shadow absolute inset-0 rounded-full bg-[var(--surface)]"
                    />
                  ) : null}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
          <span className="tabular-nums font-mono text-[13px] text-[var(--ink-2)]">
            {filteredLogs.length} entri
          </span>
        </div>

        <div className="table-scroll overflow-x-auto">
          <table className="w-full border-collapse text-left text-[15px]">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--band)] text-[14px] font-semibold text-[var(--ink-2)]">
                <th className="px-6 py-3.5">Tiket &amp; Ref</th>
                <th className="px-4 py-3.5">Pembeli</th>
                <th className="px-4 py-3.5">Keputusan &amp; Selisih</th>
                <th className="px-4 py-3.5 text-right">Skor</th>
                <th className="px-4 py-3.5 text-right">Kompensasi</th>
                <th className="px-4 py-3.5 text-right">Terselamatkan</th>
                <th className="px-4 py-3.5">Waktu</th>
                <th className="px-6 py-3.5 text-right">Payload</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {loading ? (
                Array.from({ length: 3 }).map((_, idx) => (
                  <tr key={idx}>
                    <td colSpan={8} className="px-6 py-4">
                      <div className="h-6 w-full rounded-full bg-[var(--band)]" />
                    </td>
                  </tr>
                ))
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center">
                      <PerisaiMata
                        state="idle"
                        tone="neutral"
                        reducedMotion={reducedMotion}
                        width={96}
                        height={114}
                      />
                      <p className="mt-4 text-[15px] font-semibold text-[var(--ink)]">
                        Belum ada keputusan pada filter ini.
                      </p>
                      <button
                        type="button"
                        onClick={() => setModeFilter("ALL")}
                        className="mt-4 h-11 rounded-full border border-[var(--border)] bg-[var(--surface)] px-5 text-[14px] font-semibold text-[var(--ink)]"
                      >
                        Reset filter
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => {
                  const isOpen = expandedId === log.id;
                  const isOverridden =
                    log.agentRecommendation !== log.finalAction;

                  return (
                    <React.Fragment key={log.id}>
                      <tr className="hover:bg-[var(--bg)]">
                        <td className="whitespace-nowrap px-6 py-4 font-mono text-[13px]">
                          <div className="font-semibold text-[var(--ink)]">
                            #{log.disputeId}
                          </div>
                          <div className="text-[var(--ink-2)]">
                            {log.transactionRef}
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="font-semibold text-[var(--ink)]">
                            {log.buyerName}
                          </div>
                          <div className="font-mono text-[13px] text-[var(--ink-2)]">
                            {log.sku}
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="font-semibold text-[var(--ink)]">
                            {log.decisionMode} ·{" "}
                            {formatActionLabel(log.finalAction)}
                          </div>
                          <div
                            className="text-[13px]"
                            style={{
                              color: isOverridden ? "#8F5F0F" : "var(--ink-2)",
                            }}
                          >
                            {isOverridden
                              ? `Override: ${log.agentRecommendation} → ${log.finalAction}`
                              : "Sesuai rekomendasi agen"}
                          </div>
                        </td>
                        <td className="tabular-nums whitespace-nowrap px-4 py-4 text-right font-mono text-[13px] font-medium text-[var(--ink)]">
                          {log.fraudScore}
                        </td>
                        <td className="tabular-nums whitespace-nowrap px-4 py-4 text-right font-mono text-[13px] text-[var(--ink)]">
                          {formatRupiah(log.compensatedAmount)}
                        </td>
                        <td
                          className="tabular-nums whitespace-nowrap px-4 py-4 text-right font-mono text-[13px] font-semibold"
                          style={{ color: "var(--safe)" }}
                        >
                          {formatRupiah(log.savedMarginAmount)}
                        </td>
                        <td className="tabular-nums whitespace-nowrap px-4 py-4 text-[14px] text-[var(--ink-2)]">
                          {formatTimestampId(log.createdAt)}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedId(isOpen ? null : log.id)
                            }
                            aria-expanded={isOpen}
                            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 text-[14px] font-semibold text-[var(--ink)] hover:border-[var(--ink-2)]"
                          >
                            <span>Detail</span>
                            <ChevronDown
                              className={`h-4 w-4 transition-transform ${
                                isOpen ? "rotate-180" : ""
                              }`}
                            />
                          </button>
                        </td>
                      </tr>
                      {isOpen ? (
                        <tr className="bg-[var(--band)]">
                          <td colSpan={8} className="px-6 py-5">
                            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                              <div className="space-y-2 text-[14px]">
                                <p className="text-[var(--ink-2)]">
                                  Eksekutor:{" "}
                                  <strong className="font-semibold text-[var(--ink)]">
                                    {log.actor}
                                  </strong>
                                </p>
                                <p className="max-w-[64ch] leading-relaxed text-[var(--ink)]">
                                  <span className="font-semibold">
                                    Pesan terkirim:{" "}
                                  </span>
                                  {log.responseSent}
                                </p>
                                {log.notes ? (
                                  <p className="text-[var(--ink-2)]">
                                    Catatan: {log.notes}
                                  </p>
                                ) : null}
                              </div>

                              <div className="rounded-[12px] border border-[var(--stage-line)] bg-[var(--stage-well)] p-4 text-[var(--on-stage)]">
                                <div className="mb-2 flex items-center justify-between">
                                  <span className="font-mono text-[13px] text-[var(--on-stage-2)]">
                                    Webhook simulasi
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => copyPayload(log)}
                                    className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--stage-line)] px-3 font-mono text-[13px] text-[var(--on-stage)] hover:bg-[var(--stage)]"
                                  >
                                    {copiedId === log.id ? (
                                      <>
                                        <Check className="h-3.5 w-3.5" />
                                        <span>Tersalin</span>
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="h-3.5 w-3.5" />
                                        <span>Salin</span>
                                      </>
                                    )}
                                  </button>
                                </div>
                                <pre className="trace-scroll max-h-48 overflow-auto font-mono text-[13px] leading-[1.5] text-[var(--on-stage)]">
                                  {JSON.stringify(
                                    buildWebhookPayload(log),
                                    null,
                                    2,
                                  )}
                                </pre>
                              </div>
                            </div>
                          </td>
                        </tr>
                      ) : null}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
