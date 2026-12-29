import { NextResponse } from "next/server";
import { clearKidSession, clearAdminSession } from "@/lib/session";
import { clearPlayerCookie } from "@/lib/openrun/players";

export async function POST(req: Request) {
  const url = new URL(req.url);
  const scope = url.searchParams.get("scope");
  if (scope === "admin") {
    await clearAdminSession();
    return NextResponse.json({ ok: true, redirect: "/admin/lock" });
  }
  await clearKidSession();
  await clearPlayerCookie();
  return NextResponse.json({ ok: true, redirect: "/me/lock" });
}
