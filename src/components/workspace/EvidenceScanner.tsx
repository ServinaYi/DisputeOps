"use client";

import React, { useState } from "react";
import { formatTimestampId } from "@/lib/format";
import type { DisputeDetail } from "@/lib/types";

export interface EvidenceScannerProps {
  detail: DisputeDetail;
  isScanning: boolean;
  photoAnalyzed: boolean;
  reducedMotion: boolean;
  onOpenLightbox: () => void;
}

function EditorialEvidenceSvg({ disputeId }: { disputeId: string }) {
  if (disputeId === "DSP-1001") {
    return (
      <svg
        className="block h-full w-full"
        viewBox="0 0 640 360"
        fill="none"
        aria-hidden="true"
      >
        <rect width="640" height="360" fill="#F2EFE8" />
        <line
          x1="0"
          y1="265"
          x2="640"
          y2="265"
          stroke="#DCD7CC"
          strokeWidth="1.5"
        />
        {/* Intact Cardboard Box on Right */}
        <rect
          x="380"
          y="135"
          width="160"
          height="130"
          rx="6"
          fill="#E6DFD1"
          stroke="#181A1F"
          strokeWidth="2"
        />
        <line
          x1="380"
          y1="175"
          x2="540"
          y2="175"
          stroke="#181A1F"
          strokeWidth="1.5"
        />
        <rect
          x="444"
          y="135"
          width="32"
          height="130"
          fill="#D5CCB8"
          stroke="#181A1F"
          strokeWidth="1.5"
        />
        <line
          x1="460"
          y1="135"
          x2="460"
          y2="265"
          stroke="#5C616B"
          strokeWidth="1"
          strokeDasharray="4 4"
        />
        {/* Mismatched Cracked Ceramic Mug on Left */}
        <path
          d="M150 140 H265 V230 C265 250 248 265 225 265 H190 C167 265 150 250 150 230 V140 Z"
          fill="#FFFFFF"
          stroke="#181A1F"
          strokeWidth="2"
        />
        <path
          d="M265 162 H286 C298 162 306 172 306 186 C306 200 298 210 286 210 H265"
          stroke="#181A1F"
          strokeWidth="2"
          fill="none"
        />
        <path
          d="M206 140 L196 176 L214 202 L202 238"
          stroke="#C4432D"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <text
          x="24"
          y="34"
          fill="#5C616B"
          fontFamily="JetBrains Mono, monospace"
          fontSize="13"
        >
          IMG_8821.JPG · 1280x720
        </text>
      </svg>
    );
  }

  if (disputeId === "DSP-1002") {
    return (
      <svg
        className="block h-full w-full"
        viewBox="0 0 640 360"
        fill="none"
        aria-hidden="true"
      >
        <rect width="640" height="360" fill="#F2EFE8" />
        <line
          x1="0"
          y1="265"
          x2="640"
          y2="265"
          stroke="#DCD7CC"
          strokeWidth="1.5"
        />
        {/* Dented Delivery Box */}
        <path
          d="M110 150 L270 150 L270 265 L110 265 L110 205 L128 190 L110 175 Z"
          fill="#E6DFD1"
          stroke="#181A1F"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <rect
          x="145"
          y="196"
          width="90"
          height="46"
          rx="4"
          fill="#FFFFFF"
          stroke="#181A1F"
          strokeWidth="1.5"
        />
        <rect x="158" y="208" width="48" height="7" rx="2" fill="#181A1F" />
        <rect x="158" y="222" width="64" height="5" rx="2" fill="#DCD7CC" />
        {/* Stainless Tumbler 500ml with clear lower dent */}
        <rect
          x="365"
          y="88"
          width="106"
          height="24"
          rx="5"
          fill="#181A1F"
        />
        <path
          d="M368 112 H468 V200 C454 208 454 226 468 234 V265 H368 V112 Z"
          fill="#FFFFFF"
          stroke="#181A1F"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <circle
          cx="464"
          cy="217"
          r="18"
          stroke="#2E8B67"
          strokeWidth="2"
          strokeDasharray="4 3"
        />
        <text
          x="24"
          y="34"
          fill="#5C616B"
          fontFamily="JetBrains Mono, monospace"
          fontSize="13"
        >
          IMG_8829.JPG · 1440x1080
        </text>
      </svg>
    );
  }

  if (disputeId === "DSP-1003") {
    return (
      <svg
        className="block h-full w-full"
        viewBox="0 0 640 360"
        fill="none"
        aria-hidden="true"
      >
        <rect width="640" height="360" fill="#F2EFE8" />
        <line
          x1="0"
          y1="265"
          x2="640"
          y2="265"
          stroke="#DCD7CC"
          strokeWidth="1.5"
        />
        {/* Minimal Kitchen Rack */}
        <rect
          x="160"
          y="102"
          width="16"
          height="163"
          rx="3"
          fill="#181A1F"
        />
        <rect
          x="464"
          y="102"
          width="16"
          height="163"
          rx="3"
          fill="#181A1F"
        />
        <rect
          x="160"
          y="138"
          width="320"
          height="22"
          rx="3"
          fill="#FFFFFF"
          stroke="#181A1F"
          strokeWidth="2"
        />
        <rect
          x="160"
          y="214"
          width="320"
          height="22"
          rx="3"
          fill="#FFFFFF"
          stroke="#181A1F"
          strokeWidth="2"
        />
        {/* Cosmetic scratch highlight */}
        <line
          x1="286"
          y1="145"
          x2="342"
          y2="152"
          stroke="#C98A1F"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle
          cx="314"
          cy="149"
          r="24"
          stroke="#C98A1F"
          strokeWidth="1.75"
          strokeDasharray="3 3"
        />
        <text
          x="24"
          y="34"
          fill="#5C616B"
          fontFamily="JetBrains Mono, monospace"
          fontSize="13"
        >
          IMG_8834.JPG · 1280x960
        </text>
      </svg>
    );
  }

  if (disputeId === "DSP-1004") {
    return (
      <svg
        className="block h-full w-full"
        viewBox="0 0 640 360"
        fill="none"
        aria-hidden="true"
      >
        <rect width="640" height="360" fill="#F2EFE8" />
        <line
          x1="0"
          y1="265"
          x2="640"
          y2="265"
          stroke="#DCD7CC"
          strokeWidth="1.5"
        />
        {/* Air Fryer 4L Silhouette */}
        <rect
          x="236"
          y="80"
          width="168"
          height="185"
          rx="20"
          fill="#181A1F"
        />
        <rect
          x="262"
          y="102"
          width="116"
          height="42"
          rx="8"
          fill="#2D323A"
        />
        <rect x="288" y="118" width="64" height="10" rx="3" fill="#EC6B52" />
        <rect
          x="254"
          y="168"
          width="132"
          height="82"
          rx="10"
          fill="#2A2E37"
          stroke="#5C616B"
          strokeWidth="1.5"
        />
        <rect
          x="306"
          y="186"
          width="28"
          height="48"
          rx="6"
          fill="#ECE8DF"
        />
        {/* Duplicate archive stamp frame */}
        <rect
          x="212"
          y="64"
          width="216"
          height="216"
          rx="12"
          stroke="#C4432D"
          strokeWidth="2"
          strokeDasharray="6 4"
        />
        <text
          x="24"
          y="34"
          fill="#5C616B"
          fontFamily="JetBrains Mono, monospace"
          fontSize="13"
        >
          IMG_8840.JPG · HASH DUPLIKAT
        </text>
      </svg>
    );
  }

  // DSP-1005: Digital coffee scale with cracked LCD + shipping label
  return (
    <svg
      className="block h-full w-full"
      viewBox="0 0 640 360"
      fill="none"
      aria-hidden="true"
    >
      <rect width="640" height="360" fill="#F2EFE8" />
      <line
        x1="0"
        y1="265"
        x2="640"
        y2="265"
        stroke="#DCD7CC"
        strokeWidth="1.5"
      />
      {/* Coffee Scale */}
      <rect
        x="148"
        y="128"
        width="196"
        height="137"
        rx="12"
        fill="#FFFFFF"
        stroke="#181A1F"
        strokeWidth="2"
      />
      <rect
        x="166"
        y="144"
        width="160"
        height="72"
        rx="6"
        fill="#ECE8DF"
        stroke="#DCD7CC"
        strokeWidth="1.5"
      />
      {/* Cracked LCD */}
      <rect x="174" y="226" width="144" height="26" rx="4" fill="#16191D" />
      <path
        d="M196 226 L218 240 L204 252 M242 226 L230 252"
        stroke="#4EC393"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {/* Shipping Label Card */}
      <rect
        x="386"
        y="160"
        width="142"
        height="105"
        rx="6"
        fill="#FFFFFF"
        stroke="#181A1F"
        strokeWidth="2"
      />
      <rect x="404" y="178" width="76" height="10" rx="2" fill="#181A1F" />
      <rect x="404" y="198" width="104" height="6" rx="2" fill="#DCD7CC" />
      <rect x="404" y="212" width="84" height="6" rx="2" fill="#DCD7CC" />
      <rect x="404" y="230" width="96" height="18" rx="2" fill="#EBF5F0" />
      <text
        x="24"
        y="34"
        fill="#5C616B"
        fontFamily="JetBrains Mono, monospace"
        fontSize="13"
      >
        IMG_8852.JPG · 1440x1080
      </text>
    </svg>
  );
}

