"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AuthGate from "@/components/AuthGate";

type FootyTweet = {
  id: string;
  text: string;
  createdAt: string;
  authorName: string;
  authorUsername: string;
  likeCount: number;
  retweetCount: number;
  url: string;
  videoUrl?: string;
  thumbnailUrl?: string;
  isVideo?: boolean;
};

type FeedResponse =
  | { ok: true; tweets: FootyTweet[] }
  | { ok: false; error: string; details?: string };

export default function FootyFeedPage() {
  const [tweets, setTweets] = useState<FootyTweet[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadFeed() {
    try {
      setLoading(true);
      setError(null);
      // Force fresh fetch with timestamp and no-cache headers
      const timestamp = Date.now();
      const res = await fetch(`/api/footy-feed?_=${timestamp}`, {
        method: "GET",
        cache: "no-store",
        headers: {
          "Cache-Control": "no-cache, no-store, must-revalidate",
          Pragma: "no-cache",
        },
      });
      
      if (!res.ok) {
        throw new Error(`Failed to fetch: ${res.status}`);
      }
      
      const json = (await res.json()) as FeedResponse;
      if (!json.ok) {
        setError(json.error);
        setTweets([]);
      } else {
        // Create new array reference to force React re-render
        setTweets(json.tweets.map((t) => ({ ...t })));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load Footy Feed.");
      setTweets([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadFeed();
  }, []);

  return (
    <main>
      <AuthGate>
        <div
          className="appShell"
          style={{
            background:
              "radial-gradient(800px 500px at 0% 0%, rgba(255,255,255,0.14), transparent 60%), linear-gradient(145deg, #1a0004, #3b0010)",
            border: "1px solid rgba(255,255,255,0.18)",
            boxShadow:
              "0 22px 70px rgba(0,0,0,0.7), 0 0 40px rgba(255,255,255,0.18)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
            <div>
              <h1 style={{ marginBottom: 4 }}>Footy Feed</h1>
              <p style={{ marginTop: 0, marginBottom: 0, opacity: 0.9, fontSize: 14 }}>
                Live chatter from the football community on Reddit – see what fans are talking
                about.
              </p>
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-end",
                gap: 8,
              }}
            >
              <div style={{ display: "flex", gap: 10 }}>
                <Link href="/">Hub</Link>
                <Link href="/team">Fantasy team</Link>
              </div>
              <button type="button" onClick={loadFeed} disabled={loading}>
                {loading ? "Refreshing…" : "Refresh"}
              </button>
            </div>
          </div>

          {error && (
            <p style={{ color: "#ff9f9f", marginTop: 12 }}>
              {error}
            </p>
          )}

          {!error && loading && <p style={{ marginTop: 12 }}>Loading Footy Feed…</p>}

          <div style={{ marginTop: 16, display: "grid", gap: 10 }}>
            {tweets.map((t, idx) => (
              <article
                key={`${t.id}-${t.createdAt}-${idx}`}
                style={{
                  padding: 12,
                  borderRadius: 14,
                  background: "rgba(255,255,255,0.97)",
                  border: "1px solid rgba(255,0,64,0.35)",
                  display: "grid",
                  gap: 6,
                  color: "#1b0005",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <div style={{ fontSize: 13 }}>
                    <strong>{t.authorName}</strong>
                  </div>
                  <div style={{ fontSize: 11, opacity: 0.7 }}>
                    {new Date(t.createdAt).toLocaleString()}
                  </div>
                </div>
                <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{t.text}</p>

                {t.thumbnailUrl && !t.isVideo && (
                  <div style={{ marginTop: 8 }}>
                    <img
                      src={t.thumbnailUrl}
                      alt="Post preview"
                      style={{
                        maxWidth: "100%",
                        borderRadius: 8,
                        border: "1px solid rgba(255,255,255,0.1)",
                      }}
                    />
                  </div>
                )}

                {t.isVideo && t.videoUrl && (
                  <div style={{ marginTop: 8 }}>
                    <video
                      controls
                      style={{
                        maxWidth: "100%",
                        borderRadius: 8,
                        border: "1px solid rgba(255,255,255,0.1)",
                      }}
                    >
                      <source src={t.videoUrl} type="video/mp4" />
                      <source src={t.videoUrl} type="video/webm" />
                      Your browser does not support the video tag.
                    </video>
                  </div>
                )}

                {t.isVideo && !t.videoUrl && (
                  <div style={{ marginTop: 8, padding: 8, background: "rgba(255,255,255,0.05)", borderRadius: 8 }}>
                    <a
                      href={t.url}
                      target="_blank"
                      rel="noreferrer"
                      style={{ color: "rgba(255,255,255,0.9)", textDecoration: "none" }}
                    >
                      ▶️ Watch video on Reddit
                    </a>
                  </div>
                )}

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    fontSize: 11,
                    opacity: 0.85,
                  }}
                >
                  <div>
                    ❤️ {t.likeCount} · 💬 {t.retweetCount}
                  </div>
                  <a
                    href={t.url}
                    target="_blank"
                    rel="noreferrer"
                    style={{ color: "rgba(255,255,255,0.9)" }}
                  >
                    View on Reddit
                  </a>
                </div>
              </article>
            ))}
          </div>

          {!loading && !error && tweets.length === 0 && (
            <p style={{ marginTop: 12, opacity: 0.9 }}>
              No posts found right now. Try refreshing in a moment.
            </p>
          )}
        </div>
      </AuthGate>
    </main>
  );
}

