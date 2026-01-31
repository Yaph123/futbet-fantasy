import { ensureSchema, getDbPool } from "@/lib/db";

export const runtime = "nodejs";

type PlPlayerRow = {
  id: number;
  web_name: string;
  first_name: string;
  second_name: string;
  team_name: string;
  position: string;
  cost_tenths: number;
  minutes: number;
  goals: number;
  assists: number;
  total_points: number;
  gw_minutes: number | null;
  gw_goals: number | null;
  gw_assists: number | null;
  gw_total_points: number | null;
};

export async function GET(request: Request) {
  await ensureSchema();
  const db = getDbPool();

  const url = new URL(request.url);
  const position = url.searchParams.get("position"); // GK/DEF/MID/FWD
  const limit = Math.min(Number(url.searchParams.get("limit") ?? "250"), 1000);
  const offset = Math.max(Number(url.searchParams.get("offset") ?? "0"), 0);
  const search = url.searchParams.get("q")?.trim();

  const where: string[] = [];
  const params: Array<string | number> = [];

  if (position) {
    params.push(position);
    where.push(`position = $${params.length}`);
  }

  if (search) {
    params.push(`%${search}%`);
    where.push(
      `(web_name ILIKE $${params.length} OR first_name ILIKE $${params.length} OR second_name ILIKE $${params.length})`
    );
  }

  // Determine current gameweek (if any)
  const settingsRes = await db.query<{ value: string }>(
    "SELECT value FROM pl_settings WHERE key = 'current_gw'"
  );
  const currentGw = settingsRes.rows[0]?.value ? Number(settingsRes.rows[0].value) : null;

  params.push(limit);
  const limitIdx = params.length;
  params.push(offset);
  const offsetIdx = params.length;

  let sql: string;

  if (currentGw != null) {
    // Join per-GW stats so we return current gameweek stats
    params.push(currentGw);
    const gwIdx = params.length;

    sql = `
      SELECT
        p.id,
        p.web_name,
        p.first_name,
        p.second_name,
        p.team_name,
        p.position,
        p.cost_tenths,
        p.minutes,
        p.goals,
        p.assists,
        p.total_points,
        gw.minutes AS gw_minutes,
        gw.goals AS gw_goals,
        gw.assists AS gw_assists,
        gw.total_points AS gw_total_points
      FROM pl_players p
      LEFT JOIN pl_gw_stats gw
        ON gw.player_id = p.id AND gw.gw = $${gwIdx}
      ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
      ORDER BY COALESCE(gw.total_points, 0) DESC, p.total_points DESC
      LIMIT $${limitIdx}
      OFFSET $${offsetIdx};
    `;
  } else {
    // Fallback: season totals only
    sql = `
      SELECT
        p.id,
        p.web_name,
        p.first_name,
        p.second_name,
        p.team_name,
        p.position,
        p.cost_tenths,
        p.minutes,
        p.goals,
        p.assists,
        p.total_points,
        NULL::INTEGER AS gw_minutes,
        NULL::INTEGER AS gw_goals,
        NULL::INTEGER AS gw_assists,
        NULL::INTEGER AS gw_total_points
      FROM pl_players p
      ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
      ORDER BY p.total_points DESC, p.cost_tenths DESC
      LIMIT $${limitIdx}
      OFFSET $${offsetIdx};
    `;
  }

  const result = await db.query(sql, params);

  // Shape to match the client-side Player type fields used by useTeam/scoring.
  const players = (result.rows as PlPlayerRow[]).map((r) => {
    const minutes = r.gw_minutes ?? r.minutes;
    const goals = r.gw_goals ?? r.goals;
    const assists = r.gw_assists ?? r.assists;
    const totalPoints = r.gw_total_points ?? r.total_points;

    return {
      id: String(r.id),
      name: r.web_name,
      position: r.position,
      cost: Number(r.cost_tenths),
      minutesPlayed: Number(minutes),
      goals: Number(goals),
      assists: Number(assists),
      totalPoints: Number(totalPoints),
      teamName: r.team_name,
    };
  });

  return Response.json({ ok: true, players });
}

