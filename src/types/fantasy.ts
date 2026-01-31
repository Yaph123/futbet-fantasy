export type Position = "GK" | "DEF" | "MID" | "FWD";

export interface Player {
  id: string;
  name: string;
  position: Position;
  /**
   * Player cost in "tenths" to avoid float math.
   * Example: 55 === $5.5
   */
  cost: number;
  minutesPlayed: number;
  goals: number;
  assists: number;
}
