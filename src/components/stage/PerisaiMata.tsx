"use client";

import React, { useCallback, useEffect, useId, useRef, useState } from "react";

export type MascotState =
  | "idle"
  | "scanning"
  | "alert"
  | "safe"
  | "waiting"
  | "resolved";

export type SignalTone = "neutral" | "safe" | "caution" | "risk";

export interface PerisaiMataProps {
  state: MascotState;
  tone: SignalTone;
  reducedMotion?: boolean;
  width?: number;
  height?: number;
  simplified?: boolean;
  interactive?: boolean;
  className?: string;
  label?: string;
}

const FILL_COLORS: Record<SignalTone, string> = {
  neutral: "#ECE8DF",
  safe: "#4EC393",
  caution: "#E8B24A",
  risk: "#EC6B52",
};

const FILL_HEIGHTS: Record<MascotState, number> = {
  idle: 22,
  scanning: 42,
  safe: 30,
  waiting: 54,
  alert: 76,
  resolved: 86,
};

export function getMascotCaption(state: MascotState): string {
  switch (state) {
    case "scanning":
      return "Memindai bukti & basis data";
    case "alert":
      return "Indikasi fraud terdeteksi";
    case "safe":
      return "Klaim valid sesuai bukti";
    case "waiting":
      return "Menunggu otorisasi HITL";
    case "resolved":
      return "Keputusan terotorisasi";
    default:
      return "Siaga menunggu pemicu";
  }
}

const SHIELD_PATH =
  "M48 6L86 20V54C86 79 69.5 98.5 48 107C26.5 98.5 10 79 10 54V20L48 6Z";

const EYE_MAX_X = 4.5;
const EYE_MAX_Y = 3;
const MOUTH_PARALLAX = 0.33; // max ±1.485px X, ±0.99px Y
const TILT_MAX_Y_DEG = 9;
const TILT_MAX_X_DEG = 7;
const TRACK_RADIUS_PX = 560;
const LERP_ALPHA = 0.14;
const SCALE_LERP_ALPHA = 0.22;
const HOVER_SCALE = 1.02;
const NOD_SCALE = 0.96;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function prefersReducedMotionNow(reducedMotionProp: boolean): boolean {
  if (reducedMotionProp) return true;
  if (typeof window === "undefined" || typeof document === "undefined") {
    return false;
  }
  if (document.body.classList.contains("reduced-motion")) return true;
  return Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
}

