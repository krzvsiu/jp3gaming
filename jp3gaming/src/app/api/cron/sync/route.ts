import { NextResponse } from "next/server";
import { syncPlayers, syncMatches } from "@/lib/sync";
import { db } from "@/lib/db";

// Schedule every ~15 min: curl -H "Authorization: Bearer $CRON_SECRET" https://yoursite/api/cron/sync
export async function GET(req: Request) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await syncPlayers();
  const { imported } = await syncMatches();
  const now = new Date().toISOString();
  await db.setting.upsert({ where: { key: "lastSync" }, update: { value: now }, create: { key: "lastSync", value: now } });
  return NextResponse.json({ ok: true, imported });
}
