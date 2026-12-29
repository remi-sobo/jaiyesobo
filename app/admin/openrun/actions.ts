"use server";

import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/session";
import { isClean } from "@/lib/sportsbook/players";
import { cleanUsername, hashPasscode, newPasscode, USERNAME } from "@/lib/openrun/players";
import { createServiceClient } from "@/lib/supabase/server";

export type Result = { ok: true; message: string } | { ok: false; message: string };
const fail = (message: string): Result => ({ ok: false, message });

/** Moves everybody still allowed in to a new live channel, so a removed player can't stay in the old one. */
async function moveRoom() {
  const { error } = await createServiceClient().from("openrun_room").update({ topic: crypto.randomUUID() }).eq("id", 1);
  if (error) throw new Error(error.message);
}

export async function playerAction(_: Result | null, form: FormData): Promise<Result> {
  if (!(await getAdminSession())) return fail("Sign in again.");
  const supa = createServiceClient();
  const what = form.get("what");
  try {
    if (what === "add") {
      const username = cleanUsername(form.get("username"));
      const name = String(form.get("name") ?? "").replace(/\s+/g, " ").trim();
      const kind = form.get("kind") === "grownup" ? "grownup" : "friend";
      if (!USERNAME.test(username)) return fail("Usernames are 2 to 16 letters and numbers, no spaces.");
      if (!/^[\p{L}\p{N} .'_-]{2,20}$/u.test(name) || !isClean(name)) return fail("The name in the game needs 2 to 20 letters.");
      if (kind === "friend" && form.get("parent_ok") !== "on") return fail("Get a parent's yes first, then check the box.");
      const passcode = newPasscode();
      const { error } = await supa.from("openrun_players").insert({
        username,
        name,
        kind,
        pass_hash: await hashPasscode(passcode),
        parent_ok_at: kind === "friend" ? new Date().toISOString() : null,
      });
      if (error) return fail(error.code === "23505" ? "That username is taken." : "That didn't save. Try again.");
      revalidatePath("/admin/openrun");
      return { ok: true, message: `${name} can play. Username ${username}, passcode ${passcode}. Write it down, it only shows once.` };
    }

    const id = String(form.get("id") ?? "");
    const { data: p } = await supa.from("openrun_players").select("id, username, name, kind, epoch, active").eq("id", id).maybeSingle();
    if (!p) return fail("That player is gone. Reload the page.");

    if (what === "passcode") {
      const passcode = newPasscode();
      const { error } = await supa.from("openrun_players").update({ pass_hash: await hashPasscode(passcode), epoch: p.epoch + 1 }).eq("id", id);
      if (error) throw new Error(error.message);
      await moveRoom();
      revalidatePath("/admin/openrun");
      return { ok: true, message: `New passcode for ${p.username}: ${passcode}. Write it down, it only shows once.` };
    }
    if (p.kind === "jaiye") return fail("Jaiye always stays in.");
    if (what === "on" || what === "off") {
      const active = what === "on";
      const { error } = await supa.from("openrun_players").update({ active, epoch: p.epoch + 1 }).eq("id", id);
      if (error) throw new Error(error.message);
      await moveRoom();
      revalidatePath("/admin/openrun");
      return { ok: true, message: active ? `${p.name} can play again.` : `${p.name} is off. Their saved game is kept.` };
    }
    if (what === "delete") {
      if (cleanUsername(form.get("confirm")) !== p.username) return fail(`Type ${p.username} to delete them and their saved game.`);
      const { error } = await supa.from("openrun_players").delete().eq("id", id);
      if (error) throw new Error(error.message);
      await moveRoom();
      revalidatePath("/admin/openrun");
      return { ok: true, message: `${p.name} and their saved game are deleted.` };
    }
    return fail("That didn't work. Reload and try again.");
  } catch (err) {
    console.error(JSON.stringify({ scope: "openrun.admin", what: String(what), err: String(err) }));
    return fail("That didn't go through. Try again.");
  }
}
