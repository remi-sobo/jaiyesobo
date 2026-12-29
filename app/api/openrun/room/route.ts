import { NextResponse } from "next/server";
import { getPagePlayer } from "@/lib/openrun/players";
import { createServiceClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/**
 * Where players meet, and who they are. The game asks once a minute, so when
 * somebody is removed everyone else moves to a new channel. Names come from
 * here, so nobody can make one up. The channel itself doesn't prove who sent a
 * message, which is fine for invited kids who can only send ready-made lines.
 */
export async function GET(req: Request) {
  const me = await getPagePlayer(req);
  if (!me) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const supa = createServiceClient();
  const [room, players] = await Promise.all([
    supa.from("openrun_room").select("topic").eq("id", 1).single(),
    supa.from("openrun_players").select("id, name, kind").eq("active", true),
    supa.from("openrun_players").update({ last_seen_at: new Date().toISOString() }).eq("id", me.id),
  ]);
  if (room.error || players.error) return NextResponse.json({ error: "room_failed" }, { status: 502 });
  return NextResponse.json(
    {
      topic: `openrun-${room.data.topic}`,
      players: players.data,
      url: process.env.NEXT_PUBLIC_SUPABASE_URL,
      key: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
