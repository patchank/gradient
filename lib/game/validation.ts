import type { Position } from "@/lib/board/grid";
import { getAdjacentPositions, getEdgeIndexToward, parsePos } from "@/lib/board/grid";
import { getEdges, edgesMatchMirror } from "@/lib/board/tiles";

export type RotationStep = 0 | 1 | 2 | 3 | 4 | 5;

export type BoardPlacement = {
  position: Position;
  tileId: string;
  rotation: RotationStep;
  tokens: number;
};

export type Board = Map<Position, BoardPlacement>;

export function boardFromList(placements: BoardPlacement[]): Board {
  const map = new Map<Position, BoardPlacement>();
  for (const p of placements) map.set(p.position, map.get(p.position) ?? p);
  return map;
}

/**
 * Valid placement rules (mirror value = side with vertices interchanged, e.g. 1-2 is mirror of 2-1):
 * - New on top-right of existing → new bottom-left has mirror value of existing top-right.
 * - New on top-left of existing → new bottom-right has mirror value of existing top-left.
 * - New above existing → new below has mirror value of existing above.
 * - New on bottom-left of existing → new top-right has mirror value of existing bottom-left.
 * - New on bottom-right of existing → new top-left has mirror value of existing bottom-right.
 * - New below existing → new above has mirror value of existing below.
 *
 * We use orientation (face) for slot compatibility; edge values at each RSP come from getEdges. Rotation is not used for label placement.
 */
export function canPlaceTile(
  board: Board,
  position: Position,
  tileId: string,
  rotation: RotationStep
): boolean {
  if (board.has(position)) return false;
  const { face } = parsePos(position);
  if (rotation % 2 !== face) return false;
  const myEdges = getEdges(tileId, rotation);
  if (!myEdges) return false;
  const neighbors = getAdjacentPositions(position);
  let hasOneNeighbor = false;
  for (const adjPos of neighbors) {
    const placement = board.get(adjPos);
    if (!placement) continue;
    hasOneNeighbor = true;
    const myEdgeIdx = getEdgeIndexToward(position, adjPos);
    const theirEdgeIdx = getEdgeIndexToward(adjPos, position);
    if (myEdgeIdx == null || theirEdgeIdx == null) return false;
    const theirEdges = getEdges(placement.tileId, placement.rotation);
    if (!theirEdges) return false;
    if (!edgesMatchMirror(myEdges[myEdgeIdx]!, theirEdges[theirEdgeIdx]!)) return false;
  }
  return hasOneNeighbor;
}
