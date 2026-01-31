import { type NextRequest } from "next/server";
import { ensureSchema, getDbPool } from "@/lib/db";

export const runtime = "nodejs";

type PlayerRow = {
  id: number;
  web_name: string;
  team_name: string;
  position: string;
  cost_tenths: number;
  minutes: number;
  goals: number;
  assists: number;
  total_points: number;
  chance_playing_next_round: number | null;
  news: string | null;
};

type SentimentSummary = {
  score: number;
  label: "positive" | "negative" | "neutral";
  tweetsAnalyzed: number;
};

function summariseSentiment(texts: string[]): SentimentSummary {
  const positiveWords = ["great", "good", "amazing", "fired up", "fit", "starting", "back"];
  const negativeWords = ["injured", "doubtful", "out", "bad", "poor", "bench", "dropped"];

  let score = 0;
  for (const t of texts) {
    const lower = t.toLowerCase();
    for (const w of positiveWords) {
      if (lower.includes(w)) score += 1;
    }
    for (const w of negativeWords) {
      if (lower.includes(w)) score -= 1;
    }
  }

  let label: SentimentSummary["label"] = "neutral";
  if (score > 1) label = "positive";
  else if (score < -1) label = "negative";

  return { score, label, tweetsAnalyzed: texts.length };
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> } | { params: { id: string } }
) {
  const resolvedParams =
    "then" in context.params
      ? await context.params
      : (context.params as { id: string });

  await ensureSchema();
  const db = getDbPool();

  const idNum = Number(resolvedParams.id);
  if (!Number.isFinite(idNum)) {
    return Response.json({ ok: false, error: "Invalid player id" }, { status: 400 });
  }

  const result = await db.query<PlayerRow>(
    `
      SELECT
        id,
        web_name,
        team_name,
        position,
        cost_tenths,
        minutes,
        goals,
        assists,
        total_points,
        chance_playing_next_round,
        news
      FROM pl_players
      WHERE id = $1
    `,
    [idNum]
  );

  if (result.rows.length === 0) {
    return Response.json({ ok: false, error: "Player not found" }, { status: 404 });
  }

  const row = result.rows[0];

  // Basic Twitter sentiment (optional)
  let sentiment: SentimentSummary | null = null;
  const bearer = process.env.TWITTER_BEARER_TOKEN;

  if (bearer) {
    try {
      const query = encodeURIComponent(`${row.web_name} ${row.team_name}`);
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4000);
      const twitterRes = await fetch(
        `https://api.twitter.com/2/tweets/search/recent?query=${query}%20-lang:fr%20-is:retweet&max_results=20&tweet.fields=lang`,
        {
          headers: {
            Authorization: `Bearer ${bearer}`,
          },
          cache: "no-store",
          signal: controller.signal,
        }
      );
      clearTimeout(timeout);

      if (twitterRes.ok) {
        const data = (await twitterRes.json()) as { data?: { text: string; lang?: string }[] };
        const texts = (data.data ?? [])
          .filter((t) => !t.lang || t.lang === "en")
          .map((t) => t.text);
        if (texts.length > 0) {
          sentiment = summariseSentiment(texts);
        }
      }
    } catch {
      // If Twitter fails, we just skip sentiment.
      sentiment = null;
    }
  }

  // Very simple advice engine combining stats + sentiment + FPL chance_to_play
  const minutes = row.minutes;
  const totalPoints = row.total_points;
  const goals = row.goals;
  const assists = row.assists;
  const chance = row.chance_playing_next_round ?? 100;

  let advice: string;
  if (chance < 25) {
    advice = "High risk of not starting – avoid unless you need a big punt.";
  } else if (chance < 75) {
    advice = "Rotation risk – only pick if you have a strong bench.";
  } else if (totalPoints > 80 && minutes > 900) {
    advice = "Reliable starter with strong returns – safe to select.";
  } else if (goals + assists >= 8) {
    advice = "Explosive potential – good pick if you can afford the price.";
  } else {
    advice = "Decent option but there may be better value choices.";
  }

  if (sentiment?.label === "negative") {
    advice += " Social media sentiment is negative – double‑check injury/rotation news.";
  } else if (sentiment?.label === "positive") {
    advice += " Social media sentiment is positive – hype suggests confidence in starts.";
  }

  return Response.json({
    ok: true,
    player: {
      id: row.id,
      name: row.web_name,
      teamName: row.team_name,
      position: row.position,
      costTenths: row.cost_tenths,
      minutes,
      goals,
      assists,
      totalPoints,
      chancePlayingNextRound: row.chance_playing_next_round,
      news: row.news,
    },
    sentiment,
    advice,
  });
}

