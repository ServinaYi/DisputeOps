"use client";

import React, { useEffect, useState } from "react";
import { animate } from "motion/react";
import { useDisputeStore } from "@/store/useDisputeStore";

export function AnimatedNumber({
  value,
  formatter = (n) => Math.round(n).toString(),
  className = "",
}: {
  value: number;
  formatter?: (n: number) => string;
  className?: string;
}) {
  const reducedMotion = useDisputeStore((s) => s.reducedMotion);
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (reducedMotion) {
      setDisplay(value);
      return;
    }

    const controls = animate(display, value, {
      type: "spring",
      stiffness: 200,
      damping: 28,
      onUpdate: (latest) => setDisplay(latest),
    });

    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, reducedMotion]);

  return (
    <span className={`tabular-nums ${className}`}>{formatter(display)}</span>
  );
}
