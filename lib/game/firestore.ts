import {
  doc,
  setDoc,
  getDoc,
  updateDoc,
  onSnapshot,
  collection,
  query,
  where,
  getDocs,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { GameState } from "@/lib/game/engine";
import {
  createInitialGameState,
  startGame,
  applyPlacement,
  applyPass,
} from "@/lib/game/engine";

const GAMES = "games";
const HAND_SIZE = 3;

function gameRef(gameId: string) {
  return doc(db, GAMES, gameId);
}

export type GameDoc = Omit<GameState, "board"> & {
  board: Array<{
    position: string;
    tileId: string;
    rotation: number;
    tokens: number;
  }>;
};

function toGameState(d: GameDoc): GameState {
  const hands = d.hands ?? {};
  const normalizedHands: Record<string, string[]> = {};
  for (const [pid, tiles] of Object.entries(hands)) {
    normalizedHands[pid] = (tiles ?? []).slice(0, HAND_SIZE);
  }
  return {
    ...d,
    hands: normalizedHands,
    createdAt: d.createdAt ?? 0,
    lastActivityAt: d.lastActivityAt ?? 0,
    board: d.board.map((b) => ({
      ...b,
      rotation: b.rotation as 0 | 1 | 2 | 3 | 4 | 5,
    })),
  };
}

function toDoc(s: GameState): GameDoc {
  return {
    ...s,
    board: s.board.map((b) => ({ ...b, rotation: b.rotation })),
  };
}

const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateInviteCode(): string {
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += CHARS[Math.floor(Math.random() * CHARS.length)];
  }
  return code;
}

export async function createGame(
  hostId: string,
  hostNickname: string
): Promise<{ gameId: string; inviteCode: string }> {
  const gameRef_ = doc(collection(db, GAMES));
  const gameId = gameRef_.id;
  let code = generateInviteCode().toUpperCase();
  for (let attempt = 0; attempt < 10; attempt++) {
    const existing = await getDocs(
      query(collection(db, GAMES), where("inviteCode", "==", code))
    );
    if (existing.empty) break;
    code = generateInviteCode().toUpperCase();
  }
  const state = createInitialGameState(gameId, code, hostId);
  state.players[0]!.nickname = hostNickname;
  const now = Date.now();
  state.createdAt = now;
  state.lastActivityAt = now;
  await setDoc(gameRef(gameId), toDoc(state));
  return { gameId, inviteCode: code };
}

export async function joinGame(
  code: string,
  playerId: string,
  nickname: string
): Promise<string | null> {
  const normalized = code.trim().toUpperCase();
  const snap = await getDocs(
    query(collection(db, GAMES), where("inviteCode", "==", normalized))
  );
  const gameDoc = snap.docs[0];
  if (!gameDoc) return null;
  const gameId = gameDoc.id;
  const data = gameDoc.data() as GameDoc;
  if (!data || data.phase !== "setup") return null;
  if (data.players.some((p) => p.id === playerId)) return gameId;
  if (data.players.length >= 4) return null;
  const players = [...data.players, { id: playerId, nickname }];
  await updateDoc(gameRef(gameId), { players, lastActivityAt: Date.now() });
  return gameId;
}

export async function startGameInFirestore(
  gameId: string,
  hostId: string
): Promise<boolean> {
  const snap = await getDoc(gameRef(gameId));
  const data = snap.data() as GameDoc | undefined;
  if (!data || data.phase !== "setup" || data.hostId !== hostId) return false;
  if (data.players.length < 2 || data.players.length > 4) return false;
  const state = toGameState(data);
  const next = startGame(state);
  await setDoc(gameRef(gameId), toDoc({ ...next, lastActivityAt: Date.now() }));
  return true;
}

export async function placeTileInFirestore(
  gameId: string,
  playerId: string,
  position: string,
  tileId: string,
  rotation: 0 | 1 | 2 | 3 | 4 | 5
): Promise<boolean> {
  const snap = await getDoc(gameRef(gameId));
  const data = snap.data() as GameDoc | undefined;
  if (!data || data.phase !== "playing") return false;
  const state = toGameState(data);
  const currentId = state.players[state.currentPlayerIndex]?.id;
  if (currentId !== playerId) return false;
  const next = applyPlacement(state, playerId, position, tileId, rotation);
  if (next === state) return false;
  await setDoc(gameRef(gameId), toDoc({ ...next, lastActivityAt: Date.now() }));
  return true;
}

export async function passInFirestore(
  gameId: string,
  playerId: string
): Promise<boolean> {
  const snap = await getDoc(gameRef(gameId));
  const data = snap.data() as GameDoc | undefined;
  if (!data || data.phase !== "playing") return false;
  const state = toGameState(data);
  const currentId = state.players[state.currentPlayerIndex]?.id;
  if (currentId !== playerId) return false;
  const next = applyPass(state, playerId);
  await setDoc(gameRef(gameId), toDoc({ ...next, lastActivityAt: Date.now() }));
  return true;
}

export function subscribeToGame(
  gameId: string,
  onUpdate: (state: GameState) => void
): Unsubscribe {
  return onSnapshot(gameRef(gameId), (snap) => {
    const data = snap.data() as GameDoc | undefined;
    if (data) onUpdate(toGameState(data));
  });
}

export async function getGame(gameId: string): Promise<GameState | null> {
  const snap = await getDoc(gameRef(gameId));
  const data = snap.data() as GameDoc | undefined;
  return data ? toGameState(data) : null;
}

/** End the game for everyone in the room (e.g. when a player leaves via logo). */
export async function abandonGameInFirestore(gameId: string): Promise<boolean> {
  const snap = await getDoc(gameRef(gameId));
  const data = snap.data() as GameDoc | undefined;
  if (!data) return false;
  await updateDoc(gameRef(gameId), {
    phase: "ended",
    winnerId: null,
    lastActivityAt: Date.now(),
  });
  return true;
}

/** Fire-and-forget: trigger server cleanup of games inactive for 2+ hours. Call after create or start game. */
export function triggerCleanupInactiveGames(): void {
  if (typeof window === "undefined") return;
  fetch("/api/cleanup-inactive-games", { method: "POST" }).catch(() => {});
}
