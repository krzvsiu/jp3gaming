import { NextResponse } from "next/server";
import { getPlayerByNickname } from "@/lib/faceit";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  if (searchParams.get("key") !== process.env.CRON_SECRET)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const nickname = searchParams.get("nickname");
  if (!nickname) return NextResponse.json({ error: "Missing nickname" }, { status: 400 });
  const p = await getPlayerByNickname(nickname);
  if (!p) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ nickname: p.nickname, faceitPlayerId: p.player_id, country: p.country });
}
