/** Small, dependency free SVG charts. Both carry a text label for screen readers. */

export interface Point {
  label: string;
  value: number;
}

export function LineChart({ points, ariaLabel }: { points: Point[]; ariaLabel: string }) {
  const W = 640;
  const H = 240;
  const pad = { l: 40, r: 16, t: 16, b: 32 };
  const iw = W - pad.l - pad.r;
  const ih = H - pad.t - pad.b;
  const x = (i: number) => pad.l + (points.length === 1 ? iw / 2 : (i / (points.length - 1)) * iw);
  const y = (v: number) => pad.t + ih - (Math.max(0, Math.min(100, v)) / 100) * ih;
  const line = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`).join(" ");
  const area = points.length > 1 ? `${line} L${x(points.length - 1).toFixed(1)} ${pad.t + ih} L${x(0).toFixed(1)} ${pad.t + ih} Z` : "";
  const every = Math.max(1, Math.ceil(points.length / 5));
  return (
    <svg className="sx-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={ariaLabel}>
      {[0, 25, 50, 75, 100].map((g) => (
        <g key={g}>
          <line x1={pad.l} x2={W - pad.r} y1={y(g)} y2={y(g)} stroke="var(--line)" strokeWidth="1" />
          <text x={pad.l - 8} y={y(g) + 4} textAnchor="end" fontSize="12" fill="var(--mut)">
            {g}
          </text>
        </g>
      ))}
      {area && <path d={area} fill="var(--accent)" opacity="0.1" />}
      {points.length > 1 && <path d={line} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />}
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(p.value)} r="4.5" fill="var(--card)" stroke="var(--accent)" strokeWidth="2.5">
            <title>{`${p.label}: ${p.value}`}</title>
          </circle>
          {i % every === 0 && (
            <text x={x(i)} y={H - 8} textAnchor="middle" fontSize="12" fill="var(--mut)">
              {p.label}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}

export function BarChart({ bars, ariaLabel, format = (n: number) => String(n) }: { bars: Point[]; ariaLabel: string; format?: (n: number) => string }) {
  const W = 640;
  const H = 200;
  const pad = { l: 8, r: 8, t: 20, b: 28 };
  const iw = W - pad.l - pad.r;
  const ih = H - pad.t - pad.b;
  const max = Math.max(1, ...bars.map((b) => b.value));
  const step = iw / Math.max(1, bars.length);
  const bw = Math.min(28, step * 0.6);
  const every = Math.max(1, Math.ceil(bars.length / 7));
  return (
    <svg className="sx-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={ariaLabel}>
      <line x1={pad.l} x2={W - pad.r} y1={pad.t + ih} y2={pad.t + ih} stroke="var(--line)" strokeWidth="1" />
      {bars.map((b, i) => {
        const h = (b.value / max) * ih;
        const cx = pad.l + step * i + step / 2;
        return (
          <g key={i}>
            <rect x={cx - bw / 2} y={pad.t + ih - h} width={bw} height={Math.max(h, b.value > 0 ? 2 : 0)} rx="4" fill={i === bars.length - 1 ? "var(--accent)" : "var(--raise2)"}>
              <title>{`${b.label}: ${format(b.value)}`}</title>
            </rect>
            {i % every === 0 && (
              <text x={cx} y={H - 8} textAnchor="middle" fontSize="12" fill="var(--mut)">
                {b.label}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