const KNOWN_SVG_IDS = new Set([
  "DSP-1001",
  "DSP-1002",
  "DSP-1003",
  "DSP-1004",
  "DSP-1005",
]);

export function EvidenceScanner({
  detail,
  isScanning,
  photoAnalyzed,
  reducedMotion,
  onOpenLightbox,
}: EvidenceScannerProps) {
  const [activePin, setActivePin] = useState<0 | 1 | null>(null);

  const deliveredMs = new Date(detail.order.deliveredAt).getTime();
  const claimedMs = new Date(detail.claimedAt).getTime();
  const elapsedHours = Math.max(
    0,
    Math.round(((claimedMs - deliveredMs) / 3600_000) * 10) / 10,
  );
  const timingOver = elapsedHours > detail.policy.maxClaimHours;

  const pins = [
    {
      x: 34,
      y: 46,
      toneClass: detail.evidenceVisualHint.isDuplicateHash
        ? "bg-[var(--risk)]"
        : !detail.evidenceVisualHint.skuMatch
          ? "bg-[var(--risk)]"
          : !detail.evidenceVisualHint.damageClearlyVisible
            ? "bg-[var(--caution)]"
            : "bg-[var(--safe)]",
      text: detail.evidenceVisualHint.notes,
    },
    {
      x: 70,
      y: 62,
      toneClass: timingOver ? "bg-[var(--caution)]" : "bg-[var(--safe)]",
      text: timingOver
        ? `Paket tiba ${elapsedHours} jam lalu — melewati batas garansi ${detail.policy.maxClaimHours} jam.`
        : `Paket tiba ${elapsedHours} jam lalu — masih dalam batas garansi ${detail.policy.maxClaimHours} jam.`,
    },
  ];

  const warrantySummary = timingOver
    ? `${detail.policy.maxClaimHours} jam (lewat ${Math.round(elapsedHours - detail.policy.maxClaimHours)} jam)`
    : `${detail.policy.maxClaimHours} jam pasca-tiba (sesuai)`;

  const statusText = isScanning
    ? "Memindai bukti foto…"
    : photoAnalyzed
      ? "2 temuan terverifikasi (klik pin)"
      : "Belum dipindai";

  const photoMetaText = photoAnalyzed
    ? detail.evidenceVisualHint.isDuplicateHash
      ? "Hash cocok dgn arsip duplikat"
      : !detail.evidenceVisualHint.skuMatch
        ? "Objek tidak sesuai SKU"
        : "Foto asli terverifikasi"
    : "Menunggu pemindaian";

  return (
    <article className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-display text-[19px] font-bold tracking-[-0.015em] text-[var(--ink)]">
          Bukti foto &amp; pemindaian
        </h2>
        <span className="text-[13.5px] text-[var(--ink-2)]">{statusText}</span>
      </div>

      {/* Aspect 16:9 Frame matching prototype */}
      <div
        onClick={onOpenLightbox}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onOpenLightbox();
          }
        }}
        aria-label="Klik untuk memperbesar foto bukti"
        className="relative flex aspect-video cursor-zoom-in items-center justify-center overflow-hidden rounded-[12px] border border-[var(--border)] bg-[var(--bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
      >
        {KNOWN_SVG_IDS.has(detail.id) ? (
          <EditorialEvidenceSvg disputeId={detail.id} />
        ) : (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={detail.evidencePhotoUrl}
            alt={`Foto bukti ${detail.order.productName}`}
            className="h-full w-full object-cover"
          />
        )}

        {/* Crisp 2px --ink Scanline */}
        {isScanning && !reducedMotion ? (
          <div className="anim-scanline pointer-events-none absolute inset-x-0 top-[-4px] h-[2px] bg-[var(--ink)] opacity-85" />
        ) : null}

        {/* Numbered Circular Pins 01 / 02 */}
        {pins.map((pin, idx) => (
          <button
            key={idx}
            type="button"
            aria-label={`Temuan 0${idx + 1}`}
            style={{
              left: `${pin.x}%`,
              top: `${pin.y}%`,
              transition:
                "transform 240ms var(--ease-spring), opacity 180ms var(--ease-out)",
            }}
            onClick={(e) => {
              e.stopPropagation();
              setActivePin(activePin === idx ? null : (idx as 0 | 1));
            }}
            onMouseEnter={() => setActivePin(idx as 0 | 1)}
            className={`absolute inline-flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[var(--surface)] font-mono text-[13px] font-medium text-[var(--on-ink)] ${pin.toneClass} ${
              photoAnalyzed ? "scale-100 opacity-100" : "scale-0 opacity-0"
            }`}
          >
            0{idx + 1}
          </button>
        ))}

        {/* Bottom-Docked L4 Floating Tooltip */}
        {activePin !== null && photoAnalyzed ? (
          <div
            onClick={(e) => e.stopPropagation()}
            className="float-shadow absolute bottom-3 left-3 right-3 flex items-baseline gap-2.5 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-[13.5px] text-[var(--ink)]"
          >
            <span className="font-mono font-semibold">0{activePin + 1}</span>
            <span className="flex-1">{pins[activePin].text}</span>
            <button
              type="button"
              onClick={() => setActivePin(null)}
              className="text-[13px] font-medium text-[var(--ink-2)] hover:text-[var(--ink)]"
            >
              Tutup
            </button>
          </div>
        ) : null}
      </div>

      {/* 3-Column Evidence Metadata Footer */}
      <div className="mt-3.5 grid grid-cols-1 gap-3 border-t border-[var(--border)] pt-3.5 sm:grid-cols-3">
        <div className="flex flex-col gap-0.5">
          <span className="text-[13px] text-[var(--ink-2)]">
            Waktu terima paket
          </span>
          <span className="tabular-nums font-mono text-[13.5px] font-semibold text-[var(--ink)]">
            {formatTimestampId(detail.order.deliveredAt)}
          </span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-[13px] text-[var(--ink-2)]">
            Batas garansi toko
          </span>
          <span className="text-[13.5px] font-semibold text-[var(--ink)]">
            {warrantySummary}
          </span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-[13px] text-[var(--ink-2)]">Metadata foto</span>
          <span className="text-[13.5px] font-semibold text-[var(--ink)]">
            {photoMetaText}
          </span>
        </div>
      </div>
    </article>
  );
}
