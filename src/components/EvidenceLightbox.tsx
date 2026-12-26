"use client";

import React, { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { X, AlertTriangle, CheckCircle2, Fingerprint } from "lucide-react";
import { DUR, EASE_OUT } from "@/lib/motion";
import { useDisputeStore } from "@/store/useDisputeStore";
import type { EvidenceVisualHint } from "@/lib/types";

export function EvidenceLightbox({
  open,
  onClose,
  imageUrl,
  productName,
  sku,
  photoHash,
  visualHint,
}: {
  open: boolean;
  onClose: () => void;
  imageUrl: string;
  productName: string;
  sku: string;
  photoHash: string;
  visualHint: EvidenceVisualHint;
}) {
  const reducedMotion = useDisputeStore((s) => s.reducedMotion);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="lightbox-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: DUR.fast, ease: EASE_OUT }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#181A1F]/60 p-4"
        >
          <motion.div
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
            transition={{ duration: DUR.base, ease: EASE_OUT }}
            onClick={(e) => e.stopPropagation()}
            className="float-shadow w-full max-w-2xl overflow-hidden rounded-[16px] border border-[var(--border)] bg-[var(--surface)]"
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-4">
              <div>
                <h3
                  id="lightbox-title"
                  className="font-display text-[19px] font-bold leading-snug text-[var(--ink)]"
                >
                  Inspeksi foto bukti — {productName}
                </h3>
                <p className="mt-0.5 font-mono text-[13px] text-[var(--ink-2)]">
                  SKU diharapkan: {sku}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup pratinjau foto"
                className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--ink-2)] hover:bg-[var(--band)] hover:text-[var(--ink)]"
              >
                <X className="h-5 w-5 stroke-[1.75]" />
              </button>
            </div>

            <div className="bg-[var(--band)] p-6">
              <div className="aspect-video overflow-hidden rounded-[12px] border border-[var(--border)] bg-[var(--surface)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageUrl}
                  alt={`Foto bukti klaim ${productName}`}
                  className="h-full w-full object-contain"
                />
              </div>
            </div>

            <div className="space-y-3 border-t border-[var(--border)] bg-[var(--surface)] px-6 py-4 text-[14px]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 font-mono text-[13px] text-[var(--ink-2)]">
                  <Fingerprint className="h-4 w-4 stroke-[1.75]" />
                  {photoHash}
                </span>
                {visualHint.skuMatch && !visualHint.isDuplicateHash ? (
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-semibold"
                    style={{
                      backgroundColor: "var(--safe-bg)",
                      color: "var(--safe)",
                    }}
                  >
                    <CheckCircle2 className="h-4 w-4 stroke-[1.75]" />
                    SKU cocok
                  </span>
                ) : (
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-semibold"
                    style={{
                      backgroundColor: "var(--risk-bg)",
                      color: "var(--risk)",
                    }}
                  >
                    <AlertTriangle className="h-4 w-4 stroke-[1.75]" />
                    {visualHint.isDuplicateHash
                      ? "Hash foto duplikat"
                      : "SKU tidak cocok"}
                  </span>
                )}
              </div>
              <p className="text-[14px] leading-relaxed text-[var(--ink-2)]">
                {visualHint.notes}
              </p>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
