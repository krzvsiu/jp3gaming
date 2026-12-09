# JP GAMING – backend core
## Setup
1. `npm install`
2. Copy `.env.example` to `.env`; create a PostgreSQL DB and set `DATABASE_URL`.
3. FACEIT key: create a server-side API key at https://developers.faceit.com, put it in `FACEIT_API_KEY`. Never prefix it with NEXT_PUBLIC_.
4. `npx prisma db push`
5. Add players (FACEIT player IDs) in the `Player` table (admin UI still to build), then run
   `curl -H "Authorization: Bearer $CRON_SECRET" localhost:3000/api/cron/sync`
6. Schedule that URL every ~15 min.
## Notes / API limits
- Match dedupe: unique `faceitMatchId` + pre-check; one match row, many `MatchPlayer` rows.
- `isTeamMatch` = 2+ roster players. Statistics must filter by it; never present individual matches as team results.
- Removing a player = status INACTIVE (FK Restrict keeps history).
- ELO history = `PlayerStatistics` snapshots, so charts start at first sync (FACEIT API has no past ELO).
- ADR/K/R come from per-match stats where present; otherwise null -> "N/A".
