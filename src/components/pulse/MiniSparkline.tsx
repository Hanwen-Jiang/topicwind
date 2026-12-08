export function MiniSparkline({
  values,
  highlightPositive = true,
}: {
  values: number[];
  highlightPositive?: boolean;
}) {
  const safe = values.length >= 2 ? values : [0, 0, 0, 0, 0, 0];
  const min = Math.min(...safe);
  const max = Math.max(...safe);
  const range = Math.max(1e-6, max - min);
  const w = 128;
  const h = 38;
  const padX = 4;
  const padY = 5;

  const pts = safe.map((v, i) => {
    const x = padX + (i / (safe.length - 1)) * (w - padX * 2);
    const y = h - padY - ((v - min) / range) * (h - padY * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const lastPt = pts[pts.length - 1].split(",");
  const strokeColor = highlightPositive ? "#0D9488" : "#64748B";

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="h-9 w-28 shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <polyline
        fill="none"
        stroke={strokeColor}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={pts.join(" ")}
      />
      <circle
        cx={lastPt[0]}
        cy={lastPt[1]}
        r="2.8"
        fill={strokeColor}
      />
    </svg>
  );
}
