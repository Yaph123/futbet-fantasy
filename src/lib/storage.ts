import { Player } from "@/types/fantasy";

const TEAM_KEY = "futbet_team";

export function loadTeam(): Player[] {
  if (typeof window === "undefined") return [];
  const raw = localStorage.getItem(TEAM_KEY);
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Player[]) : [];
  } catch {
    return [];
  }
}

export function saveTeam(team: Player[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(TEAM_KEY, JSON.stringify(team));
}
