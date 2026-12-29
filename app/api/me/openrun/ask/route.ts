import { NextResponse } from "next/server";
import { getKidSession } from "@/lib/session";
import { answerAsk } from "@/lib/openrun/asking";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  return (await getKidSession()) ? answerAsk(req) : NextResponse.json({ error: "unauthorized" }, { status: 401 });
}
