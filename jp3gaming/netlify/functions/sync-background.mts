import { syncPlayers, syncMatches } from "../../src/lib/sync";
import { db } from "../../src/lib/db";

export default async (req: Request) => {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) return;
  await syncPlayers();
  await syncMatches();
  const now = new Date().toISOString();
  await db.setting.upsert({ where: { key: "lastSync" }, update: { value: now }, create: { key: "lastSync", value: now } });
};
