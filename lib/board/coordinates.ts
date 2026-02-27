import { parsePos, type Position } from "./grid";

const SQ = Math.sqrt(3);

/** Triangle side length (must match Board TILE_IMAGE_SIZE). Matches new tile assets ~180×156px. */
const S = 180;
/** Distance from triangle centroid to edge; adjacent centroids are 2*(S*sqrt(3)/6) = S*sqrt(3)/3 apart. */
const D = (S * SQ) / 3;

/**
 * Convert (q, r, face) to pixel center (x, y).
 * Layout: center (0,0,0) at (0,0); its three neighbors at
 * dir 0: (0, D), dir 1: (-D*sqrt(3)/2, -D/2), dir 2: (D*sqrt(3)/2, -D/2).
 * For point-up tiles: 0=below, 1=top-left, 2=top-right.
 * For point-down (60°, 180°, 300°): 0=above, 1=bottom-left, 2=bottom-right.
 */
export function positionToPixel(pos: Position): { x: number; y: number; face: 0 | 1 } {
  const { q, r, face } = parsePos(pos);
  let x: number, y: number;
  if (face === 0) {
    x = D * SQ * (q + r / 2);
    y = (3 * D / 2) * r;
  } else {
    x = D * SQ * (q + r / 2 + 1 / 2);
    y = (3 * D / 2) * r + D / 2;
  }
  return { x, y: -y, face };
}

/**
 * Equilateral triangle corners (reference: point-up has top-left, top-right, below; point-down has above, bottom-left, bottom-right).
 * Face 0 (point-up): pts = [top vertex, bottom-left vertex, bottom-right vertex]. Edges: below = pts[1]-pts[2], top-left = pts[0]-pts[1], top-right = pts[0]-pts[2].
 * Face 1 (point-down): pts = [bottom apex, top-left vertex, top-right vertex]. Edges: above = pts[1]-pts[2], bottom-left = pts[0]-pts[1], bottom-right = pts[0]-pts[2].
 */
export function trianglePoints(pos: Position, size: number): { x: number; y: number }[] {
  const { x: cx, y: cy, face } = positionToPixel(pos);
  const h = size * (SQ / 2); // height = side * sqrt(3)/2
  const half = size / 2;
  const cyOffset = h / 3; // centroid is 1/3 height from base
  if (face === 0) {
    return [
      { x: cx, y: cy - (h - cyOffset) },
      { x: cx - half, y: cy + cyOffset },
      { x: cx + half, y: cy + cyOffset },
    ];
  } else {
    return [
      { x: cx, y: cy + (h - cyOffset) },
      { x: cx - half, y: cy - cyOffset },
      { x: cx + half, y: cy - cyOffset },
    ];
  }
}

export function getBoardBounds(positions: Position[]): { minX: number; minY: number; width: number; height: number } {
  if (positions.length === 0) return { minX: 0, minY: 0, width: 400, height: 400 };
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const pad = D * 1.5;
  for (const pos of positions) {
    const { x, y } = positionToPixel(pos);
    minX = Math.min(minX, x - pad);
    minY = Math.min(minY, y - pad);
    maxX = Math.max(maxX, x + pad);
    maxY = Math.max(maxY, y + pad);
  }
  return {
    minX,
    minY,
    width: maxX - minX + 2 * pad,
    height: maxY - minY + 2 * pad,
  };
}
