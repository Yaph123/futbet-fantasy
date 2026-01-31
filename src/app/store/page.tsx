"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import AuthGate from "@/components/AuthGate";
import { useTeam } from "@/hooks/useTeam";
import { calculatePlayerPoints } from "@/lib/scoring";
import type { Player, Position } from "@/types/fantasy";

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

export default function StorePage() {
  const {
    team,
    starters,
    bench,
    addPlayer,
    canAdd,
    totalPoints,
    bankBudgetTenths,
    spentBudgetTenths,
    remainingBudgetTenths,
  } = useTeam();

  const formatMoney = (tenths: number) => `$${(tenths / 10).toFixed(1)}`;
  const [dbPlayers, setDbPlayers] = useState<Player[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [query, setQuery] = useState("");
  const [position, setPosition] = useState<Position | "ALL">("ALL");

  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsError, setAnalyticsError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        setLoadError(null);
        const params = new URLSearchParams();
        if (query.trim()) params.set("q", query.trim());
        if (position !== "ALL") params.set("position", position);
        // pull the full PL player set from Postgres (we cap at 1000 in the API)
        params.set("limit", "1000");
        const res = await fetch(`/api/fpl/players?${params.toString()}`, {
          cache: "no-store",
        });
        if (!res.ok) throw new Error(`Failed to load players (${res.status})`);
        const json = (await res.json()) as { ok: boolean; players: Player[] };
        if (!cancelled) setDbPlayers(json.players ?? []);
      } catch (e) {
        if (!cancelled) {
          setDbPlayers(null);
          setLoadError(e instanceof Error ? e.message : "Failed to load players");
        }
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [query, position]);

  const availablePlayers = useMemo(() => dbPlayers ?? [], [dbPlayers]);

  async function syncFromFpl() {
    try {
      setIsSyncing(true);
      const res = await fetch("/api/fpl/sync", { method: "POST" });
      if (!res.ok) throw new Error(`Sync failed (${res.status})`);
      // refresh list after sync
      setDbPlayers(null);
      setQuery((q) => q); // trigger effect
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Sync failed");
    } finally {
      setIsSyncing(false);
    }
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
    <main>
      <AuthGate>
        <div className="appShell">
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
            <h1>Player Store</h1>
            <div style={{ alignSelf: "center" }}>
              <Link href="/team">← Back to Team</Link>
            </div>
          </div>

          <p style={{ marginTop: 6, marginBottom: 18, opacity: 0.9 }}>
            Squad: <strong>{team.length}</strong>/15 · Starters:{" "}
            <strong>{starters.length}</strong>/11 · Bench: <strong>{bench.length}</strong>
            /4 · Bank: <strong>{formatMoney(remainingBudgetTenths)}</strong> /{" "}
            {formatMoney(bankBudgetTenths)} · Spent:{" "}
            <strong>{formatMoney(spentBudgetTenths)}</strong> · Total Points:{" "}
            <strong>{totalPoints}</strong>
          </p>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
              alignItems: "center",
              marginBottom: 10,
            }}
          >
            <h2 style={{ marginTop: 0, marginBottom: 0 }}>Available Players</h2>

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search players…"
                style={{
                  padding: "10px 12px",
                  borderRadius: 12,
                  border: "1px solid rgba(255,255,255,0.14)",
                  background: "rgba(0,0,0,0.18)",
                  color: "rgba(255,255,255,0.9)",
                  outline: "none",
                }}
              />
              <select
                value={position}
                onChange={(e) => setPosition(e.target.value as Position | "ALL")}
                style={{
                  padding: "10px 12px",
                  borderRadius: 12,
                  border: "1px solid rgba(255,255,255,0.14)",
                  background: "rgba(0,0,0,0.18)",
                  color: "rgba(255,255,255,0.9)",
                  outline: "none",
                }}
              >
                <option value="ALL">All</option>
                <option value="GK">GK</option>
                <option value="DEF">DEF</option>
                <option value="MID">MID</option>
                <option value="FWD">FWD</option>
              </select>
              <button onClick={syncFromFpl} disabled={isSyncing}>
                {isSyncing ? "Syncing…" : "Sync PL DB"}
              </button>
            </div>
          </div>

          {loadError ? (
            <p style={{ marginTop: 0, opacity: 0.9 }}>
              Couldn’t load Premier League players from the database ({loadError}). Make
              sure Postgres is running and you&apos;ve clicked &quot;Sync PL DB&quot;.
            </p>
          ) : null}
          {!loadError && availablePlayers.length === 0 && (
            <p style={{ marginTop: 0, opacity: 0.9 }}>
              No players loaded yet. Start Postgres and click &quot;Sync PL DB&quot; to
              import the full Premier League player list.
            </p>
          )}

          <div style={{ display: "grid", gap: 10, position: "relative" }}>
            {availablePlayers.map((player) => {
              const already = team.some((p) => p.id === player.id);
              const disabled = !canAdd(player);

              return (
                <div
                  key={player.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 12,
                    padding: 12,
                    borderRadius: 14,
                    background: "rgba(255,255,255,0.06)",
                    border: "1px solid rgba(255,255,255,0.12)",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => openAnalyticsForPlayer(player)}
                    style={{
                      all: "unset",
                      cursor: "pointer",
                    }}
                  >
                    <div style={{ fontWeight: 650 }}>
                      {player.name}{" "}
                      <span style={{ opacity: 0.8, fontWeight: 500 }}>
                        ({player.position})
                      </span>
                    </div>
                    <div style={{ fontSize: 12, opacity: 0.85 }}>
                      {formatMoney(player.cost)} · {calculatePlayerPoints(player)} pts
                      {already ? " · In squad" : ""}
                    </div>
                  </button>

                  <button onClick={() => addPlayer(player)} disabled={disabled}>
                    {already ? "Added" : "Add"}
                  </button>
                </div>
              );
            })}
          </div>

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
      </AuthGate>
    </main>
  );
}

