import Link from "next/link";
import TeamBuilder from "@/components/TeamBuilder";
import AuthGate from "@/components/AuthGate";

export default function TeamPage() {
  return (
    <main>
      <AuthGate>
        <div className="appShell">
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
            <h1>FutBet Fantasy</h1>
            <div style={{ alignSelf: "center", display: "flex", gap: 12 }}>
              <Link href="/">Hub</Link>
              <Link href="/footy-feed">Footy Feed</Link>
              <Link href="/world-cup-simulator">WC Simulator</Link>
              <Link href="/store">Player Store</Link>
              <Link href="/analytics">Analytics</Link>
            </div>
          </div>
          <TeamBuilder />
        </div>
      </AuthGate>
    </main>
  );
}

