import { Position } from "@/types/fantasy";

interface ScoringInput {
  position: Position;
  minutesPlayed: number;
  goals: number;
  assists: number;
}

export function calculatePlayerPoints({
  position,
  minutesPlayed,
  goals,
  assists,
}: ScoringInput): number {
  let points = 0;

  if (minutesPlayed > 0) points += 1;
  if (minutesPlayed >= 60) points += 1;

  const goalPoints: Record<Position, number> = {
    GK: 6,
    DEF: 6,
    MID: 5,
    FWD: 4,
  };

  points += goals * goalPoints[position];
  points += assists * 3;

  return points;
}
