import tilesData from "@/assets/tiles.json";

export type TileDef = {
  id: string;
  quantity: number;
  vertices: [number, number, number];
  sides: [string, string, string];
};

const TILES: TileDef[] = tilesData.tiles as TileDef[];

const byId = new Map<string, TileDef>(TILES.map((t) => [t.id, t]));

export type Edge = [number, number];

/** Get vertex colors for a tile (for display). */
export function getVertices(tileId: string): [number, number, number] | null {
  const t = byId.get(tileId);
  return t ? t.vertices : null;
}

/** Parse a side string "a-b" to Edge [a, b]. */
function parseSide(side: string): Edge | null {
  const parts = side.split("-").map(Number);
  if (parts.length !== 2 || parts.some(Number.isNaN)) return null;
  return [parts[0]!, parts[1]!];
}

/**
 * Physical sides: sides[0]=left, sides[1]=right, sides[2]=bottom.
 * Point-up grid order: 0=below, 1=top-left, 2=top-right.
 * Point-down grid order: 0=above, 1=bottom-left, 2=bottom-right.
 *
 * Two rules for 60° CW:
 * 1. Point-up → Point-down: left-top→above, bottom→bottom-left, right-top→bottom-right.  [o[1], o[0], o[2]]
 * 2. Point-down → Point-up: above→top-right, bottom-right→below, bottom-left→top-left.  new[2]=above, new[0]=bottom-right, new[1]=bottom-left
 */
function buildRotationTable(): [number, number, number][] {
  const upToDown = (o: [number, number, number]) => [o[1], o[0], o[2]] as [number, number, number];
  const downToUp = (o: [number, number, number]) => [o[2], o[1], o[0]] as [number, number, number]; // below=old[2], top-left=old[1], top-right=old[0] so above→top-right
  const o0: [number, number, number] = [2, 0, 1]; // 0° point-up: below=bottom, top-left=left, top-right=right
  const o1 = upToDown(o0);   // 60°
  const o2 = downToUp(o1);   // 120°: above→top-right ✓
  const o3 = upToDown(o2);   // 180°
  const o4 = downToUp(o3);   // 240°
  const o5 = upToDown(o4);   // 300°
  return [o0, o1, o2, o3, o4, o5];
}

const ROTATION_ORDER = buildRotationTable();

export function getEdges(tileId: string, rotation: 0 | 1 | 2 | 3 | 4 | 5): [Edge, Edge, Edge] | null {
  const t = byId.get(tileId);
  if (!t?.sides || t.sides.length !== 3) return null;
  const edges: (Edge | null)[] = t.sides.map(parseSide);
  if (edges.some((e) => e === null)) return null;
  const order = ROTATION_ORDER[rotation];
  return [
    edges[order[0]!]!,
    edges[order[1]!]!,
    edges[order[2]!]!,
  ];
}

/**
 * Mirror value of a side: the side with vertices interchanged (e.g. 1-2 is mirror of 2-1).
 * Valid placement: new tile's touching side must have the mirror value of the existing tile's touching side.
 */
export function mirrorEdge(edge: Edge): Edge {
  return [edge[1], edge[0]];
}

/** Normalize edge to [min, max] for comparison. */
export function edgeKey(edge: [number, number]): string {
  return [Math.min(edge[0], edge[1]), Math.max(edge[0], edge[1])].join(",");
}

/** True when a has the mirror value of b (a === mirror(b)), i.e. valid placement rule. */
export function edgesMatchMirror(a: Edge, b: Edge): boolean {
  return a[0] === b[1] && a[1] === b[0];
}

export function edgesMatch(a: [number, number], b: [number, number]): boolean {
  return edgeKey(a) === edgeKey(b);
}

export function getAllTileIds(): string[] {
  return TILES.map((t) => t.id);
}

/** Build a flat list of tile ids (with multiplicity) for the draw pile. */
export function buildDrawPile(): string[] {
  const list: string[] = [];
  for (const t of TILES) {
    for (let i = 0; i < t.quantity; i++) list.push(t.id);
  }
  return list;
}

export { TILES };
