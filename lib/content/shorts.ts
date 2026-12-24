import { getEpisode } from "./episodes";

/** A vertical clip cut from an episode. The files live in /public/shorts. */
export type Short = {
  id: string;
  /** The line that sells it. Shown under the clip. */
  title: string;
  /** Length in seconds. */
  seconds: number;
  /** The episode it was cut from, so the clip can link to the full thing. Leave out for a clip shot on its own. */
  episodeSlug?: string;
  /** Where the clip sends people when it isn't about an episode. Wins over episodeSlug. */
  link?: { href: string; label: string };
};

/** Newest first. Built by the on-the-court-edit skill (build_shorts.py). */
export const shorts: Short[] = [
  { id: "runitback-promo", title: "I'm 9. I made an NBA picks game. I think I can beat you.", seconds: 31, link: { href: "/runitback", label: "Play Run It Back Picks free" } },
  { id: "ep10-wemby-is-0-and-7", title: "Wemby is 0 and 7 in finals. Is he bad luck?", seconds: 38, episodeSlug: "is-wemby-bad-luck" },
  { id: "ep10-buns-equals-balloons", title: "I said buns and a balloon showed up", seconds: 25, episodeSlug: "is-wemby-bad-luck" },
  { id: "ep10-pg-13-should-be-mvp", title: "PG-13 should have been the Cup MVP", seconds: 30, episodeSlug: "is-wemby-bad-luck" },
  { id: "ep10-missing-a-team", title: "Naming every team in the West (I forgot one)", seconds: 38, episodeSlug: "is-wemby-bad-luck" },
  { id: "ep10-thunder-are-buns", title: "How are the Thunder this bad?", seconds: 41, episodeSlug: "is-wemby-bad-luck" },
  { id: "ep10-how-did-castle-make-it", title: "How did Stephon Castle make the All-Tournament Team?", seconds: 35, episodeSlug: "is-wemby-bad-luck" },
  { id: "cade-made-history", title: "Cade did something nobody has ever done", seconds: 31, episodeSlug: "pistons-wizards-2ot" },
  { id: "bold-prediction-wizards", title: "Bold prediction alert: the Wizards make the playoffs", seconds: 26, episodeSlug: "pistons-wizards-2ot" },
  { id: "cade-all-nba", title: "Is Cade All-NBA this year?", seconds: 21, episodeSlug: "pistons-wizards-2ot" },
  { id: "me-vs-the-mic", title: "Me vs. my microphone (the mic won)", seconds: 19, episodeSlug: "pistons-wizards-2ot" },
  { id: "solo-blazers-better-this-year", title: "Why the Blazers are better this year", seconds: 118 },
  { id: "ep04-dame-logo-three", title: "Dame hit a logo three at the buzzer", seconds: 37, episodeSlug: "blazers-thunder-recap" },
  { id: "ep04-cold-shoulder", title: "Jaylen Brown gave Tatum the cold shoulder", seconds: 28, episodeSlug: "blazers-thunder-recap" },
  { id: "ep04-confront-my-dad", title: "I'm gonna confront my dad", seconds: 21, episodeSlug: "blazers-thunder-recap" },
  { id: "game-dame-time", title: "He met his favorite player. Dame Time.", seconds: 27 },
  { id: "game-old-folk-high-five", title: "He called Steph old folk. Then this happened.", seconds: 16 },
  { id: "game-rip-city-backstage", title: "Backstage with the Blazers", seconds: 21 },
  { id: "hotseat-wemby-or-luka", title: "Is Wemby the best player in the NBA right now?", seconds: 26 },
  { id: "hotseat-how-far-blazers", title: "How far can the Blazers actually get this year?", seconds: 22 },
  { id: "hotseat-warriors-hot-start", title: "Are the Warriors the real deal?", seconds: 16 },
  { id: "ep03-dont-tell-my-dad", title: "Don't tell my dad I made a second account", seconds: 38, episodeSlug: "sportsbook-week-2" },
  { id: "ep03-negative-nine", title: "I finished at 19. I mean 17. I mean...", seconds: 30, episodeSlug: "sportsbook-week-2" },
  { id: "ep03-zero-votes-for-dad", title: "Zero votes for my dad", seconds: 30, episodeSlug: "sportsbook-week-2" },
  { id: "ep03-dumb-dums", title: "Whoever picked Phoenix...", seconds: 32, episodeSlug: "sportsbook-week-2" },
  { id: "ep03-that-was-luck", title: "Everybody said Cade. That was luck.", seconds: 24, episodeSlug: "sportsbook-week-2" },
  { id: "ep03-i-believe-in-portland", title: "I believe in Portland all the way", seconds: 31, episodeSlug: "sportsbook-week-2" },
];

export const shortVideo = (s: Short) => `/shorts/${s.id}.mp4`;
export const shortPoster = (s: Short) => `/shorts/${s.id}.jpg`;

/** What the player needs about each clip's episode, resolved on the server. */
export function shortsWithEpisodes() {
  return shorts.map((s) => {
    const ep = s.episodeSlug ? getEpisode(s.episodeSlug) : undefined;
    return {
      ...s,
      video: shortVideo(s),
      poster: shortPoster(s),
      // A clip with no episode still gets a way into the podcast.
      href: s.link?.href ?? (ep ? `/pod/${ep.slug}` : "/pod#episodes"),
      linkLabel: s.link?.label ?? (ep ? `Watch all of EP.${String(ep.number).padStart(2, "0")}` : "Watch the podcast"),
    };
  });
}

export type ShortWithEpisode = ReturnType<typeof shortsWithEpisodes>[number];
