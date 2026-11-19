/**
 * Dependency-free charts rendered on the server (plain divs).
 * No client JavaScript is shipped for them.
 */

type Point = { label: string; value: number };

export function BarChart({
  data,
  formatValue = (n) => String(n),
  formatLabel = (l) => l,
  ariaLabel,
  heightClass = "h-40",
}: {
  data: Point[];
  formatValue?: (n: number) => string;
  formatLabel?: (l: string) => string;
  ariaLabel: string;
  heightClass?: string;
}) {
  const max = Math.max(...data.map((d) => d.value), 0);
  const total = data.reduce((sum, d) => sum + d.value, 0);

  if (data.length === 0 || total === 0) {
    return (
      <div
        className={`flex ${heightClass} items-center justify-center rounded-md border border-dashed border-border text-sm text-muted-foreground`}
      >
        No data yet
      </div>
    );
  }

  return (
    <div>
      <div className="mb-1 flex justify-between text-[11px] text-muted-foreground">
        <span>{formatValue(max)}</span>
        <span>peak</span>
      </div>
      <div
        role="img"
        aria-label={ariaLabel}
        className={`flex ${heightClass} items-end gap-[3px] border-b border-border`}
      >
        {data.map((d) => (
          <div
            key={d.label}
            title={`${formatLabel(d.label)}: ${formatValue(d.value)}`}
            className="flex h-full min-w-0 flex-1 items-end"
          >
            <div
              className="w-full rounded-t-sm bg-primary/80 transition-colors hover:bg-primary"
              style={{
                height: d.value > 0 ? `${Math.max((d.value / max) * 100, 3)}%` : "0%",
              }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-[11px] text-muted-foreground">
        <span>{formatLabel(data[0].label)}</span>
        <span>{formatLabel(data[data.length - 1].label)}</span>
      </div>
    </div>
  );
}

/** Horizontal bars, each scaled against `max` (defaults to the largest value). */
export function HorizontalBars({
  data,
  max,
  formatValue = (n) => String(n),
}: {
  data: Point[];
  max?: number;
  formatValue?: (n: number) => string;
}) {
  const top = max ?? Math.max(...data.map((d) => d.value), 0);

  return (
    <ul className="space-y-3">
      {data.map((d) => {
        const pct = top > 0 ? (d.value / top) * 100 : 0;
        return (
          <li key={d.label}>
            <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
              <span className="text-muted-foreground">{d.label}</span>
              <span className="font-medium tabular-nums">{formatValue(d.value)}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full bg-primary"
                style={{ width: `${Math.min(pct, 100)}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
