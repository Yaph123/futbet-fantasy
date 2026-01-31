"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTeam } from "@/hooks/useTeam";
import { calculatePlayerPoints } from "@/lib/scoring";
import { useLeague, type LeagueType } from "@/hooks/useLeague";
import PitchView from "./PitchView";
import BenchView from "./BenchView";
import styles from "./PitchView.module.css";
import Link from "next/link";
import type { Player } from "@/types/fantasy";

type AnalyticsResponse =
  | {
      ok: true;
      player: {
        id: number;
        name: string;
        teamName: string;
        position: string;
        costTenths: number;
        minutes: number;
        goals: number;
        assists: number;
        totalPoints: number;
        chancePlayingNextRound: number | null;
        news: string | null;
      };
      sentiment: {
        score: number;
        label: "positive" | "negative" | "neutral";
        tweetsAnalyzed: number;
      } | null;
      advice: string;
    }
  | { ok: false; error: string };

export default function TeamBuilder() {
  const router = useRouter();
  const {
    team,
    starters,
    bench,
    removePlayer,
    totalPoints,
    bankBudgetTenths,
    remainingBudgetTenths,
  } = useTeam();

  const formatMoney = (tenths: number) => `$${(tenths / 10).toFixed(1)}`;

  const { league, createLeague, joinFromLink, buildInviteUrl, clearLeague } = useLeague();
  const [showCreateLeague, setShowCreateLeague] = useState(false);
  const [newLeagueName, setNewLeagueName] = useState("");
  const [newLeagueType, setNewLeagueType] = useState<LeagueType>("league");
  const [joinLink, setJoinLink] = useState("");
  const [leagueMessage, setLeagueMessage] = useState<string | null>(null);

  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsError, setAnalyticsError] = useState<string | null>(null);

  const [teamName, setTeamName] = useState("");
  const [teamNameDraft, setTeamNameDraft] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const stored = window.localStorage.getItem("fantasy_team_name");
      if (stored) {
        setTeamName(stored);
        setTeamNameDraft(stored);
      }
    } catch {
      // ignore
    }
  }, []);

  function handleLogout() {
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem("fantasy_user");
        window.localStorage.removeItem("fantasy_team_name");
      } catch {
        // ignore
      }
    }
    router.replace("/login");
  }

  async function openAnalyticsForPlayer(player: Player) {
    setSelectedPlayer(player);
    setAnalytics(null);
    setAnalyticsError(null);

    const numericId = Number(player.id);
    if (!Number.isFinite(numericId)) {
      setAnalyticsError("Analytics are only available for synced Premier League players.");
      return;
    }

    try {
      setAnalyticsLoading(true);
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);
      const res = await fetch(`/api/analytics/player/${player.id}`, {
        cache: "no-store",
        signal: controller.signal,
      });
      clearTimeout(timeout);
      const json = (await res.json()) as AnalyticsResponse;
      if (!json.ok) {
        setAnalyticsError(json.error);
      } else {
        setAnalytics(json);
      }
    } catch (e) {
      setAnalyticsError(
        e instanceof Error ? e.message : "Failed to load analytics for this player."
      );
    } finally {
      setAnalyticsLoading(false);
    }
  }

  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          marginBottom: 4,
        }}
      >
        <div>
          <h1 style={{ marginBottom: 4 }}>Team Builder</h1>
          {teamName && (
            <p style={{ margin: 0, fontSize: 14, opacity: 0.9 }}>
              Team: <strong>{teamName}</strong>
            </p>
          )}
        </div>
        <button type="button" onClick={handleLogout}>
          Logout
        </button>
      </div>
      <h2>Total Points: {totalPoints}</h2>
      <p style={{ marginTop: 6, marginBottom: 10, opacity: 0.9 }}>
        Bank: <strong>{formatMoney(remainingBudgetTenths)}</strong> /{" "}
        {formatMoney(bankBudgetTenths)}
      </p>
      <p style={{ marginTop: 8, marginBottom: 18 }}>
        <Link href="/store">Go to Player Store →</Link>
      </p>

      {/* Team name section */}
      <section
        style={{
          marginBottom: 16,
          padding: 12,
          borderRadius: 14,
          border: "1px solid rgba(255,255,255,0.16)",
          background: "rgba(0,0,0,0.25)",
        }}
      >
        <h3 style={{ marginTop: 0, marginBottom: 6 }}>Name your team</h3>
        <p style={{ marginTop: 0, marginBottom: 8, fontSize: 13, opacity: 0.9 }}>
          Choose a name that will appear in leagues and leaderboards.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const trimmed = teamNameDraft.trim();
            if (!trimmed) return;
            setTeamName(trimmed);
            if (typeof window !== "undefined") {
              try {
                window.localStorage.setItem("fantasy_team_name", trimmed);
              } catch {
                // ignore
              }
            }
          }}
          style={{ display: "flex", gap: 8, flexWrap: "wrap", maxWidth: 420 }}
        >
          <input
            value={teamNameDraft}
            onChange={(e) => setTeamNameDraft(e.target.value)}
            placeholder="e.g. Yaphet FC"
            style={{
              flex: 1,
              minWidth: 0,
              padding: "8px 10px",
              borderRadius: 10,
              border: "1px solid rgba(255,255,255,0.16)",
              background: "rgba(0,0,0,0.25)",
              color: "rgba(255,255,255,0.9)",
              outline: "none",
            }}
          />
          <button type="submit">Save name</button>
        </form>
      </section>

      {/* League create/join panel */}
      <section
        style={{
          marginBottom: 16,
          padding: 12,
          borderRadius: 14,
          border: "1px solid rgba(255,255,255,0.16)",
          background: "rgba(0,0,0,0.25)",
        }}
      >
        <h3 style={{ marginTop: 0, marginBottom: 6 }}>Leagues</h3>
        {league ? (
          <>
            <p style={{ margin: 0, fontSize: 13 }}>
              Current league: <strong>{league.name}</strong> (
              {league.type === "league" ? "League" : "Knockout"})
            </p>
            <p style={{ margin: "4px 0 6px", fontSize: 12, opacity: 0.9 }}>
              Share this link so others can join:
            </p>
            <code
              style={{
                display: "block",
                fontSize: 11,
                wordBreak: "break-all",
                padding: "6px 8px",
                borderRadius: 8,
                background: "rgba(0,0,0,0.4)",
                border: "1px solid rgba(255,255,255,0.16)",
              }}
            >
              {typeof window !== "undefined"
                ? buildInviteUrl(window.location.origin)
                : "open in browser to see invite link"}
            </code>
            <div style={{ marginTop: 8, display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={() => {
                  if (typeof window === "undefined") return;
                  const invite = buildInviteUrl(window.location.origin);
                  if (!invite) return;
                  navigator.clipboard?.writeText(invite).catch(() => {});
                  setLeagueMessage("Invite link copied to clipboard.");
                }}
              >
                Copy link
              </button>
              <button
                type="button"
                onClick={() => {
                  clearLeague();
                  setLeagueMessage("You left the league.");
                }}
              >
                Leave league
              </button>
            </div>
          </>
        ) : (
          <p style={{ margin: 0, fontSize: 13, opacity: 0.9 }}>
            You&apos;re not in a league yet. Create one or paste an invite link to join.
          </p>
        )}

        <div style={{ marginTop: 10, display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => {
              setShowCreateLeague((v) => !v);
              setLeagueMessage(null);
            }}
          >
            {showCreateLeague ? "Cancel create league" : "Create league"}
          </button>
        </div>

        {showCreateLeague && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const trimmed = newLeagueName.trim();
              if (!trimmed) {
                setLeagueMessage("Please enter a league name.");
                return;
              }
              const created = createLeague(trimmed, newLeagueType);
              setShowCreateLeague(false);
              setLeagueMessage(`Created league "${created.name}". Share the link above.`);
              setNewLeagueName("");
            }}
            style={{ marginTop: 10, display: "grid", gap: 8, maxWidth: 360 }}
          >
            <label style={{ display: "grid", gap: 4, fontSize: 12 }}>
              <span>League name</span>
              <input
                value={newLeagueName}
                onChange={(e) => setNewLeagueName(e.target.value)}
                placeholder="e.g. Workmates League"
                style={{
                  padding: "8px 10px",
                  borderRadius: 10,
                  border: "1px solid rgba(255,255,255,0.16)",
                  background: "rgba(0,0,0,0.25)",
                  color: "rgba(255,255,255,0.9)",
                  outline: "none",
                }}
              />
            </label>
            <div style={{ display: "flex", gap: 10, fontSize: 12 }}>
              <label>
                <input
                  type="radio"
                  value="league"
                  checked={newLeagueType === "league"}
                  onChange={() => setNewLeagueType("league")}
                  style={{ marginRight: 4 }}
                />
                League (points over season)
              </label>
              <label>
                <input
                  type="radio"
                  value="knockout"
                  checked={newLeagueType === "knockout"}
                  onChange={() => setNewLeagueType("knockout")}
                  style={{ marginRight: 4 }}
                />
                Knockout
              </label>
            </div>
            <button type="submit">Create</button>
          </form>
        )}

        <div style={{ marginTop: 10, maxWidth: 420 }}>
          <label style={{ display: "grid", gap: 4, fontSize: 12 }}>
            <span>Join via invite link</span>
            <input
              value={joinLink}
              onChange={(e) => setJoinLink(e.target.value)}
              placeholder="Paste invite link here"
              style={{
                padding: "8px 10px",
                borderRadius: 10,
                border: "1px solid rgba(255,255,255,0.16)",
                background: "rgba(0,0,0,0.25)",
                color: "rgba(255,255,255,0.9)",
                outline: "none",
              }}
            />
          </label>
          <button
            type="button"
            style={{ marginTop: 6 }}
            onClick={() => {
              const trimmed = joinLink.trim();
              if (!trimmed) {
                setLeagueMessage("Paste an invite link first.");
                return;
              }
              const result = joinFromLink(trimmed);
              if (!result.ok) {
                setLeagueMessage(result.error ?? "Could not join league.");
              } else {
                setLeagueMessage(`Joined league "${result.league!.name}".`);
              }
            }}
          >
            Join league
          </button>
        </div>

        {leagueMessage && (
          <p style={{ marginTop: 6, fontSize: 12, opacity: 0.9 }}>{leagueMessage}</p>
        )}
      </section>

      <div className={styles.stadium}>
        <div>
          <PitchView team={starters} />
          <BenchView players={bench} />
        </div>
      </div>

      <h3>Selected Team</h3>
      {team.map((player) => (
        <div
          key={player.id}
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            maxWidth: 420,
          }}
        >
          <button
            type="button"
            onClick={() => openAnalyticsForPlayer(player)}
            style={{ all: "unset", cursor: "pointer", flex: 1 }}
          >
            {player.name} — {formatMoney(player.cost)} ·{" "}
            {calculatePlayerPoints(player)} pts
          </button>
          <button onClick={() => removePlayer(player.id)}>Remove</button>
        </div>
      ))}

      {selectedPlayer && (
        <>
          <div
            onClick={() => {
              setSelectedPlayer(null);
              setAnalytics(null);
              setAnalyticsError(null);
            }}
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(0,0,0,0.4)",
              zIndex: 40,
            }}
          />
          <aside
            style={{
              position: "fixed",
              top: 24,
              right: 16,
              bottom: 24,
              width: "min(380px, 90vw)",
              background: "rgba(10,10,15,0.98)",
              borderRadius: 16,
              border: "1px solid rgba(255,255,255,0.18)",
              boxShadow: "0 18px 50px rgba(0,0,0,0.7)",
              padding: 16,
              zIndex: 50,
              display: "flex",
              flexDirection: "column",
              gap: 8,
              overflowY: "auto",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 8,
              }}
            >
              <h2 style={{ margin: 0, fontSize: 18 }}>
                {selectedPlayer.name} ({selectedPlayer.position})
              </h2>
              <button
                type="button"
                onClick={() => {
                  setSelectedPlayer(null);
                  setAnalytics(null);
                  setAnalyticsError(null);
                }}
              >
                Close
              </button>
            </div>

            <div style={{ fontSize: 13, opacity: 0.9 }}>
              Price: <strong>{formatMoney(selectedPlayer.cost)}</strong> · Points:{" "}
              <strong>{calculatePlayerPoints(selectedPlayer)}</strong>
            </div>

            {analyticsLoading && <p>Loading analytics…</p>}
            {analyticsError && (
              <p style={{ color: "#ff9f9f", fontSize: 13 }}>{analyticsError}</p>
            )}

            {analytics && analytics.ok && (
              <>
                <p style={{ marginTop: 4, marginBottom: 8, fontSize: 14 }}>
                  {analytics.advice}
                </p>

                <div style={{ display: "grid", gap: 4, fontSize: 13 }}>
                  <div>
                    <strong>Team:</strong> {analytics.player.teamName}
                  </div>
                  <div>
                    <strong>Minutes:</strong> {analytics.player.minutes}
                  </div>
                  <div>
                    <strong>Goals / Assists:</strong> {analytics.player.goals} /{" "}
                    {analytics.player.assists}
                  </div>
                  <div>
                    <strong>Total points:</strong> {analytics.player.totalPoints}
                  </div>
                  <div>
                    <strong>Chance of starting next GW:</strong>{" "}
                    {analytics.player.chancePlayingNextRound != null
                      ? `${analytics.player.chancePlayingNextRound}%`
                      : "Unknown"}
                  </div>
                  {analytics.player.news && (
                    <div>
                      <strong>News:</strong> {analytics.player.news}
                    </div>
                  )}
                </div>

                {analytics.sentiment && (
                  <div style={{ marginTop: 10, fontSize: 13 }}>
                    <h3 style={{ margin: "4px 0 4px", fontSize: 14 }}>
                      Social sentiment
                    </h3>
                    <div>
                      <strong>Label:</strong> {analytics.sentiment.label}
                    </div>
                    <div>
                      <strong>Score:</strong> {analytics.sentiment.score} (
                      {analytics.sentiment.tweetsAnalyzed} tweets)
                    </div>
                  </div>
                )}
              </>
            )}
          </aside>
        </>
      )}
    </div>
  );
}
