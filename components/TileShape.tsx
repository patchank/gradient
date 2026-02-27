"use client";

import { getEdges } from "@/lib/board/tiles";

const EDGE_COLORS = ["#6b9bd1", "#7eb87a", "#c9a86c"]; // 0, 1, 2

type Props = {
  tileId: string;
  rotation: 0 | 1 | 2;
  size?: number;
  showTokenCount?: number;
  className?: string;
};

/** Equilateral triangle: point-up by default. Rotation 0,1,2 = 0°, 120°, 240°. */
export function TileShape({
  tileId,
  rotation,
  size = 48,
  showTokenCount,
  className = "",
}: Props) {
  const edges = getEdges(tileId, rotation);
  if (!edges) return null;

  const r = size / 2;
  const h = (size * Math.sqrt(3)) / 2;
  const cx = size;
  const cy = size;
  const angles = [0, 120, 240].map((d) => (d + rotation * 120) * (Math.PI / 180));
  const points = angles.map((a) => {
    const x = cx + r * Math.sin(a);
    const y = cy - r * Math.cos(a);
    return `${x},${y}`;
  });
  const pts = points.join(" ");

  return (
    <div className={`relative inline-block ${className}`} style={{ width: size * 2, height: size * 2 }}>
      <svg width={size * 2} height={size * 2} viewBox={`0 0 ${size * 2} ${size * 2}`}>
        <defs>
          <linearGradient id={`tile-bg-${tileId}-${rotation}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="rgba(255,255,255,0.08)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0.02)" />
          </linearGradient>
        </defs>
        <polygon
          points={pts}
          fill={`url(#tile-bg-${tileId}-${rotation})`}
          stroke="rgba(255,255,255,0.15)"
          strokeWidth="1"
        />
        {[0, 1, 2].map((i) => {
          const color = EDGE_COLORS[edges[i]?.[0] ?? 0] ?? "#888";
          const next = (i + 1) % 3;
          const x1 = cx + r * Math.sin(angles[i]);
          const y1 = cy - r * Math.cos(angles[i]);
          const x2 = cx + r * Math.sin(angles[next]);
          const y2 = cy - r * Math.cos(angles[next]);
          return (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={color}
              strokeWidth="3"
              strokeLinecap="round"
            />
          );
        })}
      </svg>
      {showTokenCount != null && showTokenCount > 0 && (
        <span
          className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white drop-shadow"
          style={{ fontSize: size * 0.35 }}
        >
          {showTokenCount}
        </span>
      )}
    </div>
  );
}
