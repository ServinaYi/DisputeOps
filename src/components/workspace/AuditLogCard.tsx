"use client";

import React from "react";
import type { RuntimeHttpEntry } from "@/store/useDisputeStore";

export interface AuditLogCardProps {
  entries: RuntimeHttpEntry[];
  disputeId: string;
}

export function AuditLogCard({ entries, disputeId }: AuditLogCardProps) {
  const relevant = entries.filter(
    (e) => !e.disputeId || e.disputeId === disputeId,
  );

  return (
    <article className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-display text-[19px] font-bold tracking-[-0.015em] text-[var(--ink)]">
          Log eksekusi &amp; audit
        </h2>
        <span className="font-mono text-[13.5px] text-[var(--ink-2)]">
          {relevant.length} entri
        </span>
      </div>

      {relevant.length === 0 ? (
        <p className="m-0 text-[13.5px] text-[var(--ink-2)]">
          Belum ada aksi eksternal yang diotorisasi pada sesi ini.
        </p>
      ) : (
        <div className="flex flex-col gap-2.5">
          {relevant.map((entry) => (
            <div
              key={entry.id}
              className="anim-fade-slide flex flex-col gap-1 rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-3 text-[13px]"
            >
              <div className="flex items-center justify-between gap-2 font-mono font-medium text-[var(--ink)]">
                <span className="truncate">
                  {entry.method} {entry.endpoint}
                </span>
                <span className="shrink-0 font-semibold text-[var(--safe)]">
                  HTTP {entry.statusCode}
                </span>
              </div>
              <div className="text-[var(--ink-2)]">
                #{entry.disputeId ?? disputeId} · {entry.summary} ·{" "}
                {entry.timestamp}
              </div>
            </div>
          ))}
        </div>
      )}
    </article>
  );
}
