import Link from "next/link";

export default function RulesPage() {
  return (
    <div className="min-h-screen flex flex-col px-6 py-12 pb-24 max-w-2xl mx-auto">
      <div className="mb-8">
        <Link
          href="/"
          className="inline-flex items-center text-sm text-white/70 hover:text-white"
        >
          ← Back to home
        </Link>
      </div>

      <div className="space-y-8">
        <div>
          <h1 className="text-xl font-medium text-white mb-1">Gradient — Rules</h1>
          <p className="text-white/70 text-sm">
            Create a beautiful mosaic while outsmarting your opponents.
          </p>
        </div>

        <section className="rounded-xl border border-white/20 bg-white/5 p-5 space-y-3">
          <h2 className="text-sm font-medium text-white/90">Objective</h2>
          <p className="text-white/70 text-sm">
            Become the master of the board by strategically placing tiles, collecting tokens, and outsmarting your opponents. The player with the most tokens when all tiles are placed wins the game.
          </p>
        </section>

        <section className="rounded-xl border border-white/20 bg-white/5 p-5 space-y-3">
          <h2 className="text-sm font-medium text-white/90">Components</h2>
          <ul className="text-white/70 text-sm list-disc list-inside space-y-1">
            <li>32 Gradient tiles</li>
            <li>64 Tokens (8 in each color)</li>
          </ul>
        </section>

        <section className="rounded-xl border border-white/20 bg-white/5 p-5 space-y-3">
          <h2 className="text-sm font-medium text-white/90">Setup</h2>
          <ul className="text-white/70 text-sm list-disc list-inside space-y-1">
            <li>Place a starting tile in the center of the table.</li>
            <li>Shuffle the Gradient tiles and deal three to each player.</li>
            <li>Place two tokens on the starting tile.</li>
          </ul>
        </section>

        <section className="rounded-xl border border-white/20 bg-white/5 p-5 space-y-3">
          <h2 className="text-sm font-medium text-white/90">Gameplay</h2>
          <p className="text-white/70 text-sm">A random player starts. Play proceeds clockwise.</p>
          <h3 className="text-xs font-medium text-white/80 mt-4">On your turn</h3>
          <ol className="text-white/70 text-sm space-y-2 list-decimal list-inside">
            <li>Place one of your tiles on the board adjacent to at least one existing tile, so that the colors on the sides match the adjacent tiles.</li>
            <li>Take one token from each tile your newly placed tile touches.</li>
            <li>Place two tokens on the new tile (if tokens remain).</li>
            <li>Draw a new tile from the stack.</li>
          </ol>
          <p className="text-white/60 text-sm mt-3">
            If placing a tile creates a blocked path (no valid adjacent space for a new tile), take all tokens from the blocked tile. Continue until all 32 tiles are placed.
          </p>
        </section>

        <section className="rounded-xl border border-white/20 bg-white/5 p-5 space-y-3">
          <h2 className="text-sm font-medium text-white/90">End of game</h2>
          <p className="text-white/70 text-sm">
            The game ends when all tiles are on the board. Players count their collected tokens. The player with the most tokens wins.
          </p>
        </section>

        <div className="pt-4">
          <Link
            href="/"
            className="inline-block py-2.5 px-4 rounded-lg border border-white/30 text-white text-sm font-medium hover:bg-white/10"
          >
            Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}
