export const DUR = {
  instant: 0.08,
  fast: 0.14,
  base: 0.22,
  stamp: 0.3,
  traceDraw: 0.32,
  scoreRoll: 0.68,
  scanline: 0.75,
} as const;

export const EASE_OUT = [0.22, 1, 0.36, 1] as const;
export const EASE_SPRING = [0.34, 1.56, 0.64, 1] as const;

export const SPRING_SNAP = {
  type: "spring",
  stiffness: 520,
  damping: 36,
} as const;

export const SPRING_BOUNCY = {
  type: "spring",
  stiffness: 380,
  damping: 20,
} as const;

export const SPRING_SOFT = {
  type: "spring",
  stiffness: 200,
  damping: 28,
} as const;