export function PerisaiMata({
  state = "idle",
  tone = "neutral",
  reducedMotion = false,
  width = 112,
  height = 132,
  simplified = false,
  interactive,
  className = "",
  label,
}: PerisaiMataProps) {
  const uid = useId().replace(/:/g, "");
  const [isVisible, setIsVisible] = useState(true);
  const [isBlinking, setIsBlinking] = useState(false);

  const isInteractive = interactive ?? !simplified;
  const motionActive = isInteractive && !reducedMotion && !simplified && isVisible;

  const tiltRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const eyesGroupRef = useRef<SVGGElement | null>(null);
  const mouthGroupRef = useRef<SVGGElement | null>(null);

  const stateRef = useRef<MascotState>(state);
  stateRef.current = state;

  const clickBlinkTimerRef = useRef<number | null>(null);
  const nodTimerRef = useRef<number | null>(null);

  const motionRef = useRef({
    targetEx: 0,
    targetEy: 0,
    targetRx: 0,
    targetRy: 0,
    targetScale: 1,
    curEx: 0,
    curEy: 0,
    curRx: 0,
    curRy: 0,
    curScale: 1,
    hovered: false,
    rafId: null as number | null,
  });

  const resetTransforms = useCallback(() => {
    const m = motionRef.current;
    if (m.rafId !== null) {
      window.cancelAnimationFrame(m.rafId);
      m.rafId = null;
    }
    m.targetEx = 0;
    m.targetEy = 0;
    m.targetRx = 0;
    m.targetRy = 0;
    m.targetScale = 1;
    m.curEx = 0;
    m.curEy = 0;
    m.curRx = 0;
    m.curRy = 0;
    m.curScale = 1;
    m.hovered = false;

    if (tiltRef.current) tiltRef.current.style.transform = "";
    if (eyesGroupRef.current) eyesGroupRef.current.style.transform = "";
    if (mouthGroupRef.current) mouthGroupRef.current.style.transform = "";
  }, []);

  const startLoop = useCallback(() => {
    const m = motionRef.current;
    if (m.rafId !== null) return;

    const tick = () => {
      if (prefersReducedMotionNow(reducedMotion) || !isInteractive || simplified || !isVisible) {
        resetTransforms();
        return;
      }

      m.curEx += (m.targetEx - m.curEx) * LERP_ALPHA;
      m.curEy += (m.targetEy - m.curEy) * LERP_ALPHA;
      m.curRx += (m.targetRx - m.curRx) * LERP_ALPHA;
      m.curRy += (m.targetRy - m.curRy) * LERP_ALPHA;
      m.curScale += (m.targetScale - m.curScale) * SCALE_LERP_ALPHA;

      const settled =
        Math.abs(m.targetEx - m.curEx) < 0.01 &&
        Math.abs(m.targetEy - m.curEy) < 0.01 &&
        Math.abs(m.targetRx - m.curRx) < 0.01 &&
        Math.abs(m.targetRy - m.curRy) < 0.01 &&
        Math.abs(m.targetScale - m.curScale) < 0.001;

      if (settled) {
        m.curEx = m.targetEx;
        m.curEy = m.targetEy;
        m.curRx = m.targetRx;
        m.curRy = m.targetRy;
        m.curScale = m.targetScale;
      }

      if (tiltRef.current) {
        const atRestTilt =
          Math.abs(m.curRx) < 0.01 &&
          Math.abs(m.curRy) < 0.01 &&
          Math.abs(m.curScale - 1) < 0.001;
        tiltRef.current.style.transform = atRestTilt
          ? ""
          : `perspective(420px) rotateX(${m.curRx.toFixed(2)}deg) rotateY(${m.curRy.toFixed(2)}deg) scale(${m.curScale.toFixed(4)})`;
      }

      // Preserve CSS anim-eye-scan during scanning state
      if (eyesGroupRef.current && stateRef.current !== "scanning") {
        const atRestEye = Math.abs(m.curEx) < 0.01 && Math.abs(m.curEy) < 0.01;
        eyesGroupRef.current.style.transform = atRestEye
          ? ""
          : `translate3d(${m.curEx.toFixed(2)}px, ${m.curEy.toFixed(2)}px, 0)`;
      }

      if (mouthGroupRef.current) {
        const mx = m.curEx * MOUTH_PARALLAX;
        const my = m.curEy * MOUTH_PARALLAX;
        const atRestMouth = Math.abs(mx) < 0.01 && Math.abs(my) < 0.01;
        mouthGroupRef.current.style.transform = atRestMouth
          ? ""
          : `translate3d(${mx.toFixed(2)}px, ${my.toFixed(2)}px, 0)`;
      }

      if (settled) {
        m.rafId = null;
      } else {
        m.rafId = window.requestAnimationFrame(tick);
      }
    };

    m.rafId = window.requestAnimationFrame(tick);
  }, [isInteractive, isVisible, reducedMotion, resetTransforms, simplified]);

  useEffect(() => {
    const onVis = () => setIsVisible(!document.hidden);
    onVis();
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  // Periodic blink every 4.5s ONLY when idle, visible, and motion enabled
  useEffect(() => {
    if (state !== "idle" || !isVisible || reducedMotion || simplified) {
      setIsBlinking(false);
      return;
    }

    let blinkTimeoutId: number | null = null;
    const interval = window.setInterval(() => {
      if (prefersReducedMotionNow(reducedMotion)) return;
      setIsBlinking(true);
      blinkTimeoutId = window.setTimeout(() => setIsBlinking(false), 140);
    }, 4500);

    return () => {
      window.clearInterval(interval);
      if (blinkTimeoutId !== null) window.clearTimeout(blinkTimeoutId);
    };
  }, [state, isVisible, reducedMotion, simplified]);

  // Ensure CSS eye-scan animation has clean ownership when entering scanning
  useEffect(() => {
    if (state === "scanning" && eyesGroupRef.current) {
      eyesGroupRef.current.style.transform = "";
    }
  }, [state]);

  // Clean up click/nod timers on unmount
  useEffect(() => {
    return () => {
      if (clickBlinkTimerRef.current !== null) {
        window.clearTimeout(clickBlinkTimerRef.current);
      }
      if (nodTimerRef.current !== null) {
        window.clearTimeout(nodTimerRef.current);
      }
    };
  }, []);

  // Cursor tracking RAF lerp loop (passive listeners, zero re-renders)
  useEffect(() => {
    if (!motionActive) {
      resetTransforms();
      return;
    }

    const onPointerMove = (e: PointerEvent) => {
      if (prefersReducedMotionNow(reducedMotion)) {
        resetTransforms();
        return;
      }
      const el = svgRef.current;
      if (!el) return;

      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy);

      const m = motionRef.current;
      if (dist > 0) {
        const nx = dx / dist;
        const ny = dy / dist;
        const eyeFactor = Math.min(1, dist / 180);
        m.targetEx = clamp(nx * EYE_MAX_X * eyeFactor, -EYE_MAX_X, EYE_MAX_X);
        m.targetEy = clamp(ny * EYE_MAX_Y * eyeFactor, -EYE_MAX_Y, EYE_MAX_Y);
      } else {
        m.targetEx = 0;
        m.targetEy = 0;
      }

      const prox = Math.max(0, 1 - dist / TRACK_RADIUS_PX);
      const tiltWeight = 0.35 + 0.65 * prox;
      m.targetRy = clamp(dx / 220, -1, 1) * TILT_MAX_Y_DEG * tiltWeight;
      m.targetRx = clamp(-dy / 220, -1, 1) * TILT_MAX_X_DEG * tiltWeight;

      startLoop();
    };

    const onResetPointer = () => {
      const m = motionRef.current;
      m.targetEx = 0;
      m.targetEy = 0;
      m.targetRx = 0;
      m.targetRy = 0;
      m.hovered = false;
      m.targetScale = 1;
      startLoop();
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.documentElement.addEventListener("mouseleave", onResetPointer, {
      passive: true,
    });
    window.addEventListener("blur", onResetPointer, { passive: true });

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      document.documentElement.removeEventListener("mouseleave", onResetPointer);
      window.removeEventListener("blur", onResetPointer);
      resetTransforms();
    };
  }, [motionActive, reducedMotion, resetTransforms, startLoop]);

  const handlePointerEnter = () => {
    if (!motionActive || prefersReducedMotionNow(reducedMotion)) return;
    const m = motionRef.current;
    m.hovered = true;
    m.targetScale = HOVER_SCALE;
    startLoop();
  };

  const handlePointerLeave = () => {
    if (!motionActive) return;
    const m = motionRef.current;
    m.hovered = false;
    m.targetScale = 1;
    startLoop();
  };

  const handleClick = () => {
    if (!motionActive || prefersReducedMotionNow(reducedMotion)) return;

    if (clickBlinkTimerRef.current !== null) {
      window.clearTimeout(clickBlinkTimerRef.current);
    }
    setIsBlinking(true);
    clickBlinkTimerRef.current = window.setTimeout(() => {
      setIsBlinking(false);
      clickBlinkTimerRef.current = null;
    }, 140);

    const m = motionRef.current;
    if (nodTimerRef.current !== null) {
      window.clearTimeout(nodTimerRef.current);
    }
    m.targetScale = NOD_SCALE;
    startLoop();
    nodTimerRef.current = window.setTimeout(() => {
      m.targetScale = m.hovered ? HOVER_SCALE : 1;
      nodTimerRef.current = null;
      startLoop();
    }, 110);
  };

  const fillHeight = FILL_HEIGHTS[state] ?? 24;
  const fillY = 110 - fillHeight;
  const fillColor = FILL_COLORS[tone] ?? FILL_COLORS.neutral;

  const animClass =
    reducedMotion || simplified || !isVisible
      ? ""
      : state === "idle"
        ? "anim-mascot-idle"
        : state === "alert"
          ? "anim-mascot-alert"
          : state === "resolved"
            ? "anim-mascot-resolved"
            : "";

  const eyesClass =
    !reducedMotion && !simplified && isVisible && state === "scanning"
      ? "anim-eye-scan"
      : "";

  return (
    <div
      ref={tiltRef}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      onClick={handleClick}
      style={{ width, height, transformOrigin: "center center" }}
      className={`inline-flex shrink-0 select-none items-center justify-center ${
        isInteractive ? "cursor-pointer" : ""
      } ${className}`}
    >
      <svg
        ref={svgRef}
        role="img"
        aria-label={label ?? `Status tokoh agen Perisai-Mata: ${getMascotCaption(state)}`}
        viewBox="0 0 96 114"
        width={width}
        height={height}
        fill="none"
        shapeRendering="geometricPrecision"
        style={{ transformOrigin: "center bottom" }}
        className={`block shrink-0 ${animClass}`}
      >
        <defs>
          <clipPath id={`shield-clip-${uid}`}>
            <path d={SHIELD_PATH} />
          </clipPath>
        </defs>

        {/* Pure White Shield Body */}
        <path d={SHIELD_PATH} fill="#FFFFFF" />

        {/* Internal Liquid Level Fill */}
        {!simplified ? (
          <g clipPath={`url(#shield-clip-${uid})`}>
            <rect
              x="8"
              y={fillY}
              width="80"
              height={fillHeight}
              fill={fillColor}
              style={{
                transition:
                  "y 420ms var(--ease-out), height 420ms var(--ease-out), fill 240ms var(--ease-out)",
              }}
            />
            <rect
              x="8"
              y={fillY}
              width="80"
              height="2"
              fill="rgba(255,255,255,0.35)"
              style={{
                transition: "y 420ms var(--ease-out)",
              }}
            />
          </g>
        ) : null}

        {/* Crisp Outer Stroke */}
        <path
          d={SHIELD_PATH}
          stroke="#181A1F"
          strokeWidth={simplified ? "4" : "2.5"}
          strokeLinejoin="round"
        />

        {/* Minimalist Geometric Face directly on white shield */}
        <g ref={eyesGroupRef} className={eyesClass}>
          {isBlinking ? (
            <>
              <path
                d="M32 48H40"
                stroke="#181A1F"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <path
                d="M56 48H64"
                stroke="#181A1F"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </>
          ) : state === "alert" ? (
            <>
              <circle cx="36" cy="48" r="4.6" fill="#181A1F" />
              <circle cx="60" cy="48" r="4.6" fill="#181A1F" />
            </>
          ) : state === "waiting" ? (
            <>
              <circle cx="39" cy="48" r="3.5" fill="#181A1F" />
              <circle cx="63" cy="48" r="3.5" fill="#181A1F" />
            </>
          ) : state === "resolved" ? (
            <>
              <path
                d="M31 49Q36 43 41 49"
                stroke="#181A1F"
                strokeWidth="2.5"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M55 49Q60 43 65 49"
                stroke="#181A1F"
                strokeWidth="2.5"
                strokeLinecap="round"
                fill="none"
              />
            </>
          ) : (
            <>
              <circle cx="36" cy="48" r="3.5" fill="#181A1F" />
              <circle cx="60" cy="48" r="3.5" fill="#181A1F" />
            </>
          )}
        </g>

        {/* Mouth */}
        {!simplified ? (
          <g ref={mouthGroupRef}>
            {state === "alert" ? (
              <circle
                cx="48"
                cy="63"
                r="3.5"
                stroke="#181A1F"
                strokeWidth="2.4"
                fill="none"
              />
            ) : state === "safe" || state === "resolved" ? (
              <path
                d="M40 60Q48 67 56 60"
                stroke="#181A1F"
                strokeWidth="2.5"
                strokeLinecap="round"
                fill="none"
              />
            ) : (
              <path
                d="M42 62H54"
                stroke="#181A1F"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            )}
          </g>
        ) : null}
      </svg>
    </div>
  );
}
