import { useEffect, useRef, useState } from "react";

export interface RevenuePoint {
  label: string;
  revenue: number;
  orders: number;
}

/** Measure the container width so the SVG renders at true pixel coordinates (no distortion). */
const useWidth = () => {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => setWidth(entries[0].contentRect.width));
    ro.observe(el);
    setWidth(el.getBoundingClientRect().width);
    return () => ro.disconnect();
  }, []);
  return { ref, width };
};

const fmtK = (v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : `${Math.round(v)}`);

/** Lightweight, dependency-free revenue area chart (theme-aware via CSS variables). */
export const RevenueChart = ({ data }: { data: RevenuePoint[] }) => {
  const { ref, width } = useWidth();
  const height = 240;
  const padL = 46;
  const padR = 14;
  const padT = 12;
  const padB = 26;
  const plotW = Math.max(width - padL - padR, 0);
  const plotH = height - padT - padB;
  const n = data.length;
  const maxRevenue = Math.max(1, ...data.map((d) => d.revenue));

  const x = (i: number) => padL + (n <= 1 ? plotW / 2 : (i * plotW) / (n - 1));
  const y = (v: number) => padT + plotH - (v / maxRevenue) * plotH;

  const linePath = data.map((d, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(d.revenue).toFixed(1)}`).join(" ");
  const areaPath = n > 0 ? `${linePath} L${x(n - 1).toFixed(1)},${padT + plotH} L${x(0).toFixed(1)},${padT + plotH} Z` : "";
  const grid = [0, 0.25, 0.5, 0.75, 1];
  const labelStep = Math.max(1, Math.ceil(n / 7));

  return (
    <div ref={ref} className="w-full" style={{ height }}>
      {n === 0 ? (
        <div className="flex h-full items-center justify-center text-sm text-muted-foreground">—</div>
      ) : (
        width > 0 && (
          <svg width={width} height={height} role="img" aria-label="Revenue trend">
            <defs>
              <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.35" />
                <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0" />
              </linearGradient>
            </defs>
            {grid.map((g, i) => {
              const gy = padT + plotH - g * plotH;
              return (
                <g key={i}>
                  <line x1={padL} y1={gy} x2={width - padR} y2={gy} stroke="hsl(var(--border))" strokeDasharray="3 3" />
                  <text x={padL - 8} y={gy + 3} textAnchor="end" fontSize="10" fill="hsl(var(--muted-foreground))">
                    {fmtK(g * maxRevenue)}
                  </text>
                </g>
              );
            })}
            {areaPath && <path d={areaPath} fill="url(#revenueFill)" />}
            <path d={linePath} fill="none" stroke="hsl(var(--primary))" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
            {data.map((d, i) => (
              <circle key={i} cx={x(i)} cy={y(d.revenue)} r="3" fill="hsl(var(--primary))" stroke="hsl(var(--card))" strokeWidth="1.5">
                <title>{`${d.label}: ${d.revenue.toLocaleString()} EGP`}</title>
              </circle>
            ))}
            {data.map((d, i) =>
              i % labelStep === 0 || i === n - 1 ? (
                <text key={i} x={x(i)} y={height - 8} textAnchor="middle" fontSize="10" fill="hsl(var(--muted-foreground))">
                  {d.label}
                </text>
              ) : null,
            )}
          </svg>
        )
      )}
    </div>
  );
};

export default RevenueChart;
