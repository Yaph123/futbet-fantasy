"use client";

import { Player } from "@/types/fantasy";
import { calculatePlayerPoints } from "@/lib/scoring";

/**
 * Temporary mock leaderboard teams
 * (later this comes from Firebase / backend)
 */
const mockTeams: { id: string; name: string; players: Player[] }[] = [
  {
    id: "team-1",
    name: "Alice FC",
    players: [
      {
        id: "fwd-1",
        name: "Haaland",
        position: "FWD",
        cost: 140,
        minutesPlayed: 90,
        goals: 2,
        assists: 0,
      },
      {
        id: "mid-1",
        name: "De Bruyne",
        position: "MID",
        cost: 105,
        minutesPlayed: 90,
        goals: 1,
        assists: 1,
      },
    ],
  },
  {
    id: "team-2",
    name: "Bob United",
    players: [
      {
        id: "gk-1",
        name: "Alisson",
        position: "GK",
        cost: 55,
        minutesPlayed: 90,
        goals: 0,
        assists: 0,
      },
      {
        id: "def-1",
        name: "Van Dijk",
        position: "DEF",
        cost: 65,
        minutesPlayed: 90,
        goals: 1,
        assists: 0,
      },
    ],
  },
];

function calculateTeamPoints(players: Player[]): number {
  return players.reduce(
    (sum, player) => sum + calculatePlayerPoints(player),
    0
  );
}

export default function Leaderboard() {
  const rankedTeams = [...mockTeams]
    .map(team => ({
      ...team,
      totalPoints: calculateTeamPoints(team.players),
    }))
    .sort((a, b) => b.totalPoints - a.totalPoints);

  return (
    <section>
      <h2>Leaderboard</h2>

      <ol>
        {rankedTeams.map(team => (
          <li key={team.id}>
            <strong>{team.name}</strong> — {team.totalPoints} pts
          </li>
        ))}
      </ol>
    </section>
  );
}
