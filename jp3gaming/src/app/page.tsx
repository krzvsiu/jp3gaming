import Link from "next/link";
import { db } from "@/lib/db";
import { getRanking } from "@/lib/ranking";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [{ rows, updatedAt }, teamMatches] = await Promise.all([
    getRanking(),
    db.match.findMany({ where: { isTeamMatch: true, hidden: false }, select: { result: true } }),
  ]);
  const wins = teamMatches.filter((m) => m.result === "WIN").length;
  const elos = rows.map((r) => r.elo).filter((e): e is number => e != null);
  const stats = [
    ["Team matches", teamMatches.length || "N/A"],
    ["Wins", teamMatches.length ? wins : "N/A"],
    ["Losses", teamMatches.length ? teamMatches.length - wins : "N/A"],
    ["Win rate", teamMatches.length ? `${Math.round((wins / teamMatches.length) * 100)}%` : "N/A"],
    ["Avg ELO", elos.length ? Math.round(elos.reduce((a, b) => a + b, 0) / elos.length) : "N/A"],
    ["Top ELO", elos.length ? Math.max(...elos) : "N/A"],
  ];
  return (
    <div className="space-y-12">
      <section className="py-16 text-center">
        <h1 className="text-6xl font-black tracking-widest md:text-8xl">JP<span className="text-jp"> GAMING</span></h1>
        <p className="mt-4 text-white/60">Counter-Strike 2 competitive team</p>
        <Link href="/ranking" className="mt-8 inline-block rounded bg-jp px-6 py-3 text-sm font-bold uppercase tracking-wider hover:opacity-90">View ranking</Link>
      </section>
      <section className="grid grid-cols-2 gap-4 md:grid-cols-6">
        {stats.map(([label, value]) => (
          <div key={label as string} className="rounded-lg border border-white/10 bg-white/5 p-4 text-center">
            <div className="text-2xl font-black">{value}</div>
            <div className="mt-1 text-xs uppercase tracking-wider text-white/50">{label}</div>
          </div>
        ))}
      </section>
      <section>
        <h2 className="mb-4 text-xl font-black uppercase tracking-wider">Roster</h2>
        {rows.length === 0 ? <p className="text-white/50">No players yet.</p> : (
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-4">
            {rows.map((p) => (
              <Link key={p.id} href={`/players/${p.id}`} className="block rounded-lg border border-white/10 bg-white/5 p-4 transition hover:border-jp">
                {p.avatar && <img src={p.avatar} alt={p.nickname} className="mb-3 h-20 w-20 rounded-full object-cover" />}
                <div className="font-bold">{p.nickname}</div>
                <div className="text-sm text-white/60">Level {p.level ?? "N/A"} · {p.elo ?? "N/A"} ELO</div>
              </Link>
            ))}
          </div>
        )}
        <p className="mt-4 text-xs text-white/40">Last sync: {updatedAt ? new Date(updatedAt).toLocaleString() : "never"}</p>
      </section>
    </div>
  );
}
