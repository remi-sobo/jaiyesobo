import { NextResponse } from "next/server";
import { getKidSession } from "@/lib/session";
import { loadSaves, storeSave } from "@/lib/openrun/saves";

export const dynamic = "force-dynamic";

const no = () => NextResponse.json({ error: "unauthorized" }, { status: 401 });

export async function GET() {
  return (await getKidSession()) ? loadSaves(null) : no();
}

export async function PUT(req: Request) {
  return (await getKidSession()) ? storeSave(req, null) : no();
}
