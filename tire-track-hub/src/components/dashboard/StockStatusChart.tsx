export interface StockSlice {
  name: string;
  value: number;
  color: string;
}

/** Lightweight, dependency-free stock-health donut (in-stock / low / critical). */
export const StockStatusChart = ({ data }: { data: StockSlice[] }) => {
  const total = data.reduce((acc, d) => acc + d.value, 0);
  const size = 168;
  const stroke = 26;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const cx = size / 2;
  const cy = size / 2;

  let offset = 0;

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:gap-6">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" role="img" aria-label="Stock status">
          <circle cx={cx} cy={cy} r={r} fill="none" stroke="hsl(var(--muted))" strokeWidth={stroke} />
          {total > 0 &&
            data.map((d, i) => {
              const dash = (d.value / total) * c;
              const el = (
                <circle
                  key={i}
                  cx={cx}
                  cy={cy}
                  r={r}
                  fill="none"
                  stroke={d.color}
                  strokeWidth={stroke}
                  strokeDasharray={`${dash} ${c - dash}`}
                  strokeDashoffset={-offset}
                >
                  <title>{`${d.name}: ${d.value}`}</title>
                </circle>
              );
              offset += dash;
              return el;
            })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold tracking-tight text-foreground">{total}</span>
          <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Items</span>
        </div>
      </div>

      <div className="w-full space-y-2.5">
        {data.map((d) => (
          <div key={d.name} className="flex items-center justify-between gap-3 text-sm">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: d.color }} />
              <span className="text-muted-foreground">{d.name}</span>
            </div>
            <span className="font-semibold text-foreground">{d.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default StockStatusChart;
