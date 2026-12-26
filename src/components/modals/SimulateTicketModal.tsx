"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { X, Upload, FileCheck2 } from "lucide-react";
import { DUR, EASE_OUT, SPRING_SNAP } from "@/lib/motion";
import { useDisputeStore } from "@/store/useDisputeStore";
import { useToast } from "@/components/ToastProvider";

interface SimulatePreset {
  label: string;
  badge: string;
  buyerName: string;
  buyerClaims90d: number;
  buyerOrders90d: number;
  productName: string;
  sku: string;
  orderAmount: number;
  courierName: string;
  trackingNumber: string;
  hoursSinceDelivery: number;
  complaintText: string;
  preferredResolution: "FULL_REFUND" | "RESHIP";
  evidencePhotoUrl: string;
  skuMatch: boolean;
  damageClearlyVisible: boolean;
  damageSeverity: "CLEAR" | "AMBIGUOUS" | "NONE";
  isDuplicateHash: boolean;
  detectedObject: string;
}

const PRESETS: SimulatePreset[] = [
  {
    label: "Indikasi Repeat Fraud",
    badge: "Risiko Tinggi",
    buyerName: "Bagas Pratama",
    buyerClaims90d: 4,
    buyerOrders90d: 8,
    productName: "Lampu Meja LED Minimalis",
    sku: "SKU-LMP-01",
    orderAmount: 265000,
    courierName: "JNE Express",
    trackingNumber: "JNE-5519201",
    hoursSinceDelivery: 38,
    complaintText:
      "Barang yang datang pecah berkeping-keping, saya minta pengembalian dana penuh hari ini.",
    preferredResolution: "FULL_REFUND",
    evidencePhotoUrl: "/evidence/dsp-1001.png",
    skuMatch: false,
    damageClearlyVisible: true,
    damageSeverity: "CLEAR",
    isDuplicateHash: false,
    detectedObject: "Cangkir keramik pecah (bukan Lampu Meja LED)",
  },
  {
    label: "Kerusakan Pengiriman Valid",
    badge: "Klaim Valid",
    buyerName: "Nadia Kusuma",
    buyerClaims90d: 0,
    buyerOrders90d: 9,
    productName: "Tumbler Stainless 500ml",
    sku: "SKU-TMB-05",
    orderAmount: 135000,
    courierName: "SiCepat",
    trackingNumber: "SICEPAT-889120",
    hoursSinceDelivery: 4,
    complaintText:
      "Baru 4 jam sampai, bagian bawah tumbler penyok kena benturan di perjalanan.",
    preferredResolution: "FULL_REFUND",
    evidencePhotoUrl: "/evidence/dsp-1002.png",
    skuMatch: true,
    damageClearlyVisible: true,
    damageSeverity: "CLEAR",
    isDuplicateHash: false,
    detectedObject: "Tumbler Stainless 500ml penyok di bagian bawah",
  },
  {
    label: "Goresan Kosmetik Ringan",
    badge: "Perlu Tinjauan",
    buyerName: "Taufik Hidayat",
    buyerClaims90d: 2,
    buyerOrders90d: 9,
    productName: "Rak Dapur Serbaguna",
    sku: "SKU-RAK-03",
    orderAmount: 310000,
    courierName: "AnterAja",
    trackingNumber: "ANTERAJA-771204",
    hoursSinceDelivery: 30,
    complaintText:
      "Ada baret halus di tiang rak dapur, sedikit kurang rapi tampilannya.",
    preferredResolution: "FULL_REFUND",
    evidencePhotoUrl: "/evidence/dsp-1003.png",
    skuMatch: true,
    damageClearlyVisible: false,
    damageSeverity: "AMBIGUOUS",
    isDuplicateHash: false,
    detectedObject: "Rak Dapur Serbaguna dengan goresan kosmetik minor",
  },
];

