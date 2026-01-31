"use client";

import { useEffect, useState } from "react";

export type LeagueType = "league" | "knockout";

export type League = {
  code: string;
  name: string;
  type: LeagueType;
};

const STORAGE_KEY = "fantasy_current_league";

function generateCode(): string {
  return Math.random().toString(36).slice(2, 10);
}

export function useLeague() {
  const [league, setLeague] = useState<League | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    // Load from storage
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setLeague(JSON.parse(raw));
      }
    } catch {
      // ignore
    }
    // Check URL join parameters
    try {
      const params = new URLSearchParams(window.location.search);
      const code = params.get("leagueCode");
      const name = params.get("leagueName");
      const typeParam = params.get("leagueType") as LeagueType | null;
      if (code && name && (typeParam === "league" || typeParam === "knockout")) {
        const fromLink: League = { code, name, type: typeParam };
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fromLink));
        setLeague(fromLink);
      }
    } catch {
      // ignore
    }
  }, []);

  function persist(next: League | null) {
    setLeague(next);
    if (typeof window === "undefined") return;
    try {
      if (next) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } else {
        window.localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // ignore
    }
  }

  function createLeague(name: string, type: LeagueType): League {
    const league: League = { code: generateCode(), name, type };
    persist(league);
    return league;
  }

  function joinFromLink(link: string): { ok: boolean; league?: League; error?: string } {
    try {
      const url = new URL(link);
      const code = url.searchParams.get("leagueCode");
      const name = url.searchParams.get("leagueName");
      const typeParam = url.searchParams.get("leagueType") as LeagueType | null;
      if (!code || !name || !(typeParam === "league" || typeParam === "knockout")) {
        return { ok: false, error: "Invalid invite link." };
      }
      const league: League = { code, name, type: typeParam };
      persist(league);
      return { ok: true, league };
    } catch {
      return { ok: false, error: "Invalid invite link." };
    }
  }

  function buildInviteUrl(origin: string): string {
    if (!league) return "";
    const url = new URL(origin);
    url.pathname = "/";
    url.searchParams.set("leagueCode", league.code);
    url.searchParams.set("leagueName", league.name);
    url.searchParams.set("leagueType", league.type);
    return url.toString();
  }

  function clearLeague() {
    persist(null);
  }

  return { league, createLeague, joinFromLink, buildInviteUrl, clearLeague };
}

