import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "gradient",
  description: "Create a beautiful mosaic while outsmarting your opponents",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen font-avenir antialiased text-[var(--text-primary)] bg-transparent">
        {children}
        <footer className="fixed bottom-3 right-4 text-xs text-white/50 flex flex-col items-end gap-2">
          <span>created by patchank</span>
          <img
            src="/logo-juegos-del-panteon-gris.svg"
            alt="Juegos del Panteón"
            className="h-16 w-auto opacity-70"
          />
        </footer>
      </body>
    </html>
  );
}
