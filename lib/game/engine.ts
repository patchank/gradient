import { posKey } from "@/lib/board/grid";
import { buildDrawPile } from "@/lib/board/tiles";
import type { Board, BoardPlacement } from "@/lib/game/validation";
import { boardFromList, canPlaceTile } from "@/lib/game/validation";
import { getAdjacentPositions } from "@/lib/board/grid";

const START_POS = posKey(0, 0, 0);
/** Placeholder only for setup-phase board; replaced by a random tile when the game starts. */
const SETUP_PLACEHOLDER_TILE_ID = "F";
/** Tokens available at game start; when exhausted, new tiles get 0 tokens. */
const TOKENS_AT_START = 40;

/** Fisher–Yates shuffle using crypto when available for unbiased randomness. */
function shuffle<T>(arr: T[]): T[] {
  const out = [...arr];
  const n = out.length;
  const need = n - 1;
  const bytes = new Uint32Array(need);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  }
  for (let i = n - 1; i > 0; i--) {
    const j = (bytes[i - 1] ?? Math.floor(Math.random() * (i + 1))) % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export type GamePhase = "setup" | "playing" | "ended";

export type Player = { id: string; nickname: string };

export type GameState = {
  gameId: string;
  inviteCode: string;
  hostId: string;
  players: Player[];
  phase: GamePhase;
  board: BoardPlacement[];
  hands: Record<string, string[]>; // playerId -> tileIds
  drawPile: string[];
  tokenCounts: Record<string, number>;
  /** Tokens still available to place on new tiles (40 at start minus those on start tile). */
  tokensRemaining: number;
  /** Unix ms when the room was created. */
  createdAt: number;
  /** Unix ms of last activity (create, join, start, place, pass). */
  lastActivityAt: number;
  currentPlayerIndex: number;
  startingTileId: string;
  winnerId: string | null;
};

export function createInitialGameState(
  gameId: string,
  inviteCode: string,
  hostId: string
): GameState {
  return {
    gameId,
    inviteCode,
    hostId,
    players: [{ id: hostId, nickname: "Host" }],
    phase: "setup",
    board: [
      {
        position: START_POS,
        tileId: SETUP_PLACEHOLDER_TILE_ID,
        rotation: 0,
        tokens: 2,
      },
    ],
    hands: {},
    drawPile: [],
    tokenCounts: {},
    tokensRemaining: 0,
    createdAt: 0,
    lastActivityAt: 0,
    currentPlayerIndex: 0,
    startingTileId: SETUP_PLACEHOLDER_TILE_ID,
    winnerId: null,
  };
}

export function startGame(state: GameState): GameState {
  const numPlayers = state.players.length;
  if (numPlayers < 2 || numPlayers > 4) return state;
  const fullPile = buildDrawPile();
  const shuffled = shuffle(fullPile);
  // Pick random starting tile from shuffled pile (not the setup placeholder).
  const startingTileId = shuffled[0]!;
  const pile = shuffled.slice(1);
  const handSize = 3;
  const hands: Record<string, string[]> = {};
  let idx = 0;
  for (const p of state.players) {
    hands[p.id] = pile.slice(idx, idx + handSize);
    idx += handSize;
  }
  const drawPile = pile.slice(numPlayers * handSize);
  const tokenCounts: Record<string, number> = {};
  for (const p of state.players) tokenCounts[p.id] = 0;
  const currentPlayerIndex = Math.floor(Math.random() * numPlayers);
  const tokensOnStartTile = 2;
  const tokensRemaining = TOKENS_AT_START - tokensOnStartTile;
  const startPlacement: BoardPlacement = {
    position: START_POS,
    tileId: startingTileId,
    rotation: 0,
    tokens: 2,
  };
  return {
    ...state,
    phase: "playing",
    startingTileId,
    board: [startPlacement],
    hands,
    drawPile,
    tokenCounts,
    tokensRemaining,
    currentPlayerIndex,
  };
}

export function getEmptyAdjacentSlots(board: Board): string[] {
  const filled = new Set(Array.from(board.keys()));
  const empty = new Set<string>();
  Array.from(filled).forEach((pos) => {
    getAdjacentPositions(pos).forEach((adj) => {
      if (!filled.has(adj)) empty.add(adj);
    });
  });
  return Array.from(empty);
}

export function hasValidPlacement(
  state: GameState,
  playerId: string
): boolean {
  const hand = state.hands[playerId] ?? [];
  const board = boardFromList(state.board);
  const slots = getEmptyAdjacentSlots(board);
  const rotations: (0 | 1 | 2 | 3 | 4 | 5)[] = [0, 1, 2, 3, 4, 5];
  for (const tileId of hand) {
    for (const pos of slots) {
      for (const rotation of rotations) {
        if (canPlaceTile(board, pos, tileId, rotation)) return true;
      }
    }
  }
  return false;
}

function getBlockedTiles(board: Board): Set<string> {
  const filled = new Set(Array.from(board.keys()));
  const blocked = new Set<string>();
  Array.from(filled).forEach((pos) => {
    const adj = getAdjacentPositions(pos);
    const hasEmpty = adj.some((a) => !filled.has(a));
    if (!hasEmpty) blocked.add(pos);
  });
  return blocked;
}

export function applyPlacement(
  state: GameState,
  playerId: string,
  position: string,
  tileId: string,
  rotation: 0 | 1 | 2 | 3 | 4 | 5
): GameState {
  const board = boardFromList(state.board);
  if (!canPlaceTile(board, position, tileId, rotation)) return state;
  const hand = [...(state.hands[playerId] ?? [])];
  const tileIdx = hand.indexOf(tileId);
  if (tileIdx === -1) return state;
  hand.splice(tileIdx, 1);
  const drawPile = [...state.drawPile];
  const drawn = drawPile.length > 0 ? drawPile.pop()! : null;
  if (drawn) hand.push(drawn);
  const handSize = 3;
  const handNormalized = hand.slice(0, handSize);

  let tokensFromTouched = 0;
  const neighbors = getAdjacentPositions(position);
  const newBoard = state.board.map((pl) => {
    if (neighbors.includes(pl.position) && pl.tokens > 0) {
      tokensFromTouched += 1;
      return { ...pl, tokens: pl.tokens - 1 };
    }
    return pl;
  });

  const tokenCounts = { ...state.tokenCounts };
  tokenCounts[playerId] = (tokenCounts[playerId] ?? 0) + tokensFromTouched;

  const tokensRemaining = state.tokensRemaining ?? (TOKENS_AT_START - 2);
  const tokensOnNewTile = Math.min(2, tokensRemaining);
  const nextTokensRemaining = tokensRemaining - tokensOnNewTile;

  newBoard.push({
    position,
    tileId,
    rotation,
    tokens: tokensOnNewTile,
  });

  const nextBoard = boardFromList(newBoard);
  const blocked = getBlockedTiles(nextBoard);
  Array.from(blocked).forEach((pos) => {
    const pl = newBoard.find((p) => p.position === pos)!;
    if (pl.tokens > 0) {
      tokenCounts[playerId] = (tokenCounts[playerId] ?? 0) + pl.tokens;
      const i = newBoard.findIndex((p) => p.position === pos);
      newBoard[i] = { ...newBoard[i], tokens: 0 };
    }
  });

  const numPlayers = state.players.length;
  const nextPlayerIndex = (state.currentPlayerIndex + 1) % numPlayers;
  const allPlaced = newBoard.length === 32;
  const winnerId = allPlaced
    ? (() => {
        let max = -1;
        let wid = "";
        for (const p of state.players) {
          const c = tokenCounts[p.id] ?? 0;
          if (c > max) {
            max = c;
            wid = p.id;
          }
        }
        return wid;
      })()
    : null;

  const hands = { ...state.hands, [playerId]: handNormalized };

  return {
    ...state,
    board: newBoard,
    hands,
    drawPile,
    tokenCounts,
    tokensRemaining: nextTokensRemaining,
    currentPlayerIndex: nextPlayerIndex,
    phase: allPlaced ? "ended" : state.phase,
    winnerId,
  };
}

export function applyPass(state: GameState, playerId: string): GameState {
  const currentId = state.players[state.currentPlayerIndex]?.id;
  if (currentId !== playerId) return state;
  const numPlayers = state.players.length;
  const nextPlayerIndex = (state.currentPlayerIndex + 1) % numPlayers;
  return {
    ...state,
    currentPlayerIndex: nextPlayerIndex,
  };
}
