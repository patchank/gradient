"use client";

import { useMemo, useRef, useEffect } from "react";
import type { BoardPlacement } from "@/lib/game/validation";
import { getAdjacentPositions } from "@/lib/board/grid";
import { getBoardBounds, positionToPixel, trianglePoints } from "@/lib/board/coordinates";
import type { GamePhase } from "@/lib/game/engine";

/** Size of the tile image (triangle side length). Matches new assets ~180×156px. */
export const TILE_IMAGE_SIZE = 180;
/** Triangle height = side * sqrt(3)/2. Image is drawn in this box so it doesn't overlap adjacent slots. */
const TRIANGLE_HEIGHT = TILE_IMAGE_SIZE * (Math.sqrt(3) / 2);
/** Centroid is 2/3 height from top of triangle (1/3 from base). */
const TRIANGLE_CENTROID_Y = (TRIANGLE_HEIGHT * 2) / 3;
/** Side length of equilateral triangle placeholder to match tile images. */
const PLACEHOLDER_TRIANGLE_SIDE = TILE_IMAGE_SIZE;
/** Token circle size and spacing (for multiple tokens). */
const TOKEN_SIZE = 32;
const TOKEN_OFFSET = 24;

const INITIAL_PLACEHOLDER_IMAGE = "/tiles/initial_placeholder.png";

type Props = {
  placements: BoardPlacement[];
  /** When "setup", the single board tile shows the initial placeholder image until the game starts. */
  phase?: GamePhase;
  /** All empty positions that share at least one full side with a placed tile (rule: valid slots set). */
  availableSlots?: string[];
  /** Subset of availableSlots where the current tile+rotation can be placed (edge match). */
  validSlots?: string[];
  selectedSlot?: string | null;
  selectedTile?: string | null;
  selectedTileRotation?: number; // 0..5, same as hand
  onSlotClick?: (position: string) => void;
  /** Drag-and-drop: called when a tile is dropped on a slot. Rotation is 0–5. */
  onDrop?: (position: string, tileId: string, rotation: 0 | 1 | 2 | 3 | 4 | 5) => void;
  /** Called with the rendered tile size in px so the hand can match. */
  onTilePixelSize?: (px: number) => void;
};

