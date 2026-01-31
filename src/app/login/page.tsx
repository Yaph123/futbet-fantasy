"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type StoredUser = {
  id: string;
  username: string;
  password: string;
};

const CURRENT_USER_KEY = "fantasy_user";
const ACCOUNTS_KEY = "fantasy_accounts";

function generateUserId(): string {
  try {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
      return crypto.randomUUID();
    }
  } catch {
    // ignore
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [accounts, setAccounts] = useState<StoredUser[]>([]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const rawCurrent = window.localStorage.getItem(CURRENT_USER_KEY);
    if (rawCurrent) {
      router.replace("/");
      return;
    }
    try {
      const rawAccounts = window.localStorage.getItem(ACCOUNTS_KEY);
      if (rawAccounts) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setAccounts(JSON.parse(rawAccounts));
      }
    } catch {
      // ignore parse errors
    }
  }, [router]);

  function persistAccounts(next: StoredUser[]) {
    setAccounts(next);
    try {
      if (typeof window !== "undefined") {
        window.localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(next));
      }
    } catch {
      // ignore storage errors
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const u = username.trim();
    const p = password.trim();
    if (!u || !p) {
      setError("Please enter a username and password.");
      return;
    }

    if (mode === "signup") {
      const existing = accounts.find((acc) => acc.username.toLowerCase() === u.toLowerCase());
      if (existing) {
        setError("That username is already taken. Try signing in instead.");
        return;
      }
      const user: StoredUser = { id: generateUserId(), username: u, password: p };
      const nextAccounts = [...accounts, user];
      persistAccounts(nextAccounts);
      try {
        window.localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
      } catch {
        // ignore
      }
      router.replace("/");
      return;
    }

    // Sign in
    const match = accounts.find((acc) => acc.username.toLowerCase() === u.toLowerCase());
    if (!match) {
      setError("No account found with that username.");
      return;
    }
    if (match.password !== p) {
      setError("Incorrect password.");
      return;
    }
    try {
      window.localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(match));
    } catch {
      // ignore
    }
    router.replace("/");
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div className="appShell" style={{ maxWidth: 420, width: "100%" }}>
        <div style={{ textAlign: "center", marginBottom: 24 }}>
          <h1
            style={{
              margin: 0,
              fontSize: 32,
              fontWeight: 800,
              letterSpacing: 1,
              background:
                "linear-gradient(120deg, #ffdd55, #ff6b6b, #6b9dff)",
              WebkitBackgroundClip: "text",
              color: "transparent",
            }}
          >
            FutBet Fantasy
          </h1>
          <p style={{ marginTop: 8, marginBottom: 0, opacity: 0.9 }}>
            Sign in to build your ultimate Premier League squad.
          </p>
        </div>

        <div
          style={{
            display: "flex",
            gap: 8,
            marginBottom: 16,
            background: "rgba(0,0,0,0.35)",
            borderRadius: 999,
            padding: 4,
          }}
        >
          <button
            type="button"
            onClick={() => {
              setMode("signin");
              setError(null);
            }}
            style={{
              flex: 1,
              borderRadius: 999,
              border: "none",
              background:
                mode === "signin"
                  ? "linear-gradient(120deg, #ffdd55, #ff6b6b)"
                  : "transparent",
              color: mode === "signin" ? "#000" : "rgba(255,255,255,0.8)",
              fontWeight: 600,
              padding: "8px 0",
              cursor: "pointer",
            }}
          >
            Sign in
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("signup");
              setError(null);
            }}
            style={{
              flex: 1,
              borderRadius: 999,
              border: "none",
              background:
                mode === "signup"
                  ? "linear-gradient(120deg, #6b9dff, #9b6bff)"
                  : "transparent",
              color: mode === "signup" ? "#000" : "rgba(255,255,255,0.8)",
              fontWeight: 600,
              padding: "8px 0",
              cursor: "pointer",
            }}
          >
            Create account
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          style={{
            display: "grid",
            gap: 14,
          }}
        >
          <label style={{ display: "grid", gap: 4, fontSize: 13 }}>
            <span>Username</span>
            <input
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                if (error) setError(null);
              }}
              placeholder="e.g. futbet_king"
              style={{
                padding: "10px 12px",
                borderRadius: 12,
                border: "1px solid rgba(255,255,255,0.16)",
                background: "rgba(0,0,0,0.35)",
                color: "rgba(255,255,255,0.9)",
                outline: "none",
              }}
            />
          </label>

          <label style={{ display: "grid", gap: 4, fontSize: 13 }}>
            <span>Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Enter a password"
              style={{
                padding: "10px 12px",
                borderRadius: 12,
                border: "1px solid rgba(255,255,255,0.16)",
                background: "rgba(0,0,0,0.35)",
                color: "rgba(255,255,255,0.9)",
                outline: "none",
              }}
            />
          </label>

          {error && (
            <p style={{ color: "#ff9f9f", fontSize: 13, margin: 0 }}>{error}</p>
          )}

          <button
            type="submit"
            style={{ marginTop: 6, width: "100%", justifySelf: "center" }}
          >
            {mode === "signin" ? "Sign in" : "Create account"}
          </button>
        </form>

        {accounts.length > 0 && (
          <div style={{ marginTop: 18, fontSize: 12, opacity: 0.85 }}>
            <div style={{ marginBottom: 4 }}>Remembered accounts:</div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {accounts.map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => {
                    setUsername(acc.username);
                    setMode("signin");
                    setError(null);
                  }}
                  style={{
                    padding: "4px 10px",
                    borderRadius: 999,
                    border: "1px solid rgba(255,255,255,0.25)",
                    background: "rgba(0,0,0,0.4)",
                    color: "rgba(255,255,255,0.9)",
                    cursor: "pointer",
                    fontSize: 11,
                  }}
                >
                  {acc.username}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

