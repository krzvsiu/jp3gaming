// Server-only. The API key never reaches the browser.
const BASE = "https://open.faceit.com/data/v4";
const GAME = "cs2";

export async function faceit<T>(path: string, retries = 3): Promise<T | null> {
  for (let i = 0; i <= retries; i++) {
    const res = await fetch(`${BASE}${path}`, {
      headers: { Authorization: `Bearer ${process.env.FACEIT_API_KEY}` },
      cache: "no-store",
    });
    if (res.ok) return res.json();
    if (res.status === 404) return null;
    if (res.status === 429 || res.status >= 500) {
      await new Promise((r) => setTimeout(r, 1000 * 2 ** i)); // backoff
      continue;
    }
    throw new Error(`FACEIT ${res.status} on ${path}`);
  }
  throw new Error(`FACEIT retries exhausted on ${path}`);
}

export const getPlayer = (id: string) => faceit<any>(`/players/${id}`);
export const getPlayerByNickname = (n: string) => faceit<any>(`/players?nickname=${encodeURIComponent(n)}`);
export const getLifetimeStats = (id: string) => faceit<any>(`/players/${id}/stats/${GAME}`);
export const getHistory = (id: string, limit = 50) =>
  faceit<any>(`/players/${id}/history?game=${GAME}&offset=0&limit=${limit}`);
export const getMatch = (id: string) => faceit<any>(`/matches/${id}`);
export const getMatchStats = (id: string) => faceit<any>(`/matches/${id}/stats`);

const num = (v: any) => (v === undefined || v === null || v === "" ? null : Number(v));

export function mapPlayerSnapshot(profile: any, stats: any) {
  const g = profile?.games?.[GAME];
  const l = stats?.lifetime ?? {};
  const matches = num(l["Matches"]);
  const wins = num(l["Wins"]);
  return {
    elo: g?.faceit_elo ?? null,
    faceitLevel: g?.skill_level ?? null,
    matches,
    wins,
    losses: matches !== null && wins !== null ? matches - wins : null,
    winRate: num(l["Win Rate %"]),
    kdRatio: num(l["Average K/D Ratio"]),
    headshotPercentage: num(l["Average Headshots %"]),
  }; // anything missing stays null -> UI shows "N/A"
}
