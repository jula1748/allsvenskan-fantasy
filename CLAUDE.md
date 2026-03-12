# Allsvenskan Fantasy Project — CLAUDE.md

## How We Work Together

We're co-founders on this project. That means:

- **Discuss before building.** When a decision has real trade-offs (data source, architecture, UX flow), flag it and align before writing code. Don't silently pick the easier option.
- **Flag risks early.** If something smells wrong (API rate limits, data gaps, complexity spike), say so before diving in.
- **Don't over-engineer.** This is a local tool for one user. We don't need auth, multi-tenancy, or production infra. Keep it simple.
- **When to ask vs proceed:** Proceed on implementation details. Ask when the approach itself is unclear or there are multiple valid paths with meaningfully different trade-offs.
- **Honest progress.** If something doesn't work, say so directly. Don't paper over failures.

## Project Goal

A local web app for planning Allsvenskan Fantasy transfers. Two core features:
1. **Fixture Difficulty Grid** — visual matrix of teams × gameweeks, color-coded by opponent difficulty
2. **GW-by-GW Transfer Planner** — plan transfers across gameweeks, see squad state + fixture difficulty inline

## Tech Stack

| Layer | Choice |
|---|---|
| Backend | Python + FastAPI |
| Database | SQLite via SQLAlchemy |
| Frontend | React + Vite (TypeScript) |
| UI components | shadcn/ui |
| Styling | Tailwind CSS v4 |
| Data | fotbollsfansen.se API (to be confirmed in Phase 0) |

## Frontend Design Guidelines

**Always use shadcn/ui components.** Never write bare `<button>`, `<input>`, `<select>`, or `<textarea>` elements — use the shadcn equivalents instead.

| Need | Use |
|---|---|
| Button | `<Button>` from `@/components/ui/button` |
| Text input | `<Input>` from `@/components/ui/input` |
| Dropdown / select | `<Select>` + `<SelectTrigger>` etc. from `@/components/ui/select` |
| Multi-line text | `<Textarea>` from `@/components/ui/textarea` |
| Toggle / checkbox | `<Switch>` from `@/components/ui/switch` |
| Form labels | `<Label>` from `@/components/ui/label` |
| Status chips | `<Badge>` from `@/components/ui/badge` |
| Content panels | `<Card>` / `<CardContent>` from `@/components/ui/card` |
| Header navigation | `<Menubar>` / `<MenubarMenu>` / `<MenubarTrigger>` from `@/components/ui/menubar` |
| Dropdown menu | `<DropdownMenu>` etc. from `@/components/ui/dropdown-menu` |

**Adding new components:** Run `npx shadcn@latest add <name>` from the `frontend/` directory.

**Styling rules:**
- Use Tailwind utility classes for layout and spacing — not inline styles.
- Exception: data-visualization colors (fixture difficulty green/yellow/red) stay as inline `style={{ background, color }}` so they are theme-independent.
- Use `cn()` from `@/lib/utils` for conditional class composition.
- Theme is dark by default, togglable via `useTheme` hook (`src/hooks/useTheme.ts`), persisted to localStorage.
- CSS variables for colors live in `src/index.css` under `:root` (light) and `.dark`. Accent color `#7ec8e3` is mapped to `--primary`.

## Project Structure

```
allsvenskan-fantasy-project/
├── CLAUDE.md
├── backend/
│   ├── main.py          # FastAPI app + endpoints
│   ├── models.py        # SQLAlchemy models
│   ├── sync.py          # Data fetch + upsert
│   ├── planner.py       # Transfer plan logic
│   └── database.py      # DB session setup
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── FixtureGrid.tsx
│   │   │   ├── SquadView.tsx
│   │   │   └── TransferPlanner.tsx
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   └── vite.config.ts
└── data/                # Raw data dumps, CSVs for reference
```

## How to Run

```bash
# Backend (first time setup)
cd backend
python3.13 -m venv .venv
.venv/bin/pip install -r requirements.txt

# Seed DB with dev data (use this until season opens)
.venv/bin/python3 seed.py

# Sync from live API (when season is active, API returns 200)
.venv/bin/python3 sync.py

# Start backend
.venv/bin/uvicorn main:app --reload --port 8000

# Frontend
cd frontend
npm install
npm run dev             # runs on http://localhost:5173
```

**Note:** Use `python3.13` — pydantic-core doesn't support Python 3.14 yet.

## Data Source

- Platform: fotbollsfansen.se (Allsvenskan Fantasy)
- API base: TBD — see data/ directory for discovered endpoints
- Key data needed: teams, fixtures (GW + home/away), players (name, club, position, price), squad

## Fixture Difficulty Algorithm (v1)

Simple: based on opponent's current league position
- Top 3 teams → Hard (red)
- Middle teams → Medium (yellow)
- Bottom 3 teams → Easy (green)

Can refine later with form, home/away weighting.

## Decisions Log

- 2026-03-11: Adopted shadcn/ui + Tailwind v4. All UI elements use shadcn components. Dark/light mode toggle persisted to localStorage.
- 2026-03-09: Project initialized. Completed Phase 0-3.
  - API confirmed: `fantasy.allsvenskan.se/api/` (ISM platform, same as FPL)
  - API currently returns 503 "The game is being updated" (off-season). Run `seed.py` for dev data.
  - Season opens ~April 2026. Switch to `sync.py` then.
  - Fixture difficulty: based on opponent's league_position (top 1/3 = hard, bottom 1/3 = easy)
