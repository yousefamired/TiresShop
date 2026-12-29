import { useEffect, useRef, useState } from "react";

interface CountUpProps {
  value: number;
  duration?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  /** Use compact notation for large numbers (e.g. 1,234,567 → 1.2M). */
  compact?: boolean;
}

/** Small, dependency-free count-up animation (easeOutCubic) for dashboard stat numbers. */
export const CountUp = ({ value, duration = 900, decimals = 0, prefix = "", suffix = "", compact = false }: CountUpProps) => {
  const [display, setDisplay] = useState(0);
  const frameRef = useRef<number>();
  const startRef = useRef<number>();

  useEffect(() => {
    startRef.current = undefined;
    const from = 0;

    const step = (ts: number) => {
      if (startRef.current === undefined) startRef.current = ts;
      const progress = Math.min((ts - startRef.current) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(from + (value - from) * eased);
      if (progress < 1) frameRef.current = requestAnimationFrame(step);
    };

    frameRef.current = requestAnimationFrame(step);
    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
    };
  }, [value, duration]);

  const formatted = display.toLocaleString(
    undefined,
    compact
      ? { notation: "compact", maximumFractionDigits: 1 }
      : { minimumFractionDigits: decimals, maximumFractionDigits: decimals },
  );

  return (
    <>
      {prefix}
      {formatted}
      {suffix}
    </>
  );
};

export default CountUp;
