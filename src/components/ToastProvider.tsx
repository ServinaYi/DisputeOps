"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, AlertTriangle, Info, X } from "lucide-react";
import { DUR, EASE_OUT } from "@/lib/motion";
import { useDisputeStore } from "@/store/useDisputeStore";

type ToastVariant = "success" | "warning" | "info" | "error";

interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  showToast: (toast: Omit<ToastItem, "id">) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const reducedMotion = useDisputeStore((s) => s.reducedMotion);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((toast: Omit<ToastItem, "id">) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-2), { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-full max-w-md flex-col gap-2 px-4 sm:px-0"
      >
        <AnimatePresence initial={false}>
          {toasts.map((t) => {
            const Icon =
              t.variant === "success"
                ? CheckCircle2
                : t.variant === "warning" || t.variant === "error"
                  ? AlertTriangle
                  : Info;

            const iconColor =
              t.variant === "success"
                ? "#4EC393"
                : t.variant === "warning"
                  ? "#E8B24A"
                  : t.variant === "error"
                    ? "#EC6B52"
                    : "#F2F0EB";

            return (
              <motion.div
                key={t.id}
                role="status"
                initial={
                  reducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, y: 10, scale: 0.98 }
                }
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6 }}
                transition={{ duration: DUR.base, ease: EASE_OUT }}
                className="float-shadow pointer-events-auto flex items-start gap-3 rounded-[16px] bg-[var(--ink)] p-4 text-[var(--on-ink)]"
              >
                <Icon
                  className="mt-0.5 h-5 w-5 shrink-0 stroke-[1.75]"
                  style={{ color: iconColor }}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-semibold leading-snug">
                    {t.title}
                  </p>
                  {t.description ? (
                    <p className="mt-1 text-[14px] leading-relaxed opacity-85">
                      {t.description}
                    </p>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => dismiss(t.id)}
                  aria-label="Tutup notifikasi"
                  className="rounded-full p-1 opacity-75 transition hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--on-ink)]"
                >
                  <X className="h-4 w-4 stroke-[2]" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within ToastProvider");
  }
  return ctx;
}
