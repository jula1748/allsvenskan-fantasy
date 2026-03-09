# Allsvenskan Fantasy

A local web app for planning Allsvenskan Fantasy transfers. Two core features:

1. **Fixture Difficulty Grid** — visual matrix of all clubs × gameweeks, color-coded by opponent difficulty. Sortable, filterable, with optional personal overrides.
2. **Transfer Planner** — plan GW-by-GW transfers, track squad state across gameweeks, see fixture difficulty inline per player.

## Running the app

**Backend**
```bash
cd backend
python3.13 -m venv .venv          # first time only
.venv/bin/pip install -r requirements.txt  # first time only

.venv/bin/python3 seed.py         # populate DB with 2026 fixtures (use until API opens)
.venv/bin/uvicorn main:app --reload --port 8000
```

**Frontend**
```bash
cd frontend
npm install   # first time only
npm run dev   # http://localhost:5173
```

## Data sources

### Fantasy API — `fantasy.allsvenskan.se/api/`
The primary source for **players, prices, and squad data**. Same ISM platform as Fantasy Premier League.

Key endpoints (no auth required for reads):
- `GET /api/bootstrap-static/` — all teams, players, gameweeks in one call
- `GET /api/fixtures/` — full season fixture list
- `GET /api/entry/{entry_id}/event/{gw}/picks/` — your squad (entry ID visible in the fantasy app URL)

**Season timing:** The API returns `503 "The game is being updated."` during the off-season. It opens when the season starts (Allsvenskan 2026 kicks off April 4). Run `sync.py` once it's live to replace seed data with real players and prices.

**Strength values:** The bootstrap-static response includes a `strength` field (int, 1–5) per team, set by the game operators. This is what drives fixture difficulty ratings in the app. However:
- The field is marked optional in community documentation
- On smaller ISM-platform leagues it sometimes comes back null at season open
- If null, all teams will show as medium difficulty until values are populated

When you run `sync.py`, check the output — if league positions all end up equal something is off. Fallback: use the allsvenskan.se standings (available via GraphQL) as a proxy for rankings, or use the Predictions page to set manual overrides for any fixture.

### allsvenskan.se GraphQL — `gql.sportomedia.se/graphql`
Source for the **real 2026 fixture schedule** baked into `seed.py`. Query used:
```graphql
{ matchesForLeague(configLeagueName: "allsvenskan", configSeasonStartYear: 2026) {
    matches { id round startDate homeTeamName visitingTeamName homeTeamAbbrv visitingTeamAbbrv }
} }
```
Also has `standingsForLeague` (live table) and `teamsForLeague` (team metadata). No auth required.

## Fixture difficulty algorithm

Based on opponent's `league_position` (set from API strength or seed ranking):
- **Top 1/3** (positions 1–5): Hard 🔴
- **Middle** (positions 6–11): Medium 🟡
- **Bottom 1/3** (positions 12–16): Easy 🟢

You can override any fixture's difficulty on the **Predictions** page — useful for rivalry matches, teams that struggle on specific grounds, or known seasonal patterns. Overrides are stored locally and shown distinctly in the fixture grid.

## Project structure

```
backend/
  main.py          # FastAPI app + all endpoints
  models.py        # SQLAlchemy models
  sync.py          # Live API sync (run when fantasy API opens)
  seed.py          # Real 2026 fixture data, placeholder players
  planner.py       # Transfer simulation logic
  database.py      # SQLite engine
  fantasy.db       # SQLite database (created on first run)

frontend/src/
  components/
    FixtureGrid.tsx      # Team × GW difficulty matrix
    Predictions.tsx      # Manual fixture difficulty overrides
    TransferPlanner.tsx  # GW-by-GW transfer scheduler
  api/client.ts          # API client
```
