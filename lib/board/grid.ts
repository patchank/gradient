/**
 * Triangular grid: each position is (q, r, face).
 * face 0 = point-up, face 1 = point-down.
 * Adjacent order is chosen so placement rules hold:
 * - New on top-right of existing → new.bottom_left === existing.top_right (index 1 vs 2)
 * - New on top-left of existing → new.bottom_right === existing.top_left (index 2 vs 1)
 * - New above existing → new.below === existing.above (index 0 vs 0)
 * - New on bottom-left of existing → new.top_right === existing.bottom_left (index 2 vs 1)
 * - New on bottom-right of existing → new.top_left === existing.bottom_right (index 1 vs 2)
 * - New below existing → new.above === existing.below (index 0 vs 0)
 */
export type Position = string; // "q,r,f"

export function posKey(q: number, r: number, face: 0 | 1): Position {
  return `${q},${r},${face}`;
}

export function parsePos(pos: Position): { q: number; r: number; face: 0 | 1 } {
  const [q, r, f] = pos.split(",").map(Number);
  return { q, r, face: f as 0 | 1 };
}

/** For a position, return list of adjacent position keys in grid order (see comment above). */
export function getAdjacentPositions(pos: Position): Position[] {
  const { q, r, face } = parsePos(pos);
  if (face === 0) {
    return [posKey(q, r - 1, 1), posKey(q - 1, r, 1), posKey(q, r, 1)]; // below, top-left, top-right
  } else {
    return [posKey(q, r + 1, 0), posKey(q, r, 0), posKey(q + 1, r, 0)]; // above, bottom-left, bottom-right
  }
}

/**
 * Which edge index (0, 1, 2) of `pos` touches `neighborPos`?
 * point-up → 0=below, 1=top-left, 2=top-right;
 * point-down → 0=above, 1=bottom-left, 2=bottom-right.
 */
export function getEdgeIndexToward(pos: Position, neighborPos: Position): number | null {
  const adj = getAdjacentPositions(pos);
  const idx = adj.indexOf(neighborPos);
  return idx >= 0 ? idx : null;
}

export const ROTATIONS = [0, 1, 2] as const;
