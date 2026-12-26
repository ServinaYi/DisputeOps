"use client";

import { create } from "zustand";

export interface RuntimeHttpEntry {
  id: string;
  method: "GET" | "POST" | "PUT";
  endpoint: string;
  statusCode: number;
  summary: string;
  latencyMs: number;
  timestamp: string;
  disputeId?: string;
}

interface DisputeStoreState {
  reducedMotion: boolean;
  setReducedMotion: (value: boolean) => void;
  toggleReducedMotion: () => void;
  activeTraceStep: number | null;
  setActiveTraceStep: (step: number | null) => void;
  isInvestigating: boolean;
  setIsInvestigating: (value: boolean) => void;
  auditEntries: RuntimeHttpEntry[];
  pushAuditEntry: (entry: RuntimeHttpEntry) => void;
  resetAuditEntries: () => void;
}

function syncBodyClass(value: boolean) {
  if (typeof document !== "undefined") {
    document.body.classList.toggle("reduced-motion", value);
  }
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(
        "disputeops-reduced-motion",
        value ? "1" : "0",
      );
    } catch {
      // Ignore storage errors
    }
  }
}

export const useDisputeStore = create<DisputeStoreState>((set) => ({
  reducedMotion: false,
  setReducedMotion: (value) => {
    set({ reducedMotion: value });
    syncBodyClass(value);
  },
  toggleReducedMotion: () =>
    set((state) => {
      const next = !state.reducedMotion;
      syncBodyClass(next);
      return { reducedMotion: next };
    }),
  activeTraceStep: null,
  setActiveTraceStep: (step) => set({ activeTraceStep: step }),
  isInvestigating: false,
  setIsInvestigating: (value) => set({ isInvestigating: value }),
  auditEntries: [],
  pushAuditEntry: (entry) =>
    set((state) => ({
      auditEntries: [entry, ...state.auditEntries].slice(0, 20),
    })),
  resetAuditEntries: () => set({ auditEntries: [], activeTraceStep: null }),
}));
