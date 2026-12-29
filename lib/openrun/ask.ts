import { z } from "zod";

const Turn = z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(20_000) });
export const AskBody = z.object({
  prompt: z.union([z.string().min(1).max(20_000), z.array(Turn).min(1).max(30)]),
  json: z.boolean(),
});

/** Pulls the JSON out of a reply, even when it comes wrapped in a code fence or a sentence. */
export function findJson(text: string): unknown {
  const a = text.search(/[[{]/);
  const b = Math.max(text.lastIndexOf("}"), text.lastIndexOf("]"));
  if (a < 0 || b <= a) throw new Error("no json in reply");
  return JSON.parse(text.slice(a, b + 1));
}
