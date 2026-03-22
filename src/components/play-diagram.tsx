"use client";

import type { PlayDiagram } from "@/lib/types";

const FIELD_GREEN = "#2d5a27";
const FIELD_LINE = "rgba(255,255,255,0.3)";
const YARD_LINE = "rgba(255,255,255,0.15)";

interface PlayDiagramProps {
  diagram: PlayDiagram;
  className?: string;
}

export function PlayDiagramView({ diagram, className }: PlayDiagramProps) {
  const width = 600;
  const height = 400;
  const padding = 20;
  const fieldWidth = width - padding * 2;
  const fieldHeight = height - padding * 2;

  function toX(pct: number) {
    return padding + (pct / 100) * fieldWidth;
  }

  function toY(pct: number) {
    // Invert Y so 0 is at the bottom (line of scrimmage)
    return padding + ((100 - pct) / 100) * fieldHeight;
  }

  function buildPath(points: { x: number; y: number }[]) {
    if (points.length < 2) return "";
    return points
      .map((p, i) => `${i === 0 ? "M" : "L"} ${toX(p.x)} ${toY(p.y)}`)
      .join(" ");
  }

  return (
    <div className={className}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full rounded-lg border border-border"
      >
        {/* Field background */}
        <rect
          x={padding}
          y={padding}
          width={fieldWidth}
          height={fieldHeight}
          fill={FIELD_GREEN}
          rx={4}
        />

        {/* Yard lines */}
        {Array.from({ length: 11 }, (_, i) => {
          const y = padding + (i / 10) * fieldHeight;
          return (
            <line
              key={`yard-${i}`}
              x1={padding}
              y1={y}
              x2={padding + fieldWidth}
              y2={y}
              stroke={i === 8 ? FIELD_LINE : YARD_LINE}
              strokeWidth={i === 8 ? 2 : 1}
            />
          );
        })}

        {/* Hash marks */}
        {Array.from({ length: 11 }, (_, i) => {
          const y = padding + (i / 10) * fieldHeight;
          return (
            <g key={`hash-${i}`}>
              <line
                x1={toX(33)}
                y1={y - 3}
                x2={toX(33)}
                y2={y + 3}
                stroke={YARD_LINE}
                strokeWidth={1}
              />
              <line
                x1={toX(67)}
                y1={y - 3}
                x2={toX(67)}
                y2={y + 3}
                stroke={YARD_LINE}
                strokeWidth={1}
              />
            </g>
          );
        })}

        {/* LOS label */}
        <text
          x={padding + 4}
          y={toY(0) - 6}
          fill="rgba(255,255,255,0.4)"
          fontSize={9}
          fontFamily="var(--font-mono)"
        >
          LOS
        </text>

        {/* Routes */}
        {diagram.routes?.map((route, i) => (
          <path
            key={`route-${i}`}
            d={buildPath(route.path)}
            fill="none"
            stroke={
              route.type === "pass"
                ? "#60a5fa"
                : route.type === "run"
                  ? "#fbbf24"
                  : "#94a3b8"
            }
            strokeWidth={2}
            strokeDasharray={route.type === "pass" ? "6,3" : undefined}
            markerEnd={route.type !== "block" ? "url(#arrowhead)" : undefined}
          />
        ))}

        {/* Ball carrier path */}
        {diagram.ballCarrierPath && diagram.ballCarrierPath.length > 1 && (
          <path
            d={buildPath(diagram.ballCarrierPath)}
            fill="none"
            stroke="#f97316"
            strokeWidth={3}
            markerEnd="url(#arrowhead-orange)"
          />
        )}

        {/* Offense players */}
        {diagram.offensePlayers.map((player) => (
          <g key={player.id}>
            <circle
              cx={toX(player.x)}
              cy={toY(player.y)}
              r={12}
              fill="#1e40af"
              stroke="#3b82f6"
              strokeWidth={2}
            />
            <text
              x={toX(player.x)}
              y={toY(player.y) + 1}
              textAnchor="middle"
              dominantBaseline="middle"
              fill="white"
              fontSize={8}
              fontWeight="bold"
              fontFamily="var(--font-mono)"
            >
              {player.label}
            </text>
          </g>
        ))}

        {/* Defense players */}
        {diagram.defensePlayers.map((player) => (
          <g key={player.id}>
            <rect
              x={toX(player.x) - 12}
              y={toY(player.y) - 12}
              width={24}
              height={24}
              rx={4}
              fill="#991b1b"
              stroke="#ef4444"
              strokeWidth={2}
            />
            <text
              x={toX(player.x)}
              y={toY(player.y) + 1}
              textAnchor="middle"
              dominantBaseline="middle"
              fill="white"
              fontSize={8}
              fontWeight="bold"
              fontFamily="var(--font-mono)"
            >
              {player.label}
            </text>
          </g>
        ))}

        {/* Arrow markers */}
        <defs>
          <marker
            id="arrowhead"
            markerWidth={8}
            markerHeight={6}
            refX={8}
            refY={3}
            orient="auto"
          >
            <polygon points="0 0, 8 3, 0 6" fill="#60a5fa" />
          </marker>
          <marker
            id="arrowhead-orange"
            markerWidth={8}
            markerHeight={6}
            refX={8}
            refY={3}
            orient="auto"
          >
            <polygon points="0 0, 8 3, 0 6" fill="#f97316" />
          </marker>
        </defs>
      </svg>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-full bg-blue-700 ring-1 ring-blue-500" />
          Offense
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-sm bg-red-900 ring-1 ring-red-500" />
          Defense
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-4 w-4 border-t-2 border-dashed border-blue-400" />
          Pass Route
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-4 w-4 border-t-2 border-yellow-400" />
          Run Path
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-4 w-4 border-t-2 border-orange-500" />
          Ball Carrier
        </span>
      </div>
    </div>
  );
}
