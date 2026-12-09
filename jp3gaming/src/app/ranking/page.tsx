import { getRanking } from "@/lib/ranking";

export const dynamic = "force-dynamic";

export default async function Ranking() {
  const { rows, updatedAt } = await getRanking();
  return (
    <div>
      <h1 className="mb-6 text-3xl font-black uppercase tracking-wider">ELO Ranking</h1>
      <div className="overflow-x-auto rounded-lg border border-white/10">
        <table className="w-full text-left text-sm">
          <thead className="bg-white/5 text-xs uppercase tracking-wider text-white/50">
            <tr><th className="p-3">#</th><th className="p-3">Player</th><th className="p-3">Level</th><th className="p-3">ELO</th><th className="p-3">Gap</th><th className="p-3">Recent</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className={`border-t border-white/10 ${r.position <= 3 ? "bg-jp/10" : ""}`}>
                <td className="p-3 font-black">{r.position}</td>
                <td className="p-3 font-semibold">{r.nickname}</td>
                <td className="p-3">{r.level ?? "N/A"}</td>
                <td className="p-3 font-bold">{r.elo ?? "N/A"}</td>
                <td className="p-3">{r.diffToPrevious ?? "–"}</td>
                <td className={`p-3 ${(r.recentChange ?? 0) > 0 ? "text-green-400" : (r.recentChange ?? 0) < 0 ? "text-red-400" : ""}`}>{r.recentChange ?? "N/A"}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-white/50">No players yet.</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-xs text-white/40">Last updated: {updatedAt ? new Date(updatedAt).toLocaleString() : "never"}</p>
    </div>
  );
}
