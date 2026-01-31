import { ensureSchema, getDbPool } from "@/lib/db";

export const runtime = "nodejs";

type FplTeam = { id: number; name: string };
type FplEvent = { id: number; is_current: boolean; deadline_time: string };
type FplElement = {
  id: number;
  first_name: string;
  second_name: string;
  web_name: string;
  team: number;
  element_type: number; // 1 GK, 2 DEF, 3 MID, 4 FWD
  now_cost: number; // tenths (e.g. 55 => £5.5)
  minutes: number;
  goals_scored: number;
  assists: number;
  total_points: number;
  chance_of_playing_next_round: number | null;
  news: string;
};

function mapPosition(elementType: number) {
  switch (elementType) {
    case 1:
      return "GK";
    case 2:
      return "DEF";
    case 3:
      return "MID";
    case 4:
      return "FWD";
    default:
      return "MID";
  }
}

export async function POST() {
  await ensureSchema();
  const db = getDbPool();

  const res = await fetch("https://fantasy.premierleague.com/api/bootstrap-static/", {
    // avoid Next caching stale data for sync
    cache: "no-store",
  });

  if (!res.ok) {
    return Response.json(
      { ok: false, error: `FPL API failed: ${res.status} ${res.statusText}` },
      { status: 502 }
    );
  }

  const data = (await res.json()) as {
    teams: FplTeam[];
    elements: FplElement[];
    events: FplEvent[];
  };
  const teamMap = new Map<number, string>(data.teams.map((t) => [t.id, t.name]));

  const currentEvent = data.events.find((e) => e.is_current);
  const currentGw = currentEvent?.id ?? null;

  const client = await db.connect();
  try {
    await client.query("BEGIN");

    const upsertSql = `
      INSERT INTO pl_players (
        id, web_name, first_name, second_name,
        team_id, team_name, position, cost_tenths,
        minutes, goals, assists, total_points,
        chance_playing_next_round, news, updated_at
      ) VALUES (
        $1,$2,$3,$4,
        $5,$6,$7,$8,
        $9,$10,$11,$12,
        $13,$14, now()
      )
      ON CONFLICT (id) DO UPDATE SET
        web_name = EXCLUDED.web_name,
        first_name = EXCLUDED.first_name,
        second_name = EXCLUDED.second_name,
        team_id = EXCLUDED.team_id,
        team_name = EXCLUDED.team_name,
        position = EXCLUDED.position,
        cost_tenths = EXCLUDED.cost_tenths,
        minutes = EXCLUDED.minutes,
        goals = EXCLUDED.goals,
        assists = EXCLUDED.assists,
        total_points = EXCLUDED.total_points,
        chance_playing_next_round = EXCLUDED.chance_playing_next_round,
        news = EXCLUDED.news,
        updated_at = now();
    `;

    let count = 0;
    for (const e of data.elements) {
      const teamName = teamMap.get(e.team) ?? "Unknown";
      await client.query(upsertSql, [
        e.id,
        e.web_name,
        e.first_name,
        e.second_name,
        e.team,
        teamName,
        mapPosition(e.element_type),
        e.now_cost,
        e.minutes,
        e.goals_scored,
        e.assists,
        e.total_points,
        e.chance_of_playing_next_round,
        e.news,
      ]);
      count += 1;
    }

    // Persist current gameweek setting (used for per-GW scoring)
    if (currentGw != null) {
      await client.query(
        `
        INSERT INTO pl_settings(key, value)
        VALUES('current_gw', $1)
        ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;
      `,
        [String(currentGw)]
      );
    }

    // Fetch per-player, per-gameweek stats for the current GW (if known)
    if (currentGw != null) {
      const currentGwInt = currentGw;

      const historySql = `
        INSERT INTO pl_gw_stats (player_id, gw, minutes, goals, assists, total_points)
        VALUES ($1, $2, $3, $4, $5, $6)
        ON CONFLICT (player_id, gw) DO UPDATE SET
          minutes = EXCLUDED.minutes,
          goals = EXCLUDED.goals,
          assists = EXCLUDED.assists,
          total_points = EXCLUDED.total_points;
      `;

      for (const e of data.elements) {
        try {
          const summaryRes = await fetch(
            `https://fantasy.premierleague.com/api/element-summary/${e.id}/`,
            { cache: "no-store" }
          );
          if (!summaryRes.ok) continue;
          const summary = (await summaryRes.json()) as {
            history: {
              round: number;
              minutes: number;
              goals_scored: number;
              assists: number;
              total_points: number;
            }[];
          };
          const gwRow = summary.history.find((h) => h.round === currentGwInt);
          if (!gwRow) continue;

          await client.query(historySql, [
            e.id,
            currentGwInt,
            gwRow.minutes,
            gwRow.goals_scored,
            gwRow.assists,
            gwRow.total_points,
          ]);
        } catch {
          // If a single player's history fails, skip it; others still sync.
        }
      }
    }

    await client.query("COMMIT");
    return Response.json({ ok: true, upserted: count, currentGw: currentGw ?? null });
  } catch (err) {
    await client.query("ROLLBACK");
    return Response.json(
      { ok: false, error: err instanceof Error ? err.message : "Unknown error" },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}

