import Link from "next/link";
import AuthGate from "@/components/AuthGate";

export default function Home() {
  return (
    <main>
      <AuthGate>
        <div className="appShell">
          <div style={{ textAlign: "center", marginBottom: 24 }}>
            <h1
              style={{
                marginBottom: 8,
                fontSize: 34,
                fontWeight: 800,
                letterSpacing: 1,
                background:
                  "linear-gradient(120deg, #ffdd55, #ff6b6b, #6b9dff)",
                WebkitBackgroundClip: "text",
                color: "transparent",
              }}
            >
              FutBet Hub
            </h1>
            <p style={{ margin: 0, opacity: 0.9 }}>
              Choose where to go next: manage your fantasy squad or dive into the football
              conversation.
            </p>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: 16,
            }}
          >
            <Link
              href="/team"
              style={{
                padding: 18,
                borderRadius: 18,
                border: "1px solid rgba(255,255,255,0.18)",
                background:
                  "radial-gradient(circle at top left, rgba(0,255,163,0.25), transparent 55%), rgba(0,0,0,0.5)",
                textDecoration: "none",
                color: "inherit",
                display: "grid",
                gap: 8,
              }}
            >
              <h2 style={{ margin: 0 }}>Fantasy Team</h2>
              <p style={{ margin: 0, fontSize: 14, opacity: 0.9 }}>
                Build your XI, manage your bench, and compete in leagues and knockouts.
              </p>
            </Link>

            <Link
              href="/footy-feed"
              style={{
                padding: 18,
                borderRadius: 18,
                border: "1px solid rgba(255,255,255,0.18)",
                background:
                  "radial-gradient(circle at top right, rgba(107,157,255,0.3), transparent 55%), rgba(0,0,0,0.5)",
                textDecoration: "none",
                color: "inherit",
                display: "grid",
                gap: 8,
              }}
            >
              <h2 style={{ margin: 0 }}>Footy Feed</h2>
              <p style={{ margin: 0, fontSize: 14, opacity: 0.9 }}>
                See what football Twitter is talking about right now – trends, debates, and
                breaking news.
              </p>
            </Link>

            <Link
              href="/world-cup-simulator"
              style={{
                padding: 18,
                borderRadius: 18,
                border: "1px solid rgba(255,255,255,0.18)",
                background:
                  "radial-gradient(circle at center, rgba(255,215,0,0.25), transparent 60%), rgba(0,0,0,0.5)",
                textDecoration: "none",
                color: "inherit",
                display: "grid",
                gap: 8,
              }}
            >
              <h2 style={{ margin: 0 }}>World Cup 2026 Simulator</h2>
              <p style={{ margin: 0, fontSize: 14, opacity: 0.9 }}>
                Simulate the entire tournament – choose winners from group stage to final.
              </p>
            </Link>
          </div>
        </div>
      </AuthGate>
    </main>
  );
}
