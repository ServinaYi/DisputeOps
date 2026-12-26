"use client";

import React, { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Save, RotateCcw } from "lucide-react";
import { useToast } from "@/components/ToastProvider";
import { formatRupiah } from "@/lib/format";
import { DUR, EASE_OUT, SPRING_SNAP } from "@/lib/motion";
import { useDisputeStore } from "@/store/useDisputeStore";
import type { StorePolicy } from "@/lib/types";

export default function PoliciesPage() {
  const { showToast } = useToast();
  const reducedMotion = useDisputeStore((s) => s.reducedMotion);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  const [validationError, setValidationError] = useState<string | null>(null);

  const [form, setForm] = useState({
    storeName: "Toko Cerah UMKM",
    maxClaimHours: 48,
    lowRiskMaxScore: 34,
    mediumRiskMaxScore: 64,
    anomalyValueThreshold: 500000,
    voucherCompensationPercent: 25,
    requireUnboxingVideoOnHighRisk: true,
  });

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch("/api/policies", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { policy: StorePolicy };
        setForm({
          storeName: data.policy.storeName,
          maxClaimHours: data.policy.maxClaimHours,
          lowRiskMaxScore: data.policy.lowRiskMaxScore,
          mediumRiskMaxScore: data.policy.mediumRiskMaxScore,
          anomalyValueThreshold: data.policy.anomalyValueThreshold,
          voucherCompensationPercent: data.policy.voucherCompensationPercent,
          requireUnboxingVideoOnHighRisk:
            data.policy.requireUnboxingVideoOnHighRisk,
        });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const triggerShake = (msg: string) => {
    setValidationError(msg);
    setShakeKey((k) => k + 1);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    if (form.lowRiskMaxScore >= form.mediumRiskMaxScore) {
      triggerShake(
        "Ambang skor Klaim Valid harus lebih kecil dari ambang Perlu Tinjauan.",
      );
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/policies", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        triggerShake(data.error || "Gagal menyimpan kebijakan.");
        return;
      }
      showToast({
        title: "Kebijakan disimpan",
        description:
          "Agen langsung membaca aturan baru pada investigasi berikutnya.",
        variant: "success",
      });
    } catch (err) {
      triggerShake(
        err instanceof Error ? err.message : "Periksa kembali nilai aturan.",
      );
    } finally {
      setSaving(false);
    }
  };

  const resetDefaults = () => {
    setValidationError(null);
    setForm({
      storeName: "Toko Cerah UMKM",
      maxClaimHours: 48,
      lowRiskMaxScore: 34,
      mediumRiskMaxScore: 64,
      anomalyValueThreshold: 500000,
      voucherCompensationPercent: 25,
      requireUnboxingVideoOnHighRisk: true,
    });
  };

  return (
    <div className="space-y-8">
      {/* Kepala Halaman (8 + 4) */}
      <div className="grid grid-cols-1 items-end gap-4 lg:grid-cols-12 lg:gap-6">
        <div className="lg:col-span-8">
          <h1 className="text-balance font-display text-[26px] font-bold leading-[1.15] tracking-[-0.025em] text-[var(--ink)] md:text-[34px]">
            Kebijakan Garansi Toko
          </h1>
          <p className="mt-2 max-w-[64ch] text-[15px] leading-[1.55] text-[var(--ink-2)]">
            Parameter deterministik yang dibaca oleh{" "}
            <code className="rounded bg-[var(--band)] px-1.5 py-0.5 font-mono text-[13px] text-[var(--ink)]">
              check_store_policy
            </code>{" "}
            saat mengevaluasi setiap klaim retur.
          </p>
        </div>

        <div className="flex lg:col-span-4 lg:justify-end">
          <button
            type="button"
            onClick={resetDefaults}
            className="inline-flex h-11 items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 text-[14px] font-semibold text-[var(--ink)] hover:border-[var(--ink-2)]"
          >
            <RotateCcw className="h-4 w-4 stroke-[1.75]" />
            <span>Muat default</span>
          </button>
        </div>
      </div>

      {/* Layout 8 + 4 */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <motion.form
          key={shakeKey}
          onSubmit={handleSave}
          animate={
            reducedMotion
              ? undefined
              : shakeKey > 0
                ? { x: [0, -4, 4, -4, 4, 0] }
                : { x: 0 }
          }
          transition={{ duration: DUR.base, ease: EASE_OUT }}
          className="space-y-6 rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-5 md:p-6 lg:col-span-8"
        >
          <h2 className="font-display text-[19px] font-bold text-[var(--ink)]">
            Aturan Garansi &amp; Ambang Skor
          </h2>

          {validationError ? (
            <div
              role="alert"
              className="rounded-[12px] px-4 py-3 text-[14px] font-medium"
              style={{
                backgroundColor: "var(--risk-bg)",
                color: "var(--risk)",
              }}
            >
              {validationError}
            </div>
          ) : null}

          {loading ? (
            <div className="space-y-4">
              <div className="h-11 rounded-full bg-[var(--band)]" />
              <div className="h-11 rounded-full bg-[var(--band)]" />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-[14px] font-semibold text-[var(--ink)]">
                    Nama toko
                  </label>
                  <input
                    required
                    value={form.storeName}
                    onChange={(e) =>
                      setForm({ ...form, storeName: e.target.value })
                    }
                    className="mt-1.5 h-11 w-full rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 text-[14px] text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-[var(--ink)]"
                  />
                </div>

                <div>
                  <label className="block text-[14px] font-semibold text-[var(--ink)]">
                    Batas jam garansi
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={720}
                    value={form.maxClaimHours}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        maxClaimHours: Number(e.target.value),
                      })
                    }
                    className="tabular-nums mt-1.5 h-11 w-full rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 font-mono text-[13px] text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-[var(--ink)]"
                  />
                </div>

                <div>
                  <label className="block text-[14px] font-semibold text-[var(--ink)]">
                    Batas atas Klaim Valid (safe)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={80}
                    value={form.lowRiskMaxScore}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        lowRiskMaxScore: Number(e.target.value),
                      })
                    }
                    className="tabular-nums mt-1.5 h-11 w-full rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 font-mono text-[13px] text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-[var(--ink)]"
                  />
                </div>

                <div>
                  <label className="block text-[14px] font-semibold text-[var(--ink)]">
                    Batas atas Perlu Tinjauan (caution)
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={95}
                    value={form.mediumRiskMaxScore}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        mediumRiskMaxScore: Number(e.target.value),
                      })
                    }
                    className="tabular-nums mt-1.5 h-11 w-full rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 font-mono text-[13px] text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-[var(--ink)]"
                  />
                </div>

                <div>
                  <label className="block text-[14px] font-semibold text-[var(--ink)]">
                    Ambang nilai anomali (IDR)
                  </label>
                  <input
                    type="number"
                    min={50000}
                    step={50000}
                    value={form.anomalyValueThreshold}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        anomalyValueThreshold: Number(e.target.value),
                      })
                    }
                    className="tabular-nums mt-1.5 h-11 w-full rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 font-mono text-[13px] text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-[var(--ink)]"
                  />
                </div>

                <div>
                  <label className="block text-[14px] font-semibold text-[var(--ink)]">
                    Kompensasi voucher (%)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={100}
                    value={form.voucherCompensationPercent}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        voucherCompensationPercent: Number(e.target.value),
                      })
                    }
                    className="tabular-nums mt-1.5 h-11 w-full rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 font-mono text-[13px] text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-[var(--ink)]"
                  />
                </div>
              </div>

              <label className="flex cursor-pointer items-start gap-3 border-t border-[var(--border)] pt-5">
                <input
                  type="checkbox"
                  checked={form.requireUnboxingVideoOnHighRisk}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      requireUnboxingVideoOnHighRisk: e.target.checked,
                    })
                  }
                  className="mt-1 h-4 w-4 rounded border-[var(--border)] text-[var(--ink)]"
                />
                <div>
                  <span className="block text-[15px] font-semibold text-[var(--ink)]">
                    Wajibkan video unboxing untuk indikasi Risiko Tinggi
                  </span>
                  <span className="mt-0.5 block text-[14px] text-[var(--ink-2)]">
                    Draf balasan penolakan otomatis menyertakan permintaan video
                    unboxing lengkap 24 jam.
                  </span>
                </div>
              </label>

              <div className="flex justify-end border-t border-[var(--border)] pt-5">
                <motion.button
                  type="submit"
                  disabled={saving}
                  whileTap={reducedMotion ? undefined : { scale: 0.98 }}
                  transition={SPRING_SNAP}
                  className="inline-flex h-[46px] items-center gap-2 rounded-full bg-[var(--ink)] px-6 text-[14px] font-semibold text-[var(--on-ink)] hover:bg-[var(--ink-hover)] disabled:opacity-50"
                >
                  <Save className="h-4 w-4 stroke-[1.75]" />
                  <span>{saving ? "Menyimpan…" : "Simpan kebijakan"}</span>
                </motion.button>
              </div>
            </>
          )}
        </motion.form>

        <aside className="space-y-5 rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-5 md:p-6 lg:col-span-4">
          <h2 className="border-b border-[var(--border)] pb-3 font-display text-[19px] font-bold text-[var(--ink)]">
            Ringkasan Aturan Aktif
          </h2>

          <div>
            <span className="text-[14px] font-semibold text-[var(--ink-2)]">
              Pembagian zona risiko (0–100)
            </span>
            <div className="mt-2.5 flex h-3 w-full overflow-hidden rounded-full bg-[var(--band)]">
              <div
                style={{
                  width: `${form.lowRiskMaxScore}%`,
                  backgroundColor: "var(--safe)",
                }}
              />
              <div
                style={{
                  width: `${Math.max(0, form.mediumRiskMaxScore - form.lowRiskMaxScore)}%`,
                  backgroundColor: "var(--caution)",
                }}
              />
              <div
                style={{
                  width: `${Math.max(0, 100 - form.mediumRiskMaxScore)}%`,
                  backgroundColor: "var(--risk)",
                }}
              />
            </div>

            <div className="mt-3 space-y-2 text-[14px]">
              <div className="flex justify-between">
                <span className="font-semibold" style={{ color: "var(--safe)" }}>
                  Klaim Valid
                </span>
                <span className="tabular-nums font-mono text-[13px]">
                  0–{form.lowRiskMaxScore}
                </span>
              </div>
              <div className="flex justify-between">
                <span
                  className="font-semibold"
                  style={{ color: "var(--caution)" }}
                >
                  Perlu Tinjauan ({form.voucherCompensationPercent}%)
                </span>
                <span className="tabular-nums font-mono text-[13px]">
                  {form.lowRiskMaxScore + 1}–{form.mediumRiskMaxScore}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold" style={{ color: "var(--risk)" }}>
                  Risiko Tinggi
                </span>
                <span className="tabular-nums font-mono text-[13px]">
                  {form.mediumRiskMaxScore + 1}–100
                </span>
              </div>
            </div>
          </div>

          <dl className="space-y-3 border-t border-[var(--border)] pt-4 text-[14px]">
            <div className="flex justify-between">
              <dt className="text-[var(--ink-2)]">Batas garansi</dt>
              <dd className="tabular-nums font-mono text-[13px] font-medium text-[var(--ink)]">
                {form.maxClaimHours} jam
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--ink-2)]">Ambang anomali</dt>
              <dd className="tabular-nums font-mono text-[13px] font-medium text-[var(--ink)]">
                {formatRupiah(form.anomalyValueThreshold)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--ink-2)]">Video unboxing</dt>
              <dd className="font-semibold text-[var(--ink)]">
                {form.requireUnboxingVideoOnHighRisk ? "Wajib" : "Opsional"}
              </dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
}
