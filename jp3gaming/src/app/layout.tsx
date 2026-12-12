import "./globals.css";
import Link from "next/link";

export const metadata = { title: "JP GAMING", description: "JP GAMING – Counter-Strike 2 esports team" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen font-sans antialiased">
        <header className="sticky top-0 z-10 border-b border-white/10 bg-black/80 backdrop-blur">
          <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
            <Link href="/" className="text-2xl font-black tracking-widest">JP<span className="text-jp"> GAMING</span></Link>
            <div className="flex gap-6 text-sm font-semibold uppercase tracking-wider text-white/70">
              <Link href="/" className="hover:text-white">Home</Link>
              <Link href="/matches" className="hover:text-white">Matches</Link>
              <Link href="/ranking" className="hover:text-white">Ranking</Link>
            </div>
          </nav>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-10">{children}</main>
        <footer className="border-t border-white/10 py-8 text-center text-xs text-white/40">© JP GAMING</footer>
      </body>
    </html>
  );
}
