"use client";

import { useEffect, useState } from "react";
import { Player, Position } from "@/types/fantasy";
import { calculatePlayerPoints } from "@/lib/scoring";
import { loadTeam, saveTeam } from "@/lib/storage";

const POSITION_LIMITS: Record<Position, number> = {
  // Squad-size limits (11 starters + 4 bench)
  GK: 2,
  DEF: 5,
  MID: 5,
  FWD: 3,
};

const MAX_PLAYERS = 15;

const STARTER_LIMITS: Record<Position, number> = {
  GK: 1,
  DEF: 4,
  MID: 4,
  FWD: 2,
};

const BANK_BUDGET_TENTHS = 1000; // $100.0

function dedupeById(players: Player[]): Player[] {
  const seen = new Set<string>();
  return players.filter(p => {
    if (seen.has(p.id)) return false;
    seen.add(p.id);
    return true;
  });
}

export function useTeam() {
  const [team, setTeam] = useState<Player[]>([]);
  const [hasLoaded, setHasLoaded] = useState(false);

  // Load + sanitize after mount to avoid SSR/CSR hydration mismatches.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTeam(dedupeById(loadTeam()));
    setHasLoaded(true);
  }, []);

  useEffect(() => {
    if (!hasLoaded) return;
    saveTeam(team);
  }, [team, hasLoaded]);

  const spentBudgetTenths = team.reduce((sum, p) => sum + (p.cost ?? 0), 0);
  const remainingBudgetTenths = BANK_BUDGET_TENTHS - spentBudgetTenths;

  function canAdd(player: Player): boolean {
    if (team.some(p => p.id === player.id)) return false;
    if (team.length >= MAX_PLAYERS) return false;
    if (remainingBudgetTenths < player.cost) return false;

    const count = team.filter(
      p => p.position === player.position
    ).length;

    return count < POSITION_LIMITS[player.position];
  }

  function addPlayer(player: Player) {
    if (!canAdd(player)) return;
    setTeam(prev => [...prev, player]);
  }

  function removePlayer(playerId: string) {
    setTeam(prev => prev.filter(p => p.id !== playerId));
  }

  // Deterministically split into 11 starters (1-4-4-2) and 4 bench.
  const starters: Player[] = [];
  const bench: Player[] = [];
  const starterCounts: Record<Position, number> = { GK: 0, DEF: 0, MID: 0, FWD: 0 };

  for (const player of team) {
    const pos = player.position;
    if (starterCounts[pos] < STARTER_LIMITS[pos] && starters.length < 11) {
      starters.push(player);
      starterCounts[pos] += 1;
    } else {
      bench.push(player);
    }
  }

  const totalPoints = team.reduce(
    (sum, player) => sum + calculatePlayerPoints(player),
    0
  );

  return {
    team,
    starters,
    bench,
    addPlayer,
    removePlayer,
    canAdd,
    totalPoints,
    bankBudgetTenths: BANK_BUDGET_TENTHS,
    spentBudgetTenths,
    remainingBudgetTenths,
  };
}
