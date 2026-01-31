"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AuthGate from "@/components/AuthGate";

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

type PlayerSummary = {
  id: string;
  name: string;
  position: string;
  teamName?: string;
  totalPoints?: number;
};

const formatMoney = (tenths: number) => `$${(tenths / 10).toFixed(1)}`;

export default function AnalyticsPage() {
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<PlayerSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null);
  const [loadingList, setLoadingList] = useState(false);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!search.trim()) {
      setResults([]);
      return;
    }
    let cancelled = false;
    async function load() {
      try {
        setLoadingList(true);
        setError(null);
        const params = new URLSearchParams({
          q: search.trim(),
          limit: "20",
        });
        const res = await fetch(`/api/fpl/players?${params.toString()}`, {
          cache: "no-store",
        });
        if (!res.ok) throw new Error(`Failed to search players (${res.status})`);
        const json = (await res.json()) as {
          ok: boolean;
          players: {
            id: string;
            name: string;
            position: string;
            teamName?: string;
            totalPoints?: number;
          }[];
        };
        if (!cancelled) setResults(json.players ?? []);
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Failed to search players");
        }
      } finally {
        if (!cancelled) setLoadingList(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [search]);

  async function loadAnalytics(id: string) {
    try {
      setSelectedId(id);
      setAnalytics(null);
      setLoadingAnalytics(true);
      setError(null);
      const res = await fetch(`/api/analytics/player/${id}`, { cache: "no-store" });
      const json = (await res.json()) as AnalyticsResponse;
      if (!json.ok) {
        setError(json.error);
      } else {
        setAnalytics(json);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load analytics");
    } finally {
      setLoadingAnalytics(false);
    }
  }

  return (
    <main>
      <AuthGate>
        <div className="appShell">
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
            <h1>Player Analytics</h1>
            <div style={{ alignSelf: "center" }}>
              <Link href="/team">← Back to Team</Link>
            </div>
          </div>

          <p style={{ marginTop: 6, marginBottom: 18, opacity: 0.9 }}>
            Search for a Premier League player to see stats, social sentiment, and a simple
            pick/avoid recommendation.
          </p>

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Type a player name, e.g. Haaland"
            style={{
              width: "100%",
              maxWidth: 420,
              padding: "10px 12px",
              borderRadius: 12,
              border: "1px solid rgba(255,255,255,0.14)",
              background: "rgba(0,0,0,0.18)",
              color: "rgba(255,255,255,0.9)",
              outline: "none",
              marginBottom: 14,
            }}
          />

          {loadingList && <p>Searching players…</p>}
          {error && (
            <p style={{ color: "#ff9f9f", marginTop: 4 }}>
              {error}
            </p>
          )}

          {results.length > 0 && (
            <div style={{ display: "grid", gap: 8, marginBottom: 20 }}>
              {results.map((p) => (
                <button
                  key={p.id}
                  onClick={() => loadAnalytics(p.id)}
                  style={{
                    textAlign: "left",
                    borderRadius: 12,
                    padding: 10,
                    border:
                      selectedId === p.id
                        ? "1px solid rgba(255,255,255,0.7)"
                        : "1px solid rgba(255,255,255,0.16)",
                    background:
                      selectedId === p.id
                        ? "rgba(255,255,255,0.18)"
                        : "rgba(255,255,255,0.06)",
                    cursor: "pointer",
                  }}
                >
                  <div style={{ fontWeight: 650 }}>
                    {p.name}{" "}
                    <span style={{ opacity: 0.8, fontWeight: 500 }}>({p.position})</span>
                  </div>
                  <div style={{ fontSize: 12, opacity: 0.85 }}>
                    {p.teamName ?? "Unknown team"}
                    {typeof p.totalPoints === "number" ? ` · ${p.totalPoints} pts` : null}
                  </div>
                </button>
              ))}
            </div>
          )}

          {loadingAnalytics && <p>Loading analytics…</p>}

          {analytics && analytics.ok && (
            <section style={{ marginTop: 10 }}>
              <h2>Advice for {analytics.player.name}</h2>
              <p style={{ marginTop: 4, marginBottom: 10 }}>{analytics.advice}</p>

              <div style={{ display: "grid", gap: 4, fontSize: 14 }}>
                <div>
                  <strong>Team:</strong> {analytics.player.teamName}
                </div>
                <div>
                  <strong>Position:</strong> {analytics.player.position}
                </div>
                <div>
                  <strong>Price:</strong> {formatMoney(analytics.player.costTenths)}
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
                <div style={{ marginTop: 12, fontSize: 14 }}>
                  <h3>Social sentiment</h3>
                  <div>
                    <strong>Label:</strong> {analytics.sentiment.label}
                  </div>
                  <div>
                    <strong>Score:</strong> {analytics.sentiment.score} (
                    {analytics.sentiment.tweetsAnalyzed} tweets)
                  </div>
                </div>
              )}
            </section>
          )}
        </div>
      </AuthGate>
    </main>
  );
}

