"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  subscribeToGame,
  getGame,
  placeTileInFirestore,
  passInFirestore,
  startGameInFirestore,
  abandonGameInFirestore,
  triggerCleanupInactiveGames,
} from "@/lib/game/firestore";
import type { GameState } from "@/lib/game/engine";
import { getEmptyAdjacentSlots, hasValidPlacement } from "@/lib/game/engine";
import { boardFromList } from "@/lib/game/validation";
import { canPlaceTile } from "@/lib/game/validation";
import { Board } from "@/components/Board";

const PLAYER_ID_KEY = "gradient_player_id";

function getPlayerId(): string {
  if (typeof window === "undefined") return "";
  return sessionStorage.getItem(PLAYER_ID_KEY) ?? "";
}

export default function GamePage() {
  const params = useParams();
  const router = useRouter();
  const gameId = params.gameId as string;
  const [state, setState] = useState<GameState | null>(null);
  const [loading, setLoading] = useState(true);
  /** Per-tile rotation 0–5 (60° each). */
  const [tileRotations, setTileRotations] = useState<Record<string, 0 | 1 | 2 | 3 | 4 | 5>>({});
  const [actionLoading, setActionLoading] = useState(false);
  const [tilePixelSize, setTilePixelSize] = useState(120); // matches board once measured
  const [draggedTileId, setDraggedTileId] = useState<string | null>(null);
  const [draggedRotation, setDraggedRotation] = useState<0 | 1 | 2 | 3 | 4 | 5 | null>(null);
  const dragImageRef = useRef<HTMLElement | null>(null);
  const playerId = getPlayerId();

  useEffect(() => {
    let unsub: (() => void) | undefined;
    getGame(gameId)
      .then((s) => {
        setState(s ?? null);
        if (s) {
          unsub = subscribeToGame(gameId, setState);
        }
      })
      .finally(() => setLoading(false));
    return () => {
      unsub?.();
    };
  }, [gameId]);

  const board = state ? boardFromList(state.board) : new Map();
  const emptySlots = state ? getEmptyAdjacentSlots(board) : [];
  const tileForValidation = draggedTileId;
  const rotationForValidation = draggedRotation;
  const validSlots =
    state && tileForValidation != null && rotationForValidation != null
      ? emptySlots.filter((pos) => canPlaceTile(board, pos, tileForValidation, rotationForValidation))
      : [];
  const isCurrentPlayer = state && state.players[state.currentPlayerIndex]?.id === playerId;
  const canPass = state && isCurrentPlayer && !hasValidPlacement(state, playerId);

  const handleDrop = useCallback(
    async (position: string, tileId: string, rotation: 0 | 1 | 2 | 3 | 4 | 5) => {
      if (!state || !canPlaceTile(board, position, tileId, rotation)) return;
      setActionLoading(true);
      setDraggedTileId(null);
      setDraggedRotation(null);
      try {
        await placeTileInFirestore(gameId, playerId, position, tileId, rotation);
      } finally {
        setActionLoading(false);
      }
    },
    [state, gameId, playerId]
  );

  const handlePass = useCallback(async () => {
    if (!state || !canPass) return;
    setActionLoading(true);
    try {
      await passInFirestore(gameId, playerId);
    } finally {
      setActionLoading(false);
    }
  }, [state, gameId, playerId, canPass]);

  const handleStart = useCallback(async () => {
    if (!state || state.hostId !== playerId || state.phase !== "setup") return;
    setActionLoading(true);
    try {
      const ok = await startGameInFirestore(gameId, playerId);
      if (ok) triggerCleanupInactiveGames();
    } finally {
      setActionLoading(false);
    }
  }, [state, gameId, playerId]);

  const handleLogoClick = useCallback(async () => {
    if (state?.phase === "playing") {
      const ok = window.confirm(
        "This will end the game for everyone. Are you sure you want to leave?"
      );
      if (!ok) return;
    }
    setActionLoading(true);
    try {
      await abandonGameInFirestore(gameId);
      router.push("/");
    } finally {
      setActionLoading(false);
    }
  }, [state?.phase, gameId, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-white/70">Loading game…</p>
      </div>
    );
  }

  if (!state) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-white/70">Game not found.</p>
      </div>
    );
  }

  const currentPlayer = state.players[state.currentPlayerIndex];
  const rawHand = state.hands[playerId] ?? [];
  const myHand = rawHand.slice(0, 3);
  const myTokens = state.tokenCounts[playerId] ?? 0;

  return (
    <div className="min-h-screen flex flex-col p-4 md:p-6 max-w-6xl mx-auto w-full">
      <header className="flex items-center justify-between mb-4 shrink-0">
        <button
          type="button"
          onClick={handleLogoClick}
          disabled={actionLoading}
          className="flex items-center rounded-lg px-2 py-1.5 hover:bg-white/10 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-white/40"
          aria-label="Return to home (ends game for everyone)"
        >
          <img
            src="/gradient_logo.svg"
            alt="gradient"
            className="h-10 w-auto object-contain"
          />
        </button>
        {state.phase === "setup" && (
          <div className="text-sm text-white/80">
            Invite code: <strong className="text-white">{state.inviteCode}</strong>
            {state.hostId === playerId && (
              <button
                onClick={handleStart}
                disabled={actionLoading || state.players.length < 2}
                className="ml-3 px-3 py-1 rounded border border-white/30 hover:bg-white/10 disabled:opacity-50"
              >
                Start game
              </button>
            )}
          </div>
        )}
        {state.phase === "playing" && (
          <p className="text-sm text-white/80">
            Turn: <strong>{currentPlayer?.nickname ?? "—"}</strong>
            {isCurrentPlayer && <span className="ml-1 text-green-300">(you)</span>}
          </p>
        )}
      </header>

      {/* Token counts */}
      <div className="flex flex-wrap items-center gap-4 mb-4 text-sm shrink-0">
        {state.phase !== "setup" && (
          <span className="px-3 py-1 rounded border border-amber-400/40 bg-amber-500/10 text-amber-200">
            Tokens left to place: {state.tokensRemaining ?? 0}
          </span>
        )}
        {state.players.map((p) => (
          <span
            key={p.id}
            className={`px-3 py-1 rounded border ${
              p.id === currentPlayer?.id ? "border-white/50 bg-white/10" : "border-white/20"
            }`}
          >
            {p.nickname}: {state.tokenCounts[p.id] ?? 0} tokens
          </span>
        ))}
      </div>

      {state.phase === "ended" && (
        <div className="rounded-xl border border-white/30 bg-white/10 p-4 mb-4 text-center shrink-0">
          {state.winnerId ? (
            <>
              <p className="text-lg font-medium">
                Winner: {state.players.find((p) => p.id === state.winnerId)?.nickname ?? "—"}
              </p>
              <p className="text-white/70 text-sm">Game over. Most tokens wins.</p>
            </>
          ) : (
            <p className="text-lg font-medium text-white/90">Game ended.</p>
          )}
        </div>
      )}

      {/* Board + Hand side by side when playing (current player), else board only */}
      <div className="flex flex-1 gap-6 items-start min-h-0 min-w-0">
        <div className="flex flex-col items-center min-w-0 flex-1">
          <Board
            placements={state.board}
            phase={state.phase}
            availableSlots={emptySlots}
            validSlots={validSlots}
            onDrop={handleDrop}
            onTilePixelSize={setTilePixelSize}
          />
        </div>

        {/* Your hand — right column when playing */}
        {state.phase === "playing" && (
          <div className="rounded-xl border border-white/20 bg-white/5 p-4 shrink-0 w-80 flex flex-col">
            <p className="text-sm text-white/70 mb-2">
              {isCurrentPlayer
                ? "Your hand — rotate a tile if needed, then drag it onto a highlighted slot to place"
                : `Your hand — waiting for ${currentPlayer?.nickname ?? "opponent"}…`}
            </p>
            <div
              className={`flex flex-wrap items-center gap-4 ${!isCurrentPlayer ? "pointer-events-none opacity-60" : ""}`}
            >
            {myHand.map((tileId) => {
              const rotation = tileRotations[tileId] ?? 0;
              return (
                <div
                  key={`${tileId}-${myHand.indexOf(tileId)}`}
                  className={`flex flex-row items-center gap-1 p-1 ${!isCurrentPlayer ? "" : "cursor-grab active:cursor-grabbing"}`}
                >
                  <span
                    className="relative inline-block overflow-visible"
                    style={{
                      width: Math.ceil(tilePixelSize * Math.SQRT2),
                      height: Math.ceil(tilePixelSize * Math.SQRT2),
                      minWidth: Math.ceil(tilePixelSize * Math.SQRT2),
                      minHeight: Math.ceil(tilePixelSize * Math.SQRT2),
                    }}
                    draggable={!!isCurrentPlayer}
                    onDragStart={(e) => {
                      if (!isCurrentPlayer) return;
                      setDraggedTileId(tileId);
                      setDraggedRotation(rotation as 0 | 1 | 2 | 3 | 4 | 5);
                      e.dataTransfer.setData(
                        "application/json",
                        JSON.stringify({ tileId, rotation })
                      );
                      e.dataTransfer.effectAllowed = "copy";
                      const size = tilePixelSize;
                      const imgEl = e.currentTarget.querySelector("img");
                      const wrapperSize = Math.ceil(size * Math.SQRT2);
                      const wrapper = document.createElement("div");
                      wrapper.style.cssText = `position:fixed;left:0;top:0;width:${wrapperSize}px;height:${wrapperSize}px;overflow:visible;box-sizing:border-box;z-index:99999;opacity:0.001;pointer-events:none;display:flex;align-items:center;justify-content:center;`;
                      const inner = document.createElement("div");
                      inner.style.cssText = `width:${size}px;height:${size}px;flex-shrink:0;transform:rotate(${rotation * 60}deg);transform-origin:50% 65%;display:flex;align-items:center;justify-content:center;box-sizing:border-box;`;
                      const img = imgEl?.cloneNode(true);
                      if (img instanceof HTMLImageElement) {
                        img.style.cssText = "width:100%;height:100%;object-fit:contain;display:block;";
                        img.draggable = false;
                        inner.appendChild(img);
                        wrapper.appendChild(inner);
                        document.body.appendChild(wrapper);
                        dragImageRef.current = wrapper;
                        const centroidY = Math.round(wrapperSize / 2 + 0.15 * size);
                        e.dataTransfer.setDragImage(wrapper, wrapperSize / 2, centroidY);
                      }
                    }}
                    onDragEnd={() => {
                      if (dragImageRef.current?.parentNode) {
                        dragImageRef.current.parentNode.removeChild(dragImageRef.current);
                        dragImageRef.current = null;
                      }
                      setDraggedTileId(null);
                      setDraggedRotation(null);
                    }}
                  >
                    <span
                      className="absolute block pointer-events-none"
                      style={{
                        width: tilePixelSize,
                        height: tilePixelSize,
                        left: "50%",
                        top: "50%",
                        transform: `translate(-50%, -65%) rotate(${rotation * 60}deg)`,
                        transformOrigin: "50% 65%",
                      }}
                    >
                      <img
                        src={`/tiles/${tileId}.png`}
                        alt={`Tile ${tileId}`}
                        className="object-contain w-full h-full block"
                        width={tilePixelSize}
                        height={tilePixelSize}
                        draggable={false}
                      />
                    </span>
                  </span>
                  {isCurrentPlayer && (
                    <button
                      type="button"
                      className="p-0.5 hover:opacity-80 focus:outline-none shrink-0"
                      onClick={(e) => {
                        e.stopPropagation();
                        setTileRotations((prev) => ({
                          ...prev,
                          [tileId]: ((prev[tileId] ?? 0) + 1) % 6 as 0 | 1 | 2 | 3 | 4 | 5,
                        }));
                      }}
                      aria-label="Rotate tile clockwise"
                    >
                      <img
                        src="/rotate-option.svg"
                        alt=""
                        className="w-5 h-5"
                      />
                    </button>
                  )}
                </div>
              );
            })}
            {canPass && (
              <button
                onClick={handlePass}
                disabled={!isCurrentPlayer || actionLoading}
                className="px-4 py-2 rounded-lg border border-amber-400/50 text-amber-200 font-medium disabled:opacity-50"
              >
                Pass
              </button>
            )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
