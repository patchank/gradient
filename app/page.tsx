"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createGame, joinGame, triggerCleanupInactiveGames } from "@/lib/game/firestore";

const PLAYER_ID_KEY = "gradient_player_id";

function getOrCreatePlayerId(): string {
  if (typeof window === "undefined") return "";
  let id = sessionStorage.getItem(PLAYER_ID_KEY);
  if (!id) {
    id = "p_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
    sessionStorage.setItem(PLAYER_ID_KEY, id);
  }
  return id;
}

export default function HomePage() {
  const router = useRouter();
  const [nickname, setNickname] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleCreate() {
    if (!nickname.trim()) {
      setError("Enter a nickname");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const playerId = getOrCreatePlayerId();
      const { gameId, inviteCode: code } = await createGame(playerId, nickname.trim());
      triggerCleanupInactiveGames();
      router.push(`/game/${gameId}?code=${encodeURIComponent(code)}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create game");
    } finally {
      setLoading(false);
    }
  }

  async function handleJoin() {
    if (!nickname.trim() || !inviteCode.trim()) {
      setError("Enter nickname and invite code");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const playerId = getOrCreatePlayerId();
      const gameId = await joinGame(inviteCode.trim().toUpperCase(), playerId, nickname.trim());
      if (!gameId) {
        setError("Invalid or full game");
        return;
      }
      router.push(`/game/${gameId}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to join game");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center px-6 py-12 pb-24">
      <div className="w-full max-w-lg mx-auto space-y-10">
        {/* Logo + tagline */}
        <div className="flex flex-col items-center text-center">
          <img
            src="/gradient_logo.svg"
            alt="gradient"
            className="h-16 w-auto object-contain mb-3"
          />
          <p className="text-white/80 text-sm max-w-md">
            Create a beautiful mosaic while outsmarting your opponents. Play online with 2–4 players using simple room codes.
          </p>
        </div>

        {/* Nickname (shared) */}
        <div>
          <label className="block text-sm text-white/80 mb-1">Your nickname</label>
          <input
            type="text"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            placeholder="Your name"
            className="w-full px-4 py-2 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/40 focus:outline-none focus:border-white/50"
          />
        </div>

        {/* Create a room / Join a room */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-xl border border-white/20 bg-white/5 p-5 flex flex-col">
            <h2 className="text-sm font-medium text-white/90 mb-3">Create a room</h2>
            <p className="text-white/60 text-xs mb-4">Start a new game and share the code with friends.</p>
            <button
              onClick={handleCreate}
              disabled={loading}
              className="mt-auto w-full py-2.5 rounded-lg border border-white/30 text-white text-sm font-medium hover:bg-white/10 disabled:opacity-50"
            >
              Create room
            </button>
          </div>

          <div className="rounded-xl border border-white/20 bg-white/5 p-5 flex flex-col">
            <h2 className="text-sm font-medium text-white/90 mb-3">Join a room</h2>
            <p className="text-white/60 text-xs mb-3">Enter the 6-letter code from the host.</p>
            <input
              type="text"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              placeholder="Invite code"
              maxLength={6}
              className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/40 focus:outline-none focus:border-white/50 text-sm uppercase mb-3"
            />
            <button
              onClick={handleJoin}
              disabled={loading}
              className="mt-auto w-full py-2.5 rounded-lg border border-white/30 text-white text-sm font-medium hover:bg-white/10 disabled:opacity-50"
            >
              Join room
            </button>
          </div>
        </div>

        {error && (
          <p className="text-sm text-red-300 border border-red-400/30 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        {/* Rules */}
        <div className="rounded-xl border border-white/20 bg-white/5 p-5">
          <h2 className="text-sm font-medium text-white/90 mb-1">Rules</h2>
          <p className="text-white/60 text-sm mb-3">
            New to Gradient? Read the full rules before your first game.
          </p>
          <Link
            href="/rules"
            className="inline-block text-sm text-white/90 font-medium hover:text-white underline underline-offset-2"
          >
            View rules
          </Link>
        </div>

        {/* How it works */}
        <div className="rounded-xl border border-white/20 bg-white/5 p-5">
          <h2 className="text-sm font-medium text-white/90 mb-3">How it works</h2>
          <ol className="text-white/70 text-sm space-y-2 list-decimal list-inside">
            <li>Create a room and share the code.</li>
            <li>2–4 players join with nicknames.</li>
            <li>Host starts the game and turns proceed clockwise.</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
