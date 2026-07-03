# FutBet Fantasy Demo

A personal football-fan project built for fun: part fantasy squad builder, part football culture dashboard, part "what if I ran the 2026 World Cup myself?" simulator.

This project is a love letter to the football community and everything around matchweek chaos: captain regrets, surprise benchings, football discourse, and overthinking transfers at 2am.

## Why I Built This

I wanted one place where football fandom and product building meet:

- Build and manage a fantasy-style squad with budget constraints
- Explore player stats and quick "pick or avoid" style insights
- See what the community is saying in near real-time
- Simulate tournament brackets just because football debates are never-ending

This is not meant to be a production fantasy platform. It is intentionally experimental, playful, and quick to iterate.

## Who This Is For

- Football fans who enjoy fantasy strategy and player analysis
- Friends who want to try a lightweight football demo app
- Developers who want a compact Next.js + Postgres project to learn from

## What It Does

FutBet is a small hub app with four major surfaces:

1. **Fantasy Team**
   - Build a 15-player squad
   - Track starters and bench
   - Enforce budget and squad constraints
2. **Player Store**
   - Browse and search synced Premier League players
   - Filter by position
   - Add players to your squad
   - Open player analytics drawer
3. **Player Analytics**
   - Pull player stats from local Postgres cache
   - Generate simple advice (safe pick, risky punt, avoid)
   - Optional social sentiment signal (if Twitter bearer token is configured)
4. **Footy Feed + World Cup Simulator**
   - Footy Feed aggregates fresh posts from football subreddits
   - World Cup 2026 simulator supports group picks and knockout bracket progression

## Key Features

- **Hub navigation** from a central landing page
- **Client-side auth gate** (localStorage-based sign in / sign up for demo use)
- **Fantasy squad state** with budget math and roster composition handling
- **FPL sync pipeline** from public Fantasy Premier League API into Postgres
- **Per-player analytics API** with a lightweight recommendation engine
- **Optional sentiment mode** using Twitter recent-search API when enabled
- **Football community feed** powered by Reddit football subs
- **World Cup bracket simulator** with persistent localStorage state

## Current Status

**Implemented**

- Next.js app routes for hub, team, store, analytics, footy feed, world cup simulator, and login
- API routes:
  - `/api/fpl/sync`
  - `/api/fpl/players`
  - `/api/analytics/player/[id]`
  - `/api/footy-feed`
- Postgres schema initialization on first API use
- Docker Compose for local Postgres
- UI flow for squad building, browsing, analysis, and simulator mode

**Planned / nice-to-have**

- Proper auth (replace localStorage-only auth gate)
- Multi-user leagues and shared leaderboards
- Matchweek simulation and historical snapshots
- Better sentiment model (beyond keyword scoring)
- Mobile-first polish and cleaner design system

## Architecture

Two views: football-product flow and code/system flow.

### Product flow

```mermaid
flowchart LR
  A[Login] --> B[Hub]
  B --> C[Fantasy Team]
  B --> D[Player Store]
  B --> E[Player Analytics]
  B --> F[Footy Feed]
  B --> G[World Cup Simulator]

  D --> H[/api/fpl/players]
  D --> I[/api/fpl/sync]
  E --> J[/api/analytics/player/:id]
  F --> K[/api/footy-feed]
```

### Technical stack

```text
Next.js App Router (React + TypeScript)
│
├─ UI pages + components
├─ API routes (Node runtime)
│   ├─ FPL data sync + player queries
│   ├─ Analytics endpoint
│   └─ Footy feed endpoint
│
└─ Postgres (local, via docker-compose)
    ├─ pl_players
    ├─ pl_gw_stats
    └─ pl_settings
```

## Tech Stack

- **Next.js 16** + **React 19** + **TypeScript**
- **PostgreSQL** via `pg`
- **Recharts** for analytics visuals
- **Docker Compose** for local DB setup
- **Public APIs**
  - Fantasy Premier League API
  - Reddit JSON feeds
  - (Optional) Twitter API for sentiment

## Quick Start

### 1) Clone and install

```bash
git clone git@github.com:Yaph123/futbet-fantasy_demo.git
cd futbet-fantasy_demo
npm install
```

### 2) Start Postgres

```bash
docker compose up -d
```

This starts Postgres 16 with:

- DB: `futbet_fantasy`
- user: `postgres`
- password: `postgres`
- port: `5432`

### 3) Create local env file

Create `.env.local` in the repo root:

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/futbet_fantasy

# Optional: enables sentiment in /api/analytics/player/[id]
TWITTER_BEARER_TOKEN=
```

### 4) Run app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 5) Sync Premier League players

Go to `/store` and click **Sync PL DB** once, or call:

```bash
curl -X POST http://localhost:3000/api/fpl/sync
```

After sync, player browsing and analytics will populate.

## Environment Variables

| Variable | Required | Purpose |
|----------|----------|---------|
| `DATABASE_URL` | Yes | Postgres connection string for player + stats cache |
| `TWITTER_BEARER_TOKEN` | No | Enables sentiment layer in player analytics |

## Data Model (Postgres)

Main tables initialized by `ensureSchema()`:

- `pl_players`: core player metadata + season totals
- `pl_gw_stats`: per-gameweek player stat snapshots
- `pl_settings`: lightweight key/value settings (for current gameweek)

## API Endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| `POST` | `/api/fpl/sync` | Pull FPL bootstrap data and upsert into DB |
| `GET` | `/api/fpl/players` | Query players by search/position/limit |
| `GET` | `/api/analytics/player/:id` | Player advice + optional sentiment |
| `GET` | `/api/footy-feed` | Aggregated football community feed (Reddit) |

## Notes & Limitations

- Auth is demo-only (localStorage), not production secure.
- Sentiment is heuristic/rule-based, not a full NLP model.
- The feed currently sources Reddit, even though parts of UI language may still mention Twitter.
- Data quality depends on external APIs (FPL/Reddit/Twitter uptime and schema consistency).

## Roadmap Ideas

- Proper user accounts + league tables
- Transfer history + wildcard/chip mechanics
- Better predictive models for player points
- Fixture-difficulty overlays and schedule-aware recommendations
- Social feed source expansion and ranking
- Cleaner responsive UI and design pass

## Contributing

This is a personal demo project, but feedback is always welcome. If you have ideas, open an issue or send a PR.

## Closing Note

FutBet is built in the spirit of football fandom: opinionated, chaotic, occasionally irrational, and always fun.

If this app makes one matchday more entertaining, mission accomplished.
