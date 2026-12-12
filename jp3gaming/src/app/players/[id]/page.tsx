import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

const num = (v: any) => {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : null;
};
const avg = (xs: (number | null)[]) => {
  const a = xs.filter((x): x is number => x !== null);
  return a.length ? a.reduce((s, x) => s + x, 0) / a.length : null;
};
const fmt = (v: number | null, d = 2) => (v === null ? "N/A" : v.toFixed(d));

export default async function PlayerPage({ params }: { params: { id: string } }) {
  const player = await db.player.findUnique({ where: { id: params.id } });
  if (!player) notFound();

  const [snapshots, rows] = await Promise.all([
    db.playerStatistics.findMany({ where: { playerId: player.id }, orderBy: { recordedAt: "asc" } }),
    db.matchPlayer.findMany({
      where: { playerId: player.id, match: { hidden: false } },
      include: { match: true },
      orderBy: { match: { matchDate: "desc" } },
    }),
  ]);
  const latest = snapshots[snapshots.length - 1];

  const st = (r: (typeof rows)[number]) => (r.playerStatistics ?? {}) as Record<string, string>;
  const total = rows.length;
  const wins = rows.filter((r) => r.match.result === "WIN").length;
  const avgKills = avg(rows.map((r) => num(st(r)["Kills"])));
  const avgKd = avg(rows.map((r) => num(st(r)["K/D Ratio"])));
  const avgHs = avg(rows.map((r) => num(st(r)["Headshots %"])));
  const avgAdr = avg(rows.map((r) => num(st(r)["ADR"])));

  let streak = 0;
  for (const r of rows) {
    if (streak === 0 || r.match.result === rows[0].match.result) streak++;
    else break;
  }
  const streakLabel = total ? `${streak}${rows[0].match.result === "WIN" ? "W" : "L"}` : "N/A";

  const maps = new Map<string, { n: number; w: number }>();
  for (const r of rows) {
    const k = r.match.map ?? "Unknown";
    const e = maps.get(k) ?? { n: 0, w: 0 };
    e.n++;
    if (r.match.result === "WIN") e.w++;
    maps.set(k, e);
  }
  const mapRows = [...maps.entries()].sort((a, b) => b[1].n - a[1].n);

  const elos = snapshots.map((s) => s.elo).filter((e): e is number => e != null);
  let spark: string | null = null;
  if (elos.length >= 2) {
    const min = Math.min(...elos), max = Math.max(...elos), span = max - min || 1;
    spark = elos.map((e, i) => `${(i / (elos.length - 1)) * 300},${58 - ((e - min) / span) * 52}`).join(" ");
  }

  const card = (l: string, v: string | number) => (
    <div key={l} className="rounded-lg border border-white/10 bg-white/5 p-4 text-center">
      <div className="text-2xl font-black">{v}</div>
      <div className="mt-1 text-xs uppercase tracking-wider text-white/50">{l}</div>
    </div>
  );

  return (
    <div className="space-y-10">
      <Link href="/" className="text-xs font-bold uppercase tracking-wider text-white/50 hover:text-white">← Back</Link>

      <section className="flex flex-wrap items-center gap-6">
        {player.avatar && <img src={player.avatar} alt={player.nickname} className="h-28 w-28 rounded-full object-cover" />}
        <div>
          <h1 className="text-4xl font-black tracking-wider">{player.nickname}</h1>
          <p className="mt-1 text-white/60">
            {player.realName ? `${player.realName} · ` : ""}{player.country ? player.country.toUpperCase() : "N/A"} · {player.status === "ACTIVE" ? "Active" : "Inactive"}
          </p>
          {player.faceitUrl && (
            <a href={player.faceitUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-xs font-bold uppercase tracking-wider text-jp hover:underline">FACEIT profile →</a>
          )}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-black uppercase tracking-wider">FACEIT stats</h2>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {card("ELO", latest?.elo ?? "N/A")}
          {card("Level", latest?.faceitLevel ?? "N/A")}
          {card("Matches", latest?.matches ?? "N/A")}
          {card("Win rate", latest?.winRate != null ? `${latest.winRate}%` : "N/A")}
          {card("Wins", latest?.wins ?? "N/A")}
          {card("Losses", latest?.losses ?? "N/A")}
          {card("Avg K/D", latest?.kdRatio ?? "N/A")}
          {card("Avg HS %", latest?.headshotPercentage ?? "N/A")}
        </div>
      </section>

      <section>
        <h2 className="mb-1 text-xl font-black uppercase tracking-wider">Recent form</h2>
        <p className="mb-3 text-xs text-white/40">From {total} imported matches</p>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-6">
          {card("Matches", total || "N/A")}
          {card("Win rate", total ? `${Math.round((wins / total) * 100)}%` : "N/A")}
          {card("Streak", streakLabel)}
          {card("Avg kills", fmt(avgKills, 1))}
          {card("Avg K/D", fmt(avgKd))}
          {card("Avg ADR", fmt(avgAdr, 1))}
        </div>
        <p className="mt-2 text-xs text-white/40">Avg HS %: {fmt(avgHs, 1)}</p>
      </section>

      {spark && (
        <section>
          <h2 className="mb-3 text-xl font-black uppercase tracking-wider">ELO history</h2>
          <svg viewBox="0 0 300 64" className="h-24 w-full max-w-xl rounded-lg border border-white/10 bg-white/5 p-2">
            <polyline points={spark} fill="none" stroke="#e11d2e" strokeWidth="2" />
          </svg>
          <p className="mt-1 text-xs text-white/40">{elos.length} snapshots · {Math.min(...elos)} – {Math.max(...elos)} ELO</p>
        </section>
      )}

      {mapRows.length > 0 && (
        <section>
          <h2 className="mb-3 text-xl font-black uppercase tracking-wider">Maps</h2>
          <div className="overflow-x-auto rounded-lg border border-white/10">
            <table className="w-full text-left text-sm">
              <thead className="bg-white/5 text-xs uppercase tracking-wider text-white/50">
                <tr><th className="p-3">Map</th><th className="p-3">Matches</th><th className="p-3">Win rate</th></tr>
              </thead>
              <tbody>
                {mapRows.map(([m, e]) => (
                  <tr key={m} className="border-t border-white/10">
                    <td className="p-3 font-semibold">{m}</td>
                    <td className="p-3">{e.n}</td>
                    <td className="p-3">{Math.round((e.w / e.n) * 100)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-3 text-xl font-black uppercase tracking-wider">Match history</h2>
        {rows.length === 0 && <p className="text-white/50">No matches imported yet.</p>}
        <div className="space-y-2">
          {rows.slice(0, 30).map((r) => {
            const m = r.match, s = st(r), win = m.result === "WIN";
            return (
              <div key={r.id} className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-white/5 p-3 ${win ? "border-green-500/30" : "border-red-500/30"}`}>
                <div className="flex items-center gap-3">
                  <span className={`rounded px-2 py-1 text-xs font-black ${win ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"}`}>{m.result}</span>
                  <span className="font-black">{m.score ?? "N/A"}</span>
                  <span className="text-sm text-white/70">vs {m.opponent ?? "Unknown"}</span>
                  <span className="text-xs text-white/40">{m.map ?? "N/A"} · {new Date(m.matchDate).toLocaleDateString()}</span>
                </div>
                <div className="flex items-center gap-4 text-sm">
                  <span className="text-white/60">{s["Kills"] ?? "N/A"}/{s["Deaths"] ?? "N/A"} · K/D {s["K/D Ratio"] ?? "N/A"}</span>
                  <a href={`https://www.faceit.com/en/cs2/room/${m.faceitMatchId}`} target="_blank" rel="noopener noreferrer" className="text-xs font-bold uppercase text-jp hover:underline">FACEIT →</a>
                </div>
              </div>
            );
          })}
        </div>
        {rows.length > 30 && <p className="mt-2 text-xs text-white/40">Showing the latest 30 of {rows.length} matches.</p>}
      </section>
    </div>
  );
}
