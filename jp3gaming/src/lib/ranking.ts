import { db } from "./db";

export async function getRanking() {
  const players = await db.player.findMany({
    where: { status: "ACTIVE" },
    include: { stats: { orderBy: { recordedAt: "desc" }, take: 2 } },
  });
  const rows = players
    .map((p) => ({
      id: p.id, nickname: p.nickname, avatar: p.avatar, country: p.country,
      level: p.stats[0]?.faceitLevel ?? null,
      elo: p.stats[0]?.elo ?? null,
      recentChange: p.stats[1]?.elo != null && p.stats[0]?.elo != null ? p.stats[0].elo - p.stats[1].elo : null,
    }))
    .sort((a, b) => (b.elo ?? -1) - (a.elo ?? -1))
    .map((r, i, arr) => ({ ...r, position: i + 1, diffToPrevious: i > 0 && r.elo != null && arr[i - 1].elo != null ? r.elo - arr[i - 1].elo! : null }));
  const last = await db.setting.findUnique({ where: { key: "lastSync" } });
  return { updatedAt: last?.value ?? null, rows };
}
