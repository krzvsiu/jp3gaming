import Link from "next/link";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 20;

type SP = { type?: string; result?: string; player?: string; page?: string };

function qs(sp: SP, patch: Partial<SP>) {
  const m = { ...sp, ...patch } as Record<string, string | undefined>;
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(m)) if (v && v !== "all") p.set(k, v);
  const s = p.toString();
  return s ? `/matches?${s}` : "/matches";
}

export default async function Matches({ searchParams }: { searchParams: SP }) {
  const type = searchParams.type ?? "all";
  const result = searchParams.result ?? "all";
  const playerId = searchParams.player ?? "all";
  const page = Math.max(1, Number(searchParams.page) || 1);

  const where: any = { hidden: false };
  if (type === "team") where.isTeamMatch = true;
  if (type === "solo") where.isTeamMatch = false;
  if (result === "WIN" || result === "LOSS") where.result = result;
  if (playerId !== "all") where.players = { some: { playerId } };

  const base = { hidden: false };
  const [matches, filteredCount, total, wins, teamCount, allPlayers] = await Promise.all([
    db.match.findMany({
      where,
      orderBy: { matchDate: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { players: { include: { player: true } } },
    }),
    db.match.count({ where }),
    db.match.count({ where: base }),
    db.match.count({ where: { ...base, result: "WIN" } }),
    db.match.count({ where: { ...base, isTeamMatch: true } }),
    db.player.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);

  const pages = Math.max(1, Math.ceil(filteredCount / PAGE_SIZE));
  const sp: SP = { type, result, player: playerId };
  const stats = [
    ["Matches", total],
    ["Wins", wins],
    ["Losses", total - wins],
    ["Win rate", total ? `${Math.round((wins / total) * 100)}%` : "N/A"],
    ["Team matches", teamCount],
    ["Individual", total - teamCount],
  ];

  const chip = (active: boolean) =>
    `rounded px-3 py-1.5 text-xs font-bold uppercase tracking-wider ${active ? "bg-jp text-white" : "bg-white/10 text-white/70 hover:bg-white/20"}`;

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-black uppercase tracking-wider">Matches</h1>

      <section className="grid grid-cols-2 gap-4 md:grid-cols-6">
        {stats.map(([l, v]) => (
          <div key={l as string} className="rounded-lg border border-white/10 bg-white/5 p-4 text-center">
            <div className="text-2xl font-black">{v}</div>
            <div className="mt-1 text-xs uppercase tracking-wider text-white/50">{l}</div>
          </div>
        ))}
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {[["all", "All"], ["team", "Team"], ["solo", "Individual"]].map(([v, l]) => (
            <Link key={v} href={qs(sp, { type: v, page: undefined })} className={chip(type === v)}>{l}</Link>
          ))}
          <span className="mx-2 w-px bg-white/20" />
          {[["all", "Any result"], ["WIN", "Wins"], ["LOSS", "Losses"]].map(([v, l]) => (
            <Link key={v} href={qs(sp, { result: v, page: undefined })} className={chip(result === v)}>{l}</Link>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={qs(sp, { player: "all", page: undefined })} className={chip(playerId === "all")}>All players</Link>
          {allPlayers.map((p) => (
            <Link key={p.id} href={qs(sp, { player: p.id, page: undefined })} className={chip(playerId === p.id)}>{p.nickname}</Link>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        {matches.length === 0 && <p className="text-white/50">No matches found. Matches appear after the first sync.</p>}
        {matches.map((m) => {
          const win = m.result === "WIN";
          return (
            <div key={m.id} className={`rounded-lg border bg-white/5 p-4 ${win ? "border-green-500/30" : "border-red-500/30"}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className={`rounded px-2 py-1 text-xs font-black ${win ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"}`}>{m.result}</span>
                  <span className="text-lg font-black">{m.score ?? "N/A"}</span>
                  <span className="text-white/70">vs {m.opponent ?? "Unknown"}</span>
                </div>
                <span className={`rounded px-2 py-1 text-xs font-bold uppercase ${m.isTeamMatch ? "bg-jp/20 text-jp" : "bg-white/10 text-white/60"}`}>
                  {m.isTeamMatch ? "Team match" : "Individual match"}
                </span>
              </div>
              <div className="mt-2 text-xs text-white/50">
                {m.map ?? "N/A"} · {new Date(m.matchDate).toLocaleString()}
                {m.duration ? ` · ${Math.round(m.duration / 60)} min` : ""}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {m.players.map((mp) => {
                  const s = (mp.playerStatistics ?? {}) as Record<string, string>;
                  return (
                    <div key={mp.id} className="rounded bg-black/40 px-3 py-2 text-sm">
                      <span className="font-bold">{mp.player.nickname}</span>
                      <span className="ml-2 text-xs text-white/50">
                        {s["Kills"] ?? "N/A"}/{s["Deaths"] ?? "N/A"} · K/D {s["K/D Ratio"] ?? "N/A"}
                      </span>
                    </div>
                  );
                })}
              </div>
              <a href={`https://www.faceit.com/en/cs2/room/${m.faceitMatchId}`} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-xs font-bold uppercase tracking-wider text-jp hover:underline">
                View on FACEIT →
              </a>
            </div>
          );
        })}
      </section>

      {pages > 1 && (
        <nav className="flex items-center justify-center gap-4 text-sm">
          {page > 1 && <Link href={qs(sp, { page: String(page - 1) })} className={chip(false)}>← Prev</Link>}
          <span className="text-white/50">Page {page} / {pages}</span>
          {page < pages && <Link href={qs(sp, { page: String(page + 1) })} className={chip(false)}>Next →</Link>}
        </nav>
      )}
    </div>
  );
}
