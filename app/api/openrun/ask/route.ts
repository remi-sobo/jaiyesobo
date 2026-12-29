import { NextResponse } from "next/server";
import { getPagePlayer } from "@/lib/openrun/players";
import { answerAsk } from "@/lib/openrun/asking";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

/** Only Jaiye's writing gets graded. Nothing a friend types is sent to the AI. */
export async function POST(req: Request) {
  const p = await getPagePlayer(req);
  if (!p) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (p.kind !== "jaiye") return NextResponse.json({ error: "not_for_friends" }, { status: 403 });
  return answerAsk(req);
}