export function SimulateTicketModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (disputeId: string) => void;
}) {
  const { showToast } = useToast();
  const reducedMotion = useDisputeStore((s) => s.reducedMotion);
  const [submitting, setSubmitting] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);

  const [form, setForm] = useState({
    buyerName: PRESETS[0].buyerName,
    buyerClaims90d: PRESETS[0].buyerClaims90d,
    buyerOrders90d: PRESETS[0].buyerOrders90d,
    productName: PRESETS[0].productName,
    sku: PRESETS[0].sku,
    orderAmount: PRESETS[0].orderAmount,
    courierName: PRESETS[0].courierName,
    trackingNumber: PRESETS[0].trackingNumber,
    hoursSinceDelivery: PRESETS[0].hoursSinceDelivery,
    complaintText: PRESETS[0].complaintText,
    preferredResolution: PRESETS[0].preferredResolution as
      | "FULL_REFUND"
      | "RESHIP",
    evidencePhotoUrl: PRESETS[0].evidencePhotoUrl,
    skuMatch: PRESETS[0].skuMatch,
    damageClearlyVisible: PRESETS[0].damageClearlyVisible,
    damageSeverity: PRESETS[0].damageSeverity as "CLEAR" | "AMBIGUOUS" | "NONE",
    isDuplicateHash: PRESETS[0].isDuplicateHash,
    detectedObject: PRESETS[0].detectedObject,
  });

  const applyPreset = (p: SimulatePreset) => {
    setValidationError(null);
    setForm({
      buyerName: p.buyerName,
      buyerClaims90d: p.buyerClaims90d,
      buyerOrders90d: p.buyerOrders90d,
      productName: p.productName,
      sku: p.sku,
      orderAmount: p.orderAmount,
      courierName: p.courierName,
      trackingNumber: p.trackingNumber,
      hoursSinceDelivery: p.hoursSinceDelivery,
      complaintText: p.complaintText,
      preferredResolution: p.preferredResolution,
      evidencePhotoUrl: p.evidencePhotoUrl,
      skuMatch: p.skuMatch,
      damageClearlyVisible: p.damageClearlyVisible,
      damageSeverity: p.damageSeverity,
      isDuplicateHash: p.isDuplicateHash,
      detectedObject: p.detectedObject,
    });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_500_000) {
      showToast({
        title: "Ukuran foto terlalu besar",
        description: "Gunakan gambar di bawah 1,5 MB.",
        variant: "warning",
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setForm((prev) => ({
          ...prev,
          evidencePhotoUrl: reader.result as string,
        }));
      }
    };
    reader.readAsDataURL(file);
  };

  const triggerShake = (msg: string) => {
    setValidationError(msg);
    setShakeKey((k) => k + 1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    if (form.buyerName.trim().length < 2) {
      triggerShake("Nama pembeli minimal 2 karakter.");
      return;
    }
    if (form.complaintText.trim().length < 5) {
      triggerShake("Keluhan pembeli minimal 5 karakter.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/disputes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        triggerShake(data.error || "Periksa kembali isian formulir.");
        return;
      }
      window.dispatchEvent(new Event("disputeops:updated"));
      showToast({
        title: `Tiket #${data.dispute.id} dibuat`,
        description: "Tiket siap diinvestigasi di ruang kendali.",
        variant: "success",
      });
      onCreated(data.dispute.id);
      onClose();
    } catch (err) {
      triggerShake(
        err instanceof Error ? err.message : "Periksa kembali isian formulir.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="sim-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: DUR.fast, ease: EASE_OUT }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#181A1F]/45 p-4"
        >
          <motion.div
            key={shakeKey}
            initial={reducedMotion ? false : { opacity: 0, y: 8 }}
            animate={
              reducedMotion
                ? { opacity: 1 }
                : shakeKey > 0
                  ? { x: [0, -4, 4, -4, 4, 0], opacity: 1, y: 0 }
                  : { x: 0, opacity: 1, y: 0 }
            }
            transition={{ duration: DUR.base, ease: EASE_OUT }}
            className="float-shadow max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[16px] border border-[var(--border)] bg-[var(--surface)]"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-6 py-4">
              <div>
                <h2
                  id="sim-modal-title"
                  className="font-display text-[20px] font-bold text-[var(--ink)]"
                >
                  Simulasi tiket baru
                </h2>
                <p className="mt-0.5 text-[14px] text-[var(--ink-2)]">
                  Pilih preset skenario atau unggah foto bukti sintetis.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup modal simulasi"
                className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--ink-2)] transition hover:bg-[var(--band)] hover:text-[var(--ink)]"
              >
                <X className="h-5 w-5 stroke-[1.75]" />
              </button>
            </div>

            <div className="space-y-6 p-6">
              <div>
                <span className="text-[14px] font-semibold text-[var(--ink-2)]">
                  Preset cepat
                </span>
                <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {PRESETS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => applyPreset(p)}
                      className="rounded-[12px] border border-[var(--border)] bg-[var(--bg)] p-3 text-left transition hover:border-[var(--ink-2)]"
                    >
                      <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--ink-2)]">
                        <FileCheck2 className="h-4 w-4 stroke-[1.75]" />
                        {p.badge}
                      </span>
                      <p className="mt-1 text-[14px] font-semibold text-[var(--ink)]">
                        {p.label}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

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

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-[14px] font-semibold text-[var(--ink)]">
                      Nama pembeli
                    </label>
                    <input
                      required
                      value={form.buyerName}
                      onChange={(e) =>
                        setForm({ ...form, buyerName: e.target.value })
                      }
                      className="mt-1.5 h-11 w-full rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 text-[14px] text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-[var(--ink)]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[14px] font-semibold text-[var(--ink)]">
                        Klaim 90 hr
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={50}
                        value={form.buyerClaims90d}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            buyerClaims90d: Number(e.target.value),
                          })
                        }
                        className="tabular-nums mt-1.5 h-11 w-full rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 font-mono text-[13px] text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-[var(--ink)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[14px] font-semibold text-[var(--ink)]">
                        Order 90 hr
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={500}
                        value={form.buyerOrders90d}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            buyerOrders90d: Number(e.target.value),
                          })
                        }
                        className="tabular-nums mt-1.5 h-11 w-full rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 font-mono text-[13px] text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-[var(--ink)]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[14px] font-semibold text-[var(--ink)]">
                      Nama produk
                    </label>
                    <input
                      required
                      value={form.productName}
                      onChange={(e) =>
                        setForm({ ...form, productName: e.target.value })
                      }
                      className="mt-1.5 h-11 w-full rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 text-[14px] text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-[var(--ink)]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[14px] font-semibold text-[var(--ink)]">
                        SKU
                      </label>
                      <input
                        required
                        value={form.sku}
                        onChange={(e) =>
                          setForm({ ...form, sku: e.target.value })
                        }
                        className="mt-1.5 h-11 w-full rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 font-mono text-[13px] text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-[var(--ink)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[14px] font-semibold text-[var(--ink)]">
                        Nilai (Rp)
                      </label>
                      <input
                        type="number"
                        min={10000}
                        step={5000}
                        value={form.orderAmount}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            orderAmount: Number(e.target.value),
                          })
                        }
                        className="tabular-nums mt-1.5 h-11 w-full rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 font-mono text-[13px] text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-[var(--ink)]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[14px] font-semibold text-[var(--ink)]">
                      Ekspedisi &amp; resi
                    </label>
                    <div className="mt-1.5 grid grid-cols-2 gap-3">
                      <input
                        required
                        value={form.courierName}
                        onChange={(e) =>
                          setForm({ ...form, courierName: e.target.value })
                        }
                        className="h-11 w-full rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 text-[14px] text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-[var(--ink)]"
                      />
                      <input
                        required
                        value={form.trackingNumber}
                        onChange={(e) =>
                          setForm({ ...form, trackingNumber: e.target.value })
                        }
                        className="h-11 w-full rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 font-mono text-[13px] text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-[var(--ink)]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[14px] font-semibold text-[var(--ink)]">
                        Selisih tiba (jam)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={720}
                        value={form.hoursSinceDelivery}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            hoursSinceDelivery: Number(e.target.value),
                          })
                        }
                        className="tabular-nums mt-1.5 h-11 w-full rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 font-mono text-[13px] text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-[var(--ink)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[14px] font-semibold text-[var(--ink)]">
                        Permintaan
                      </label>
                      <select
                        value={form.preferredResolution}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            preferredResolution: e.target.value as
                              | "FULL_REFUND"
                              | "RESHIP",
                          })
                        }
                        className="mt-1.5 h-11 w-full rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 text-[14px] text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-[var(--ink)]"
                      >
                        <option value="FULL_REFUND">Full Refund</option>
                        <option value="RESHIP">Kirim Ulang</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[14px] font-semibold text-[var(--ink)]">
                    Keluhan pembeli
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={form.complaintText}
                    onChange={(e) =>
                      setForm({ ...form, complaintText: e.target.value })
                    }
                    className="mt-1.5 w-full rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-3 text-[15px] text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-[var(--ink)]"
                  />
                </div>

                <div className="border-t border-[var(--border)] pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-[14px] font-semibold text-[var(--ink)]">
                      Foto bukti &amp; sinyal visual
                    </span>
                    <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 text-[14px] font-semibold text-[var(--ink)] hover:border-[var(--ink-2)]">
                      <Upload className="h-4 w-4 stroke-[1.75]" />
                      <span>Unggah foto</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <label className="flex items-center gap-2 text-[14px] text-[var(--ink)]">
                      <input
                        type="checkbox"
                        checked={form.skuMatch}
                        onChange={(e) =>
                          setForm({ ...form, skuMatch: e.target.checked })
                        }
                        className="h-4 w-4 rounded border-[var(--border)] text-[var(--ink)]"
                      />
                      <span>Foto sesuai SKU</span>
                    </label>
                    <label className="flex items-center gap-2 text-[14px] text-[var(--ink)]">
                      <input
                        type="checkbox"
                        checked={form.damageClearlyVisible}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            damageClearlyVisible: e.target.checked,
                            damageSeverity: e.target.checked
                              ? "CLEAR"
                              : "AMBIGUOUS",
                          })
                        }
                        className="h-4 w-4 rounded border-[var(--border)] text-[var(--ink)]"
                      />
                      <span>Kerusakan jelas</span>
                    </label>
                    <label className="flex items-center gap-2 text-[14px] text-[var(--ink)]">
                      <input
                        type="checkbox"
                        checked={form.isDuplicateHash}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            isDuplicateHash: e.target.checked,
                          })
                        }
                        className="h-4 w-4 rounded border-[var(--border)] text-[var(--ink)]"
                      />
                      <span>Hash duplikat</span>
                    </label>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 border-t border-[var(--border)] pt-4">
                  <button
                    type="button"
                    onClick={onClose}
                    className="h-11 rounded-full border border-[var(--border)] bg-[var(--surface)] px-5 text-[14px] font-semibold text-[var(--ink)] hover:border-[var(--ink-2)]"
                  >
                    Batal
                  </button>
                  <motion.button
                    type="submit"
                    disabled={submitting}
                    whileTap={reducedMotion ? undefined : { scale: 0.98 }}
                    transition={SPRING_SNAP}
                    className="h-[46px] rounded-full bg-[var(--ink)] px-6 text-[14px] font-semibold text-[var(--on-ink)] hover:bg-[var(--ink-hover)] disabled:opacity-50"
                  >
                    {submitting ? "Menyimpan…" : "Buat tiket baru"}
                  </motion.button>
                </div>
              </form>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