export function Board({
  placements,
  phase,
  availableSlots = [],
  validSlots = [],
  selectedSlot,
  selectedTile,
  selectedTileRotation = 0,
  onSlotClick,
  onDrop,
  onTilePixelSize,
}: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const allPositions = useMemo(() => {
    const set = new Set(placements.map((p) => p.position));
    placements.forEach((p) => {
      getAdjacentPositions(p.position).forEach((adj) => set.add(adj));
    });
    return Array.from(set);
  }, [placements]);

  const { minX, minY, width, height } = useMemo(
    () => getBoardBounds(allPositions),
    [allPositions]
  );

  useEffect(() => {
    if (!onTilePixelSize || !svgRef.current || width <= 0 || height <= 0) return;
    const el = svgRef.current;
    const report = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0) return;
      const scale = Math.min(rect.width / width, rect.height / height);
      onTilePixelSize(TILE_IMAGE_SIZE * scale);
    };
    report();
    const ro = new ResizeObserver(report);
    ro.observe(el);
    return () => ro.disconnect();
  }, [width, height, onTilePixelSize]);

  const placementMap = useMemo(() => {
    const m = new Map<string, BoardPlacement>();
    placements.forEach((p) => m.set(p.position, p));
    return m;
  }, [placements]);

  /** Only positions that share a full side with a placed tile (rule: no vertex-only). */
  const edgeAdjacentEmptySlots = useMemo(() => {
    const filled = new Set(placements.map((p) => p.position));
    const empty = new Set<string>();
    placements.forEach((p) => {
      getAdjacentPositions(p.position).forEach((adj) => {
        if (!filled.has(adj)) empty.add(adj);
      });
    });
    return empty;
  }, [placements]);

  const slotsToRender = useMemo(
    () => availableSlots.filter((pos) => edgeAdjacentEmptySlots.has(pos)),
    [availableSlots, edgeAdjacentEmptySlots]
  );

  return (
    <svg
      ref={svgRef}
      viewBox={`${minX} ${minY} ${width} ${height}`}
      className="w-full max-h-[70vh]"
      style={{ maxWidth: 960 }}
    >
      {/* Placed tiles (tile images) - drawn first so empty slots can be on top for hit-testing */}
      {placements.map((pl) => {
        const { x: cx, y: cy } = positionToPixel(pl.position);
        const rot = pl.rotation * 60;
        const imgW = TILE_IMAGE_SIZE;
        const imgH = TRIANGLE_HEIGHT;
        const anchorX = imgW / 2;
        const anchorY = TRIANGLE_CENTROID_Y;
        const tileImageHref =
          phase === "setup" ? INITIAL_PLACEHOLDER_IMAGE : `/tiles/${pl.tileId}.png`;
        return (
          <g key={pl.position} style={{ pointerEvents: "none" }}>
            <g transform={`translate(${cx}, ${cy}) rotate(${rot}) translate(${-anchorX}, ${-anchorY})`}>
              <image
                href={tileImageHref}
                x={0}
                y={0}
                width={imgW}
                height={imgH}
                preserveAspectRatio="xMidYMid meet"
              />
              {phase !== "setup" &&
                Array.from({ length: pl.tokens }, (_, i) => {
                  const n = pl.tokens;
                  const dx = n === 1 ? 0 : (i - (n - 1) / 2) * TOKEN_OFFSET;
                  const x = anchorX + dx - TOKEN_SIZE / 2;
                  const y = anchorY - TOKEN_SIZE / 2;
                  return (
                    <image
                      key={i}
                      href="/circle_token.png"
                      x={x}
                      y={y}
                      width={TOKEN_SIZE}
                      height={TOKEN_SIZE}
                      preserveAspectRatio="xMidYMid meet"
                      opacity={0.6}
                      style={{ pointerEvents: "none" }}
                    />
                  );
                })}
            </g>
          </g>
        );
      })}

      {/* Empty slots on top: drop targets and optional click */}
      {slotsToRender.map((pos) => {
        const pl = placementMap.get(pos);
        if (pl) return null;
        const pts = trianglePoints(pos, PLACEHOLDER_TRIANGLE_SIDE);
        const ptsStr = pts.map((p) => `${p.x},${p.y}`).join(" ");
        const isSelected = selectedSlot === pos;
        const isValid = validSlots.includes(pos);
        return (
          <g
            key={pos}
            onClick={() => isValid && onSlotClick?.(pos)}
            onDragOver={(e) => {
              e.preventDefault();
              if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
            }}
            onDrop={(e) => {
              e.preventDefault();
              const raw = e.dataTransfer.getData("application/json");
              if (!raw || !onDrop) return;
              try {
                const { tileId, rotation } = JSON.parse(raw) as { tileId: string; rotation: number };
                if (typeof tileId === "string" && Number.isInteger(rotation) && rotation >= 0 && rotation <= 5) {
                  onDrop(pos, tileId, rotation as 0 | 1 | 2 | 3 | 4 | 5);
                }
              } catch {
                // ignore invalid drag data
              }
            }}
            className={isValid ? "cursor-pointer" : undefined}
          >
            <polygon
              points={ptsStr}
              fill={isSelected ? "rgba(255,255,255,0.25)" : isValid ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.04)"}
              stroke={isSelected ? "rgba(255,255,255,0.7)" : isValid ? "rgba(255,255,255,0.3)" : "rgba(255,255,255,0.15)"}
              strokeWidth={isSelected ? 2 : 1}
              strokeDasharray="4 2"
            />
          </g>
        );
      })}
    </svg>
  );
}
