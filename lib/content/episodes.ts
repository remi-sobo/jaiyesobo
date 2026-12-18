import { formatDate } from "./format";
import type { Episode } from "./types";

/** On The Court. Newest first. */
export const episodes: Episode[] = [
  {
    number: 10,
    slug: "is-wemby-bad-luck",
    title: "Is Wemby bad luck? He is 0 and 7 in finals",
    titleAccent: "bad luck?",
    standfirst:
      "The NBA Cup is over and something has been bothering me. Wemby is 0 and 7 in finals. Plus PG-13 in the fourth quarter, how Stephon Castle made the All-Tournament Team, a balloon that crashed the show, and why the Thunder are just buns right now.",
    date: "2026-12-18",
    runtime: "6:26",
    guests: "Jaiye",
    youtubeId: "4yUj5NVmZIE",
    myTake: "How do you lose that many finals in a row without winning one?",
    chapters: [
      { time: "00:00", text: "Cold open. Wemby's just bad luck when it comes to championships." },
      { time: "00:14", text: "3, 2, 1. On The Court. This little feeling that I've got." },
      { time: "00:21", text: "Wemby in big games. He is 0 and 7." },
      { time: "01:23", text: "The Cup final. His name is PG-13." },
      { time: "02:53", text: "How did Stephon Castle make the All-Tournament Team?" },
      { time: "03:34", text: "The wild card. And when I said buns, did that happen?" },
      { time: "04:47", text: "The Thunder are literally like 10th. That's horrible." },
      { time: "05:31", text: "The whole West. Am I missing a team?" },
    ],
  },
  {
    number: 9,
    slug: "nba-awards-so-far",
    title: "My NBA awards so far: MVP, DPOY, Most Improved and my champion",
    titleAccent: "so far",
    standfirst:
      "Seven awards, one ballot. The Sixth Man race, my Most Improved Player, why Wemby has Defensive Player locked up, my NBA Cup MVP, the MVP pick I already regret, and my champion.",
    date: "2026-12-03",
    runtime: "6:22",
    guests: "Jaiye",
    youtubeId: "vr_AlAZIwbk",
    myTake: "They should ban people that tall. They're just gonna cook.",
    chapters: [
      { time: "00:00", text: "Cold open. They should ban people that tall." },
      { time: "00:13", text: "3, 2, 1. On The Court. Today we are doing the awards." },
      { time: "00:21", text: "Sixth Man of the Year. Payton Pritchard or Jrue Holiday." },
      { time: "01:29", text: "Most Improved Player. I have to go with my man Ty Jerome." },
      { time: "02:30", text: "Defensive Player of the Year. Wemby's got that one locked up." },
      { time: "03:47", text: "NBA Cup MVP. Call me biased all you want, I got the Blazers." },
      { time: "04:40", text: "MVP. I had Wemby, but I'm starting to regret that." },
      { time: "05:11", text: "NBA Champion. Wemby needs his revenge." },
      { time: "05:39", text: "Finals MVP. Of course it's Wemby." },
    ],
  },
  {
    number: 8,
    slug: "heat-turnaround",
    title: "Why the Heat turned around (and who cares about the trade?)",
    titleAccent: "turned around",
    standfirst:
      "The Heat started 0 and 4, then won 9 of their next 11. Three reasons why, the Giannis trade, a true story about shooting threes against Klay Thompson, rapid fire, and my bold take of the week.",
    date: "2026-11-19",
    runtime: "6:29",
    guests: "Jaiye",
    youtubeId: "JrcuUPX7Xxo",
    myTake: "Who the heck cares about Tyler Herro if you can have Giannis Antetokounmpo?",
    chapters: [
      { time: "00:00", text: "Cold open. Who cares about Tyler Herro if you can have Giannis?" },
      { time: "00:09", text: "3, 2, 1. On The Court." },
      { time: "00:49", text: "Three reasons the Heat turned it around." },
      { time: "02:36", text: "The Giannis trade. Only NBA casuals would ask if it was worth it." },
      { time: "04:07", text: "Rapid fire. Giannis or Bam? That one's obvious." },
      { time: "05:23", text: "Predictions, and my bold take of the week." },
    ],
  },
  {
    number: 6,
    slug: "runitback-week-5",
    title: "My Week 5 Run It Back Picks",
    titleAccent: "Week 5",
    standfirst:
      "All 12 of my Week 5 picks, and my dad's. Big men week, the Upset Special, the new Blowout of the Week, Dame's threes (we both locked it), and the closest guess. Think you can beat us?",
    date: "2026-11-15",
    runtime: "6:28",
    guests: "Jaiye",
    youtubeId: "Ff4FfmzOUVI",
    sportsbookWeek: 5,
    myTake: "My dad chose Orlando over Philly, which I was dumbfounded by.",
    chapters: [
      { time: "00:00", text: "Welcome to Week 5 of Run It Back Picks." },
      { time: "00:21", text: "Big men week. I'm taking Sabonis, he's averaging like 14 rebounds." },
      { time: "01:53", text: "The Upset Special. I took Indiana. My dad took Orlando.", segment: "Upset Special" },
      { time: "02:27", text: "Blowout of the Week. I wanted the Blazers, but I couldn't do it." },
      { time: "03:19", text: "Dame's threes. Over, easy. We both locked it." },
      { time: "04:00", text: "Rockets or Nuggets, the Spurs, and Thunder at Heat." },
      { time: "05:35", text: "Closest guess: 242. My dad said 228." },
      { time: "06:14", text: "Your turn. Make your Week 5 picks." },
    ],
  },
  {
    number: 7,
    slug: "pistons-wizards-2ot",
    title: "Cade did something nobody has ever done: Pistons vs Wizards",
    titleAccent: "nobody has ever done",
    standfirst:
      "The Pistons beat the Wizards 144 to 140 in double overtime, and Cade had 50 points, 10 assists and zero turnovers. Then two bold predictions, Run It Back Picks, and the Blazers.",
    date: "2026-11-13",
    runtime: "6:26",
    guests: "Jaiye",
    youtubeId: "Yogn5KB1s-o",
    myTake: "I feel like the Wizards are going to make it into the playoffs.",
    chapters: [
      { time: "00:00", text: "Bold prediction alert. That crazy Pistons Wizards game last night." },
      { time: "00:19", text: "Cade made history. 50 points, 10 plus assists and zero turnovers." },
      { time: "03:02", text: "Where they stand. Both teams are looking nice right now." },
      { time: "03:40", text: "Bold predictions. The Wizards make the playoffs, and Cade makes All-NBA." },
      { time: "05:04", text: "Things are going good in Run It Back, and good for the Blazers." },
      { time: "06:01", text: "After the show: me vs. the mic." },
    ],
  },
  {
    number: 5,
    slug: "blazers-thunder-recap",
    title: "Dame hit a logo three: Blazers vs Thunder",
    titleAccent: "logo three",
    standfirst:
      "The Blazers beat the Thunder 123 to 103 and Dame hit a logo three at the third quarter buzzer. Then the Jaylen Brown cold shoulder, my pick for tonight, and the Run It Back drama.",
    date: "2026-11-11",
    runtime: "5:46",
    guests: "Jaiye",
    youtubeId: "ZRVWoynCzQs",
    myTake: "Tonight, I have a feeling the Blazers are gonna come back out on top.",
    chapters: [
      { time: "00:00", text: "Cold open. A logo Lillard type shot at the buzzer." },
      { time: "00:05", text: "3, 2, 1. On The Court." },
      { time: "00:29", text: "Dame went off. Blazers 123, Thunder 103. Dame and Deni combined for 49." },
      { time: "02:00", text: "Tonight is the second game of the back to back. I've got the Blazers." },
      { time: "02:13", text: "The cold shoulder. Tatum went to dap Jaylen Brown up. Then JT went off." },
      { time: "03:59", text: "Run It Back drama. Me vs LeTwinjamin Taiye, and my dad made more accounts." },
    ],
  },
  {
    number: 4,
    slug: "sportsbook-week-2",
    title: "Run It Back Picks: my Week 2 recap",
    titleAccent: "Week 2",
    standfirst:
      "Week two of Run It Back Picks. I go through every pick, check the leaderboard, and find out my dad made two accounts.",
    date: "2026-10-25",
    runtime: "12:46",
    guests: "Jaiye",
    youtubeId: "SSfxPemZMpI",
    sportsbookWeek: 2,
    myTake: "He ain't cooking me this week. This is my week.",
    chapters: [
      { time: "00:06", text: "Welcome to week two. The Sobo Sportsbook is now Run It Back Picks." },
      { time: "00:29", text: "Timberwolves or Cavaliers. I took Minnesota. Cleveland won by two." },
      { time: "00:58", text: "Biggest scoring game of the week. I'm sticking with Dame." },
      { time: "01:53", text: "Does OKC win by more than 7.5? They won by 11." },
      { time: "02:34", text: "Rockets vs Hawks, over or under 228.5." },
      { time: "03:00", text: "Checking the leaderboard. Wait, did my dad make two?" },
      { time: "03:29", text: "How many games do the Rockets win this week?" },
      { time: "03:44", text: "Julius Randle or Cade. Pretty much everybody said Cade." },
      { time: "04:01", text: "Does Luka get a double-double against Portland?" },
      { time: "04:19", text: "Lakers vs Clippers. Me and my dad were both wrong." },
      { time: "04:48", text: "The Upset Special. I took the Bucks.", segment: "Upset Special" },
      { time: "05:13", text: "Guess the total threes in OKC vs Houston." },
      { time: "05:39", text: "Where we stand. I'm in second with five. My dad is at negative eleven." },
      { time: "06:42", text: "Going through LeTwinjamin Taiye's picks. He's in first." },
      { time: "08:00", text: "My dad made two accounts. I'm gonna confront him." },
      { time: "08:34", text: "Why I made my picks." },
      { time: "10:22", text: "Luka had 41, 5 and 9. One assist away." },
      { time: "11:06", text: "My dad's lock was the Upset Special. He lost ten." },
      { time: "11:28", text: "Week one belonged to my dad. This week is mine." },
    ],
  },
  {
    number: 3,
    slug: "sportsbook-week-1",
    title: "Opening night: my Week 1 Sportsbook picks",
    titleAccent: "Week 1",
    standfirst:
      "First day of the season, so I went through every one of my Sobo Sportsbook picks. My dad got a lot of clown emojis.",
    date: "2026-10-20",
    runtime: "11:01",
    guests: "Jaiye",
    youtubeId: "eRUKPkqMiY8",
    sportsbookWeek: 1,
    myTake: "The Mavs aren't winning that game. San Antonio wins the whole thing this year.",
    chapters: [
      { time: "00:00", text: "Welcome back. The Sobo Sportsbook drops on day one of the season." },
      { time: "00:47", text: "Celtics or Pistons for the first W. My dad gets a clown emoji." },
      { time: "01:31", text: "Who drops the most in one game: Tatum, Jalen Williams, Brunson or Booker." },
      { time: "02:25", text: "Do the Knicks beat Philly by 4 or more?" },
      { time: "03:15", text: "How many games do the Knicks win this week? I say two." },
      { time: "04:34", text: "Jalen Williams or De'Aaron Fox on Tuesday." },
      { time: "05:30", text: "Checking my mom's picks." },
      { time: "05:58", text: "Hawks vs Magic, over or under." },
      { time: "06:15", text: "The Upset Special. I'm riding with Portland.", segment: "Upset Special" },
      { time: "07:41", text: "Lakers or Warriors. Steph is old folk." },
      { time: "08:06", text: "Closest guess: total points in Lakers vs Warriors." },
      { time: "09:47", text: "Mavs vs Spurs. I've got San Antonio winning it all." },
      { time: "10:23", text: "Wemby for MVP. Signing out." },
    ],
    article: [
      {
        kind: "p",
        text: "Whadup, y'all. Welcome to the On The Court article. Today is the first day of the NBA season, and me and my dad just dropped the Sobo Sportsbook. Let's get into it.",
      },
      {
        kind: "p",
        text: "Here's how it works. Every Monday new picks drop. You pick every game, you get one Lock of the Week, and once a game starts you can't change it. Most points by Sunday wins the week. And you can play against us.",
      },
      {
        kind: "p",
        text: "First one. Celtics or Pistons, who gets the first W of the season? I took the Celtics. I have a feeling Jayson Tatum goes off, and I think their new guys are gonna be pretty good. My dad took the Pistons. Somebody gave me a laughing emoji. I'm pretty sure it was my dad. So he got a clown emoji.",
      },
      {
        kind: "pull",
        lines: ["He's a clown, bro.", "He's a clown, bro.", "He's a clown, bro."],
        accentLast: true,
      },
      {
        kind: "p",
        text: "Who drops the most in one game this week: Tatum, Jalen Williams, Brunson or Booker? We both said Brunson. 75 percent of y'all said Brunson too. Nobody picked Jalen Williams or Book. I didn't pick them either, but come on. That's still kinda disrespectful.",
      },
      {
        kind: "p",
        text: "Do the Knicks beat Philly by 4 or more? I said yes. My dad said no. The Knicks kept their team together, so they already know how everybody plays. They've been building that for like three years. That's chemistry.",
      },
      {
        kind: "p",
        text: "How many games do the Knicks win this week? I said two. My dad said zero or one. That's just bad, bro. 88 percent of y'all said two. So it's me and everybody against my dad.",
      },
      {
        kind: "p",
        text: "Jalen Williams or De'Aaron Fox on Tuesday? I took Jalen Williams. People forget about him because Shai is on that team. But when he's healthy he can really go, and he's healthy right now. 63 percent of y'all agree with me.",
      },
      {
        kind: "p",
        text: "Hawks vs Magic, over or under 224.5 points? Me, my dad and my mom all said under. Those teams just aren't scoring like that.",
      },
      {
        kind: "p",
        text: "Then the Upset Special. You pick one underdog to win. I took Portland over Phoenix. That's my team and I believe in them. Most of y'all took the Wizards over Milwaukee. Somebody even took the Pelicans over Indiana. Bold.",
      },
      {
        kind: "p",
        text: "Lakers or Warriors? Lakers. Luka is at his peak. I'm taking Luka over Steph any day. Steph is old folk. The Warriors are my least favorite team and I've never believed in them.",
      },
      { kind: "note", text: "Steph, I hope you're not reading this." },
      {
        kind: "p",
        text: "The hard one. Guess the total points in Lakers vs Warriors. Closest guess wins, and if you hit it exactly you get double. I said 237. My dad said 235. So if they score 236 or more, I win that one.",
      },
      {
        kind: "p",
        text: "Last one. Mavs vs Spurs on Saturday, how much do the Mavs win by? The Mavs aren't winning. Cooper Flagg vs Dylan Harper, the number 1 pick against the number 2 pick. I think San Antonio wins the whole thing this year. And Wemby is winning MVP. It's his year.",
      },
      {
        kind: "p",
        text: "One more thing. You can tap anybody's name on the leaderboard and see all their picks, their points, and if they beat me or my dad. So go play at jaiyesobo.com/sportsbook. On The Court, signing out. Peace.",
      },
    ],
  },
  {
    number: 2,
    slug: "western-conference-tiers",
    title: "I ranked the whole Western Conference in four tiers",
    titleAccent: "four tiers",
    standfirst:
      "I broke the West into four tiers, from the lottery to the real ones. The Warriors are old heads, the Rockets are good, and the Blazers just need a center.",
    date: "2026-10-06",
    runtime: "17:41",
    guests: "Jaiye",
    youtubeId: "QWjT5otbMJ8",
    myTake: "I know ball. I got a million ball knowledge.",
    chapters: [
      { time: "00:00", text: "Four tiers, bottom to top." },
      { time: "00:20", text: "Tier 4: The Lottery. Grizzlies, Kings, Pelicans." },
      { time: "02:28", text: "Tier 3: The Scrap. Jazz, Suns, Clippers." },
      { time: "04:03", text: "The Warriors are old heads." },
      { time: "05:07", text: "Tier 2: The Chasers. Lakers and Nuggets." },
      { time: "07:12", text: "The Trail Blazers. All they need is a center." },
      { time: "08:34", text: "The Rockets are good." },
      { time: "10:21", text: "The smartest kid at ball knowledge I know." },
      { time: "11:24", text: "Timberwolves." },
      { time: "12:29", text: "Tier 1: The Real Ones. Spurs and Thunder." },
      { time: "16:37", text: "The whole West, one more time. Signing out." },
    ],
  },
  {
    number: 1,
    slug: "season-kickoff",
    title: "Season kickoff: the craziest offseason ever",
    titleAccent: "offseason ever",
    standfirst:
      "Giannis to Miami, LeBron to Philly, Ja to Portland. We recap all of it, then I give every prediction I'm standing on.",
    date: "2026-09-09",
    runtime: "19:24",
    guests: "Jaiye and Dad",
    youtubeId: "2X_Jk5WE1ZE",
    vaultId: "season-2026",
    chapters: [
      {
        time: "00:41",
        text: "The moves we still can't believe. Giannis to Miami, LeBron and Jaylen Brown to Philly, Kawhi back in Toronto, Ja to Portland, LaMelo to Minnesota.",
      },
      {
        time: "01:34",
        text: "Best move of the summer. I start on Jaylen Brown to the Sixers and change my own mind live.",
      },
      {
        time: "03:38",
        text: "Worst move. Milwaukee traded their franchise player for Tyler freaking Herro.",
      },
      {
        time: "04:51",
        text: "Who won the whole summer, and why an in shape Joel Embiid changes Philly's ceiling.",
      },
      {
        time: "06:47",
        text: "Predictions. Wemby for MVP, and I say he ends up with seven of them.",
      },
      {
        time: "08:27",
        text: "The Finals I'm calling: Sixers out of the East, Spurs out of the West, Spurs win it.",
      },
      {
        time: "10:36",
        text: "The team nobody's talking about. Rip City, with Dame back and Ja in the lanes. I've got them in the second round.",
      },
      {
        time: "12:08",
        text: "Three seconds, then one sentence why.",
        segment: "Buy or Sell",
      },
      {
        time: "13:31",
        text: "My rule: I have to actually be blind. Then In Your Pocket, one word per player.",
        segment: "Blind Rank",
      },
      {
        time: "15:49",
        text: "Dad makes me defend the Sixers over the Knicks in five points.",
        segment: "Hot Seat",
      },
      {
        time: "17:27",
        text: "Over or under, then the one take I'm a little worried about.",
      },
    ],
  },
];

/** The recurring bits, in running order. Shown as badges on /pod. */
export const SEGMENTS = [
  "Buy or Sell",
  "Blind Rank",
  "In Your Pocket",
  "Hot Seat",
  "The Vault",
] as const;

export function getEpisode(slug: string): Episode | undefined {
  return episodes.find((e) => e.slug === slug);
}

export function latestEpisode(): Episode {
  return episodes[0];
}

/**
 * The Run It Back episode for a week, or with no week the newest one (the
 * homepage). A week with no episode yet gets nothing rather than another
 * week's video, so a new week's video can be added together with its picks.
 */
export function sportsbookEpisode(week?: number): Episode | undefined {
  if (week !== undefined) return episodes.find((e) => e.sportsbookWeek === week);
  return episodes.find((e) => e.sportsbookWeek !== undefined);
}

/** The "date · runtime · guests" eyebrow. Runtime is skipped until it's known. */
export function episodeMeta(ep: Episode): string {
  return [formatDate(ep.date), ep.runtime, ep.guests].filter(Boolean).join(" · ");
}
