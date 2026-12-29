import { NextResponse } from "next/server";
import { getPagePlayer, type Player } from "@/lib/openrun/players";
import { loadSaves, storeSave } from "@/lib/openrun/saves";

export const dynamic = "force-dynamic";

const no = () => NextResponse.json({ error: "unauthorized" }, { status: 401 });
const owner = (p: Player) => (p.kind === "jaiye" ? null : p.id);

export async function GET(req: Request) {
  const p = await getPagePlayer(req);
  return p ? loadSaves(owner(p)) : no();
}

export async function PUT(req: Request) {
  const p = await getPagePlayer(req);
  return p ? storeSave(req, owner(p)) : no();
}
