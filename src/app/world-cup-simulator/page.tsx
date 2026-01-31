"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AuthGate from "@/components/AuthGate";

type Team = {
  id: string;
  name: string;
  code: string;
  flag: string;
};

type Match = {
  id: string;
  team1: Team | null;
  team2: Team | null;
  winner: Team | null;
  stage: string;
  bracketPosition: number; // Position in bracket (0-31 for R32, 0-15 for R16, etc.)
};

// Official 2026 World Cup Groups (from December 2025 draw)
const GROUP_TEAMS: Record<string, Team[]> = {
  A: [
    { id: "mex", name: "Mexico", code: "MX", flag: "🇲🇽" },
    { id: "kor", name: "South Korea", code: "KR", flag: "🇰🇷" },
    { id: "zaf", name: "South Africa", code: "ZA", flag: "🇿🇦" },
    { id: "uefa-d", name: "UEFA Playoff D", code: "EU", flag: "🇪🇺" },
  ],
  B: [
    { id: "can", name: "Canada", code: "CA", flag: "🇨🇦" },
    { id: "sui", name: "Switzerland", code: "CH", flag: "🇨🇭" },
    { id: "qat", name: "Qatar", code: "QA", flag: "🇶🇦" },
    { id: "uefa-a", name: "UEFA Playoff A", code: "EU", flag: "🇪🇺" },
  ],
  C: [
    { id: "bra", name: "Brazil", code: "BR", flag: "🇧🇷" },
    { id: "mor", name: "Morocco", code: "MA", flag: "🇲🇦" },
    { id: "hti", name: "Haiti", code: "HT", flag: "🇭🇹" },
    { id: "sco", name: "Scotland", code: "GB-SCT", flag: "🏴󠁧󠁢󠁳󠁣󠁴󠁿" },
  ],
  D: [
    { id: "usa", name: "United States", code: "US", flag: "🇺🇸" },
    { id: "aus", name: "Australia", code: "AU", flag: "🇦🇺" },
    { id: "pry", name: "Paraguay", code: "PY", flag: "🇵🇾" },
    { id: "uefa-c", name: "UEFA Playoff C", code: "EU", flag: "🇪🇺" },
  ],
  E: [
    { id: "ger", name: "Germany", code: "DE", flag: "🇩🇪" },
    { id: "ecu", name: "Ecuador", code: "EC", flag: "🇪🇨" },
    { id: "civ", name: "Ivory Coast", code: "CI", flag: "🇨🇮" },
    { id: "cuw", name: "Curaçao", code: "CW", flag: "🇨🇼" },
  ],
  F: [
    { id: "ned", name: "Netherlands", code: "NL", flag: "🇳🇱" },
    { id: "jpn", name: "Japan", code: "JP", flag: "🇯🇵" },
    { id: "tun", name: "Tunisia", code: "TN", flag: "🇹🇳" },
    { id: "uefa-b", name: "UEFA Playoff B", code: "EU", flag: "🇪🇺" },
  ],
  G: [
    { id: "bel", name: "Belgium", code: "BE", flag: "🇧🇪" },
    { id: "irn", name: "Iran", code: "IR", flag: "🇮🇷" },
    { id: "egy", name: "Egypt", code: "EG", flag: "🇪🇬" },
    { id: "nzl", name: "New Zealand", code: "NZ", flag: "🇳🇿" },
  ],
  H: [
    { id: "esp", name: "Spain", code: "ES", flag: "🇪🇸" },
    { id: "uru", name: "Uruguay", code: "UY", flag: "🇺🇾" },
    { id: "sau", name: "Saudi Arabia", code: "SA", flag: "🇸🇦" },
    { id: "cpv", name: "Cape Verde", code: "CV", flag: "🇨🇻" },
  ],
  I: [
    { id: "fra", name: "France", code: "FR", flag: "🇫🇷" },
    { id: "sen", name: "Senegal", code: "SN", flag: "🇸🇳" },
    { id: "nor", name: "Norway", code: "NO", flag: "🇳🇴" },
    { id: "fifa-2", name: "FIFA Playoff 2", code: "XX", flag: "🌍" },
  ],
  J: [
    { id: "arg", name: "Argentina", code: "AR", flag: "🇦🇷" },
    { id: "aut", name: "Austria", code: "AT", flag: "🇦🇹" },
    { id: "dza", name: "Algeria", code: "DZ", flag: "🇩🇿" },
    { id: "jor", name: "Jordan", code: "JO", flag: "🇯🇴" },
  ],
  K: [
    { id: "por", name: "Portugal", code: "PT", flag: "🇵🇹" },
    { id: "col", name: "Colombia", code: "CO", flag: "🇨🇴" },
    { id: "uzb", name: "Uzbekistan", code: "UZ", flag: "🇺🇿" },
    { id: "fifa-1", name: "FIFA Playoff 1", code: "XX", flag: "🌍" },
  ],
  L: [
    { id: "eng", name: "England", code: "GB", flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿" },
    { id: "cro", name: "Croatia", code: "HR", flag: "🇭🇷" },
    { id: "pan", name: "Panama", code: "PA", flag: "🇵🇦" },
    { id: "gha", name: "Ghana", code: "GH", flag: "🇬🇭" },
  ],
};

const GROUPS = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L"];

export default function WorldCupSimulatorPage() {
  const [selectedStage, setSelectedStage] = useState<"groups" | "knockout">("groups");
  const [groupWinners, setGroupWinners] = useState<
    Record<string, { first: Team | null; second: Team | null; third: Team | null }>
  >({});
  const [allMatches, setAllMatches] = useState<Match[]>([]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("wc2026_simulator");
      if (saved) {
        try {
          const data = JSON.parse(saved);
          // eslint-disable-next-line react-hooks/set-state-in-effect
          if (data.groupWinners) setGroupWinners(data.groupWinners);
          // eslint-disable-next-line react-hooks/set-state-in-effect
          if (data.allMatches) setAllMatches(data.allMatches);
        } catch {
          // ignore
        }
      }
    }
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem(
        "wc2026_simulator",
        JSON.stringify({ groupWinners, allMatches })
      );
    }
  }, [groupWinners, allMatches]);

  // Generate knockout matches based on group results and match winners
  useEffect(() => {
    const allGroupsComplete = GROUPS.every(
      (g) => groupWinners[g]?.first && groupWinners[g]?.second && groupWinners[g]?.third
    );

    if (!allGroupsComplete) {
      setAllMatches([]);
      return;
    }

    setAllMatches((prevMatches) => {
      const newMatches: Match[] = [];

      // Round of 32: Top 2 from each group (24) + 8 best 3rd place teams
      const round32Teams: (Team | null)[] = new Array(32).fill(null);
      let r32Index = 0;

      GROUPS.forEach((group) => {
        const winners = groupWinners[group];
        if (winners?.first) round32Teams[r32Index++] = winners.first;
        if (winners?.second) round32Teams[r32Index++] = winners.second;
      });

      GROUPS.forEach((group) => {
        const winners = groupWinners[group];
        if (winners?.third && r32Index < 32) {
          round32Teams[r32Index++] = winners.third;
        }
      });

      // Create/update Round of 32 matches (preserve winners)
      for (let i = 0; i < 32; i += 2) {
        const existing = prevMatches.find((m) => m.stage === "Round of 32" && m.bracketPosition === i / 2);
        if (existing) {
          newMatches.push({
            ...existing,
            team1: round32Teams[i] || existing.team1,
            team2: round32Teams[i + 1] || existing.team2,
          });
        } else {
          newMatches.push({
            id: `r32-${i / 2}`,
            team1: round32Teams[i] || null,
            team2: round32Teams[i + 1] || null,
            winner: null,
            stage: "Round of 32",
            bracketPosition: i / 2,
          });
        }
      }

      // Round of 16: Winners from Round of 32 (use prevMatches to get updated winners)
      const r32Winners = prevMatches
        .filter((m) => m.stage === "Round of 32")
        .map((m) => m.winner)
        .filter((w): w is Team => w !== null);

      if (r32Winners.length >= 16) {
        for (let i = 0; i < 16; i += 2) {
          const existing = prevMatches.find((m) => m.stage === "Round of 16" && m.bracketPosition === i / 2);
          if (existing) {
            newMatches.push({
              ...existing,
              team1: r32Winners[i] || existing.team1,
              team2: r32Winners[i + 1] || existing.team2,
            });
          } else {
            newMatches.push({
              id: `r16-${i / 2}`,
              team1: r32Winners[i] || null,
              team2: r32Winners[i + 1] || null,
              winner: null,
              stage: "Round of 16",
              bracketPosition: i / 2,
            });
          }
        }
      }

      // Quarter-finals: Winners from Round of 16 (use prevMatches to get updated winners)
      const r16Winners = prevMatches
        .filter((m) => m.stage === "Round of 16")
        .map((m) => m.winner)
        .filter((w): w is Team => w !== null);

      if (r16Winners.length >= 8) {
        for (let i = 0; i < 8; i += 2) {
          const existing = prevMatches.find((m) => m.stage === "Quarter-finals" && m.bracketPosition === i / 2);
          if (existing) {
            newMatches.push({
              ...existing,
              team1: r16Winners[i] || existing.team1,
              team2: r16Winners[i + 1] || existing.team2,
            });
          } else {
            newMatches.push({
              id: `qf-${i / 2}`,
              team1: r16Winners[i] || null,
              team2: r16Winners[i + 1] || null,
              winner: null,
              stage: "Quarter-finals",
              bracketPosition: i / 2,
            });
          }
        }
      }

      // Semi-finals: Winners from Quarter-finals (use prevMatches to get updated winners)
      const qfWinners = prevMatches
        .filter((m) => m.stage === "Quarter-finals")
        .map((m) => m.winner)
        .filter((w): w is Team => w !== null);

      if (qfWinners.length >= 4) {
        for (let i = 0; i < 4; i += 2) {
          const existing = prevMatches.find((m) => m.stage === "Semi-finals" && m.bracketPosition === i / 2);
          if (existing) {
            newMatches.push({
              ...existing,
              team1: qfWinners[i] || existing.team1,
              team2: qfWinners[i + 1] || existing.team2,
            });
          } else {
            newMatches.push({
              id: `sf-${i / 2}`,
              team1: qfWinners[i] || null,
              team2: qfWinners[i + 1] || null,
              winner: null,
              stage: "Semi-finals",
              bracketPosition: i / 2,
            });
          }
        }
      }

      // Final: Winners from Semi-finals (use prevMatches to get updated winners)
      const sfWinners = prevMatches
        .filter((m) => m.stage === "Semi-finals")
        .map((m) => m.winner)
        .filter((w): w is Team => w !== null);

      if (sfWinners.length >= 2) {
        const existing = prevMatches.find((m) => m.stage === "Final");
        if (existing) {
          newMatches.push({
            ...existing,
            team1: sfWinners[0] || existing.team1,
            team2: sfWinners[1] || existing.team2,
          });
        } else {
          newMatches.push({
            id: "final-0",
            team1: sfWinners[0] || null,
            team2: sfWinners[1] || null,
            winner: null,
            stage: "Final",
            bracketPosition: 0,
          });
        }
      }

      return newMatches;
    });
  }, [groupWinners]);

  const allGroupsComplete = GROUPS.every(
    (g) => groupWinners[g]?.first && groupWinners[g]?.second && groupWinners[g]?.third
  );

  // Separate effect to create/update next rounds when match winners change
  useEffect(() => {
    if (!allGroupsComplete) return;

    setAllMatches((prevMatches) => {
      const updated = [...prevMatches];
      let changed = false;

      // Create/Update Round of 16 teams based on Round of 32 winners
      const r32Winners = prevMatches
        .filter((m) => m.stage === "Round of 32" && m.winner)
        .map((m) => m.winner!)
        .slice(0, 16);

      if (r32Winners.length === 16) {
        const r16Matches = prevMatches.filter((m) => m.stage === "Round of 16");
        // Create matches if they don't exist
        if (r16Matches.length === 0) {
          for (let i = 0; i < 16; i += 2) {
            updated.push({
              id: `r16-${i / 2}`,
              team1: r32Winners[i] || null,
              team2: r32Winners[i + 1] || null,
              winner: null,
              stage: "Round of 16",
              bracketPosition: i / 2,
            });
            changed = true;
          }
        } else {
          // Update existing matches
          r16Matches.forEach((match, idx) => {
            const matchIdx = prevMatches.indexOf(match);
            const team1 = r32Winners[idx * 2];
            const team2 = r32Winners[idx * 2 + 1];
            if (prevMatches[matchIdx].team1?.id !== team1.id || prevMatches[matchIdx].team2?.id !== team2.id) {
              updated[matchIdx] = { ...prevMatches[matchIdx], team1, team2 };
              changed = true;
            }
          });
        }
      }

      // Create/Update Quarter-finals teams based on Round of 16 winners
      const r16Winners = updated
        .filter((m) => m.stage === "Round of 16" && m.winner)
        .map((m) => m.winner!)
        .slice(0, 8);

      if (r16Winners.length === 8) {
        const qfMatches = updated.filter((m) => m.stage === "Quarter-finals");
        if (qfMatches.length === 0) {
          for (let i = 0; i < 8; i += 2) {
            updated.push({
              id: `qf-${i / 2}`,
              team1: r16Winners[i] || null,
              team2: r16Winners[i + 1] || null,
              winner: null,
              stage: "Quarter-finals",
              bracketPosition: i / 2,
            });
            changed = true;
          }
        } else {
          qfMatches.forEach((match, idx) => {
            const matchIdx = updated.indexOf(match);
            const team1 = r16Winners[idx * 2];
            const team2 = r16Winners[idx * 2 + 1];
            if (updated[matchIdx].team1?.id !== team1.id || updated[matchIdx].team2?.id !== team2.id) {
              updated[matchIdx] = { ...updated[matchIdx], team1, team2 };
              changed = true;
            }
          });
        }
      }

      // Create/Update Semi-finals teams based on Quarter-finals winners
      const qfWinners = updated
        .filter((m) => m.stage === "Quarter-finals" && m.winner)
        .map((m) => m.winner!)
        .slice(0, 4);

      if (qfWinners.length === 4) {
        const sfMatches = updated.filter((m) => m.stage === "Semi-finals");
        if (sfMatches.length === 0) {
          for (let i = 0; i < 4; i += 2) {
            updated.push({
              id: `sf-${i / 2}`,
              team1: qfWinners[i] || null,
              team2: qfWinners[i + 1] || null,
              winner: null,
              stage: "Semi-finals",
              bracketPosition: i / 2,
            });
            changed = true;
          }
        } else {
          sfMatches.forEach((match, idx) => {
            const matchIdx = updated.indexOf(match);
            const team1 = qfWinners[idx * 2];
            const team2 = qfWinners[idx * 2 + 1];
            if (updated[matchIdx].team1?.id !== team1.id || updated[matchIdx].team2?.id !== team2.id) {
              updated[matchIdx] = { ...updated[matchIdx], team1, team2 };
              changed = true;
            }
          });
        }
      }

      // Create/Update Final teams based on Semi-finals winners
      const sfWinners = updated
        .filter((m) => m.stage === "Semi-finals" && m.winner)
        .map((m) => m.winner!)
        .slice(0, 2);

      if (sfWinners.length === 2) {
        const finalMatch = updated.find((m) => m.stage === "Final");
        if (!finalMatch) {
          updated.push({
            id: "final-0",
            team1: sfWinners[0] || null,
            team2: sfWinners[1] || null,
            winner: null,
            stage: "Final",
            bracketPosition: 0,
          });
          changed = true;
        } else {
          const matchIdx = updated.indexOf(finalMatch);
          if (updated[matchIdx].team1?.id !== sfWinners[0].id || updated[matchIdx].team2?.id !== sfWinners[1].id) {
            updated[matchIdx] = { ...updated[matchIdx], team1: sfWinners[0], team2: sfWinners[1] };
            changed = true;
          }
        }
      }

      return changed ? updated : prevMatches;
    });
  }, [allMatches, allGroupsComplete]);

  function handleGroupSelection(group: string, position: "first" | "second" | "third", team: Team) {
    setGroupWinners((prev) => ({
      ...prev,
      [group]: {
        ...prev[group],
        [position]: team,
      },
    }));
  }

  function handleMatchWinner(matchId: string, winner: Team) {
    setAllMatches((prev) => prev.map((m) => (m.id === matchId ? { ...m, winner } : m)));
  }

  function getMatchesForStage(stage: string): Match[] {
    return allMatches.filter((m) => m.stage === stage).sort((a, b) => a.bracketPosition - b.bracketPosition);
  }

  return (
    <main>
      <AuthGate>
        <div className="appShell">
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, marginBottom: 20 }}>
            <div>
              <h1 style={{ marginBottom: 4 }}>World Cup 2026 Simulator</h1>
              <p style={{ marginTop: 0, marginBottom: 0, opacity: 0.9, fontSize: 14 }}>
                Simulate the entire tournament – choose winners at every stage.
              </p>
            </div>
            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <Link href="/">Hub</Link>
              <Link href="/team">Fantasy team</Link>
            </div>
          </div>

          <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
            <button
              type="button"
              onClick={() => setSelectedStage("groups")}
              style={{
                background: selectedStage === "groups" ? "rgba(255,255,255,0.2)" : "transparent",
                border: "1px solid rgba(255,255,255,0.3)",
              }}
            >
              Group Stage
            </button>
            <button
              type="button"
              onClick={() => setSelectedStage("knockout")}
              disabled={!allGroupsComplete}
              style={{
                background: selectedStage === "knockout" ? "rgba(255,255,255,0.2)" : "transparent",
                border: "1px solid rgba(255,255,255,0.3)",
              }}
            >
              Knockout Bracket
            </button>
          </div>

          {selectedStage === "groups" && (
            <div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16 }}>
                {GROUPS.map((group) => {
                  const teams = GROUP_TEAMS[group];
                  const winners = groupWinners[group] || { first: null, second: null, third: null };

                  return (
                    <div
                      key={group}
                      style={{
                        padding: 14,
                        borderRadius: 12,
                        background: "rgba(255,255,255,0.08)",
                        border: "1px solid rgba(255,255,255,0.15)",
                      }}
                    >
                      <h3 style={{ marginTop: 0, marginBottom: 12 }}>Group {group}</h3>
                      <div style={{ display: "grid", gap: 8 }}>
                        {teams.map((team) => (
                          <div
                            key={team.id}
                            style={{
                              padding: 8,
                              borderRadius: 8,
                              background:
                                winners.first?.id === team.id
                                  ? "rgba(0,255,0,0.2)"
                                  : winners.second?.id === team.id
                                  ? "rgba(255,255,0,0.2)"
                                  : winners.third?.id === team.id
                                  ? "rgba(255,165,0,0.2)"
                                  : "rgba(0,0,0,0.2)",
                              border:
                                winners.first?.id === team.id ||
                                winners.second?.id === team.id ||
                                winners.third?.id === team.id
                                  ? "1px solid rgba(255,255,255,0.4)"
                                  : "1px solid rgba(255,255,255,0.1)",
                              display: "flex",
                              alignItems: "center",
                              gap: 8,
                            }}
                          >
                            <span style={{ fontSize: 24 }}>{team.flag}</span>
                            <span style={{ flex: 1, fontSize: 13 }}>{team.name}</span>
                            <div style={{ display: "flex", gap: 4 }}>
                              <button
                                type="button"
                                onClick={() => handleGroupSelection(group, "first", team)}
                                style={{
                                  padding: "4px 8px",
                                  fontSize: 10,
                                  background: winners.first?.id === team.id ? "#00ff00" : "transparent",
                                  border: "1px solid rgba(255,255,255,0.3)",
                                }}
                              >
                                1st
                              </button>
                              <button
                                type="button"
                                onClick={() => handleGroupSelection(group, "second", team)}
                                style={{
                                  padding: "4px 8px",
                                  fontSize: 10,
                                  background: winners.second?.id === team.id ? "#ffff00" : "transparent",
                                  border: "1px solid rgba(255,255,255,0.3)",
                                }}
                              >
                                2nd
                              </button>
                              <button
                                type="button"
                                onClick={() => handleGroupSelection(group, "third", team)}
                                style={{
                                  padding: "4px 8px",
                                  fontSize: 10,
                                  background: winners.third?.id === team.id ? "#ffa500" : "transparent",
                                  border: "1px solid rgba(255,255,255,0.3)",
                                }}
                              >
                                3rd
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {selectedStage === "knockout" && (
            <div style={{ overflowX: "auto" }}>
              {!allGroupsComplete && (
                <div style={{ padding: 16, marginBottom: 20, background: "rgba(255,255,0,0.1)", border: "1px solid rgba(255,255,0,0.3)", borderRadius: 8 }}>
                  <p style={{ margin: 0, fontSize: 14 }}>
                    Complete all group stages (select 1st, 2nd, and 3rd place for all 12 groups) to unlock the Round of 32.
                  </p>
                  <p style={{ margin: "8px 0 0 0", fontSize: 12, opacity: 0.8 }}>
                    Groups completed: {GROUPS.filter((g) => groupWinners[g]?.first && groupWinners[g]?.second && groupWinners[g]?.third).length} / 12
                  </p>
                </div>
              )}
              {allGroupsComplete && getMatchesForStage("Round of 32").length === 0 && (
                <div style={{ padding: 16, marginBottom: 20, background: "rgba(255,0,0,0.1)", border: "1px solid rgba(255,0,0,0.3)", borderRadius: 8 }}>
                  <p style={{ margin: 0, fontSize: 14 }}>
                    Round of 32 matches are being generated... If they don't appear, try refreshing the page.
                  </p>
                </div>
              )}
              {["Round of 32", "Round of 16", "Quarter-finals", "Semi-finals", "Final"].map((stage) => {
                const matches = getMatchesForStage(stage);
                if (matches.length === 0) return null;

                return (
                  <div key={stage} style={{ marginBottom: 40 }}>
                    <h2 style={{ marginBottom: 16, fontSize: 20 }}>{stage}</h2>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: `repeat(${Math.min(matches.length, 4)}, 1fr)`,
                        gap: 12,
                        minWidth: matches.length * 200,
                      }}
                    >
                      {matches.map((match) => (
                        <div
                          key={match.id}
                          style={{
                            padding: 10,
                            borderRadius: 10,
                            background: "rgba(255,255,255,0.08)",
                            border: "1px solid rgba(255,255,255,0.15)",
                            display: "grid",
                            gap: 6,
                          }}
                        >
                          <div
                            style={{
                              padding: 6,
                              borderRadius: 6,
                              background: match.winner?.id === match.team1?.id ? "rgba(0,255,0,0.2)" : "transparent",
                              border: match.winner?.id === match.team1?.id ? "1px solid rgba(0,255,0,0.5)" : "1px solid transparent",
                              display: "flex",
                              alignItems: "center",
                              gap: 6,
                            }}
                          >
                            {match.team1 ? (
                              <>
                                <span style={{ fontSize: 18 }}>{match.team1.flag}</span>
                                <span style={{ flex: 1, fontSize: 11 }}>{match.team1.name}</span>
                                <button
                                  type="button"
                                  onClick={() => handleMatchWinner(match.id, match.team1!)}
                                  style={{
                                    padding: "2px 8px",
                                    fontSize: 9,
                                    background: match.winner?.id === match.team1.id ? "#00ff00" : "transparent",
                                    border: "1px solid rgba(255,255,255,0.3)",
                                  }}
                                >
                                  ✓
                                </button>
                              </>
                            ) : (
                              <span style={{ fontSize: 10, opacity: 0.5 }}>TBD</span>
                            )}
                          </div>
                          <div style={{ fontSize: 12, textAlign: "center", opacity: 0.6 }}>vs</div>
                          <div
                            style={{
                              padding: 6,
                              borderRadius: 6,
                              background: match.winner?.id === match.team2?.id ? "rgba(0,255,0,0.2)" : "transparent",
                              border: match.winner?.id === match.team2?.id ? "1px solid rgba(0,255,0,0.5)" : "1px solid transparent",
                              display: "flex",
                              alignItems: "center",
                              gap: 6,
                            }}
                          >
                            {match.team2 ? (
                              <>
                                <span style={{ fontSize: 18 }}>{match.team2.flag}</span>
                                <span style={{ flex: 1, fontSize: 11 }}>{match.team2.name}</span>
                                <button
                                  type="button"
                                  onClick={() => handleMatchWinner(match.id, match.team2!)}
                                  style={{
                                    padding: "2px 8px",
                                    fontSize: 9,
                                    background: match.winner?.id === match.team2.id ? "#00ff00" : "transparent",
                                    border: "1px solid rgba(255,255,255,0.3)",
                                  }}
                                >
                                  ✓
                                </button>
                              </>
                            ) : (
                              <span style={{ fontSize: 10, opacity: 0.5 }}>TBD</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}

              {getMatchesForStage("Final").some((m) => m.winner) && (
                <div
                  style={{
                    marginTop: 40,
                    padding: 24,
                    borderRadius: 16,
                    background: "linear-gradient(135deg, rgba(255,215,0,0.3), rgba(255,165,0,0.2))",
                    border: "2px solid rgba(255,215,0,0.5)",
                    textAlign: "center",
                  }}
                >
                  <h2 style={{ marginTop: 0, fontSize: 28 }}>🏆 World Cup 2026 Champion 🏆</h2>
                  {getMatchesForStage("Final")[0]?.winner && (
                    <>
                      <div style={{ fontSize: 64, marginTop: 10 }}>
                        {getMatchesForStage("Final")[0].winner!.flag}
                      </div>
                      <div style={{ fontSize: 32, fontWeight: 700, marginTop: 12 }}>
                        {getMatchesForStage("Final")[0].winner!.name}
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </AuthGate>
    </main>
  );
}
