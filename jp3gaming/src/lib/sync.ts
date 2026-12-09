import { db } from "./db";
import { getPlayer, getLifetimeStats, getHistory, getMatch, getMatchStats, mapPlayerSnapshot } from "./faceit";

/** Store a new ELO/stats snapshot for every active player. */
export async function syncPlayers() {
  const players = await db.player.findMany({ where: { status: "ACTIVE" } });
  for (const p of players) {
    const [profile, stats] = await Promise.all([getPlayer(p.faceitPlayerId), getLifetimeStats(p.faceitPlayerId)]);
    if (!profile) continue;
    await db.player.update({
      where: { id: p.id },
      data: { avatar: p.avatar ?? profile.avatar, country: p.country ?? profile.country, faceitUrl: p.faceitUrl ?? profile.faceit_url?.replace("{lang}", "en") },
    });
    await db.playerStatistics.create({ data: { playerId: p.id, ...mapPlayerSnapshot(profile, stats) } });
  }
}

/**
 * Import matches. Dedupe key = FACEIT match ID (unique in DB + checked up front).
 * A match seen in several players' histories is imported once; every roster
 * player found in its rosters is attached. 2+ roster players => team match.
 */
export async function syncMatches() {
  const all = await db.player.findMany(); // inactive players kept so history stays attributable
  const byFaceitId = new Map<string, { id: string }>(all.map((p) => [p.faceitPlayerId, p] as [string, { id: string }]));
  const active = all.filter((p) => p.status === "ACTIVE");

  const candidateIds = new Set<string>();
  for (const p of active) {
    const h = await getHistory(p.faceitPlayerId);
    for (const m of h?.items ?? []) if (m.status === "finished") candidateIds.add(m.match_id);
  }

  const known = new Set((await db.match.findMany({ where: { faceitMatchId: { in: [...candidateIds] } }, select: { faceitMatchId: true } })).map((m) => m.faceitMatchId));
  let imported = 0;

  for (const matchId of candidateIds) {
    if (known.has(matchId)) continue;
    const [m, s] = await Promise.all([getMatch(matchId), getMatchStats(matchId)]);
    if (!m || m.status !== "FINISHED") continue;

    const factions = ["faction1", "faction2"] as const;
    const mine = factions.find((f) => m.teams[f].roster.some((r: any) => byFaceitId.has(r.player_id)));
    if (!mine) continue;
    const other = mine === "faction1" ? "faction2" : "faction1";
    const rosterPlayers = m.teams[mine].roster.filter((r: any) => byFaceitId.has(r.player_id));

    const round = s?.rounds?.[0];
    const statsByPlayer = new Map<string, any>();
    for (const t of round?.teams ?? []) for (const pl of t.players ?? []) statsByPlayer.set(pl.player_id, pl.player_stats);

    const sc = m.results?.score;
    try {
      await db.match.create({
        data: {
          faceitMatchId: matchId,
          map: round?.round_stats?.Map ?? null,
          opponent: m.teams[other].name,
          result: m.results?.winner === mine ? "WIN" : "LOSS",
          score: sc ? `${sc[mine]}-${sc[other]}` : round?.round_stats?.Score ?? null,
          matchDate: new Date((m.finished_at ?? m.started_at) * 1000),
          duration: m.started_at && m.finished_at ? m.finished_at - m.started_at : null,
          isTeamMatch: rosterPlayers.length >= 2,
          players: { create: rosterPlayers.map((r: any) => ({ playerId: byFaceitId.get(r.player_id)!.id, playerStatistics: statsByPlayer.get(r.player_id) ?? undefined })) },
        },
      });
      imported++;
    } catch (e: any) {
      if (e.code !== "P2002") throw e; // already imported (race) -> ignore
    }
  }
  return { imported };
}
