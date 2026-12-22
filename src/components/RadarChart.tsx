interface RadarSeries {
  name: string;
  color: string;
  axes: { label: string; value: number; rawLabel: string }[];
}

interface RadarChartProps {
  series: RadarSeries[];
  size?: number;
}

export function RadarChart({ series, size = 280 }: RadarChartProps) {
  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.34;
  const levels = [0.25, 0.5, 0.75, 1];
  const baseAxes = series[0]?.axes || [];
  const count = baseAxes.length || 6;

  const pointAt = (index: number, ratio: number) => {
    const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
    return {
      x: cx + Math.cos(angle) * radius * ratio,
      y: cy + Math.sin(angle) * radius * ratio,
    };
  };

  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="w-full max-w-[300px] h-auto select-none"
        role="img"
        aria-label="球员六维能力雷达图"
      >
        {/* Concentric web polygons */}
        {levels.map((lvl) => {
          const pts = Array.from({ length: count }, (_, i) => {
            const p = pointAt(i, lvl);
            return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
          }).join(' ');
          return (
            <polygon
              key={lvl}
              points={pts}
              fill={lvl === 1 ? 'rgba(30,41,59,0.35)' : 'none'}
              stroke="rgba(148,163,184,0.18)"
              strokeWidth={1}
            />
          );
        })}

        {/* Axis lines */}
        {baseAxes.map((axis, i) => {
          const p = pointAt(i, 1);
          return (
            <line
              key={axis.label}
              x1={cx}
              y1={cy}
              x2={p.x}
              y2={p.y}
              stroke="rgba(148,163,184,0.18)"
              strokeWidth={1}
            />
          );
        })}

        {/* Data polygons */}
        {series.map((s) => {
          const pts = s.axes
            .map((a, i) => {
              const p = pointAt(i, Math.max(0.04, Math.min(1, a.value / 100)));
              return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
            })
            .join(' ');
          return (
            <g key={s.name}>
              <polygon
                points={pts}
                fill={s.color}
                fillOpacity={series.length > 1 ? 0.22 : 0.3}
                stroke={s.color}
                strokeWidth={2.2}
                strokeLinejoin="round"
              />
              {s.axes.map((a, i) => {
                const p = pointAt(i, Math.max(0.04, Math.min(1, a.value / 100)));
                return (
                  <circle
                    key={`${s.name}-${a.label}`}
                    cx={p.x}
                    cy={p.y}
                    r={3.5}
                    fill={s.color}
                    stroke="#0b1120"
                    strokeWidth={1.5}
                  />
                );
              })}
            </g>
          );
        })}

        {/* Labels */}
        {baseAxes.map((axis, i) => {
          const lp = pointAt(i, 1.24);
          return (
            <g key={`lbl-${axis.label}`}>
              <text
                x={lp.x}
                y={lp.y - (series.length === 1 ? 4 : 0)}
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-slate-200 text-[12px] font-semibold"
              >
                {axis.label}
              </text>
              {series.length === 1 && (
                <text
                  x={lp.x}
                  y={lp.y + 12}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  className="fill-amber-400 text-[11px] font-bold tabular-nums"
                >
                  {axis.rawLabel}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {series.length > 1 && (
        <div className="flex flex-wrap items-center justify-center gap-4 mt-2 text-xs">
          {series.map((s) => (
            <div key={s.name} className="flex items-center gap-1.5 text-slate-300">
              <span
                className="inline-block w-3 h-3 rounded-sm"
                style={{ backgroundColor: s.color }}
              />
              <span className="font-medium">{s.name}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
