import { NextResponse } from "next/server";
import { anthropic } from "@ai-sdk/anthropic";
import { generateText } from "ai";
import { getKidSession } from "@/lib/session";
import { createServiceClient } from "@/lib/supabase/server";
import { AskBody, findJson } from "@/lib/openrun/ask";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

const PER_DAY = 200;

const SYSTEM = `You are inside a basketball video game made for one 10 year old. You play the people he interviews and you grade his writing. Keep everything kind, honest and right for his age. Never ask for personal information.`;
const CARE_TEXT = " If his writing says he's in danger or thinking about hurting himself, tell him gently to talk to his mom or dad right now.";
// Graded replies only show the fields the game knows, so this one comes back on its own.
const CARE_JSON = ` Reply with only the JSON you're asked for. If his writing says he's in danger or thinking about hurting himself, add a "care" field: one or two kind sentences asking him to talk to his mom or dad right now. Otherwise leave that field out.`;

/** Grading and interviews in Open Run. */
export async function POST(req: Request) {
  if (!(await getKidSession())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = AskBody.safeParse(await req.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "bad_request" }, { status: 400 });

  const supa = createServiceClient();
  const since = new Date(Date.now() - 86_400_000).toISOString();
  const { count, error } = await supa
    .from("openrun_asks")
    .select("id", { count: "exact", head: true })
    .gte("created_at", since);
  if (error) return NextResponse.json({ error: "ai_failed" }, { status: 502 });
  if ((count ?? 0) >= PER_DAY) return NextResponse.json({ error: "daily_limit" }, { status: 429 });
  await supa.from("openrun_asks").insert({});

  const { prompt, json } = body.data;
  try {
    const { text } = await generateText({
      model: anthropic("claude-sonnet-4-6"),
      system: SYSTEM + (json ? CARE_JSON : CARE_TEXT),
      messages: typeof prompt === "string" ? [{ role: "user", content: prompt }] : prompt,
      maxOutputTokens: 1500,
      abortSignal: req.signal,
    });
    if (!json) return NextResponse.json({ text });
    const value = findJson(text);
    const care = (value as { care?: unknown }).care;
    return NextResponse.json({ value, care: typeof care === "string" ? care : undefined });
  } catch (err) {
    console.error(JSON.stringify({ scope: "openrun.ask", err: String(err) }));
    return NextResponse.json({ error: "ai_failed" }, { status: 502 });
  }
}
