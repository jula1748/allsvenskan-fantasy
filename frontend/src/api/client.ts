const BASE = "http://localhost:8000";

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json();
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json();
}

async function put<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json();
}

async function del(path: string): Promise<void> {
  const res = await fetch(`${BASE}${path}`, { method: "DELETE" });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
}

export type Difficulty = 1 | 2 | 3 | 4 | 5;
export type DifficultyOverride = Difficulty | null;

export interface FixtureCell {
  gw: number;
  gw_name: string;
  opponent: string | null;
  opponent_id: number | null;
  is_home: boolean | null;
  difficulty: Difficulty | null;
  high_scoring: boolean;
  clean_sheet_likely: boolean;
}

export interface TeamRow {
  team_id: number;
  team_name: string;
  team_short: string;
  league_position: number | null;
  fixtures: FixtureCell[];
  avg_difficulty: number | null;
}

export interface FixtureGrid {
  gameweeks: { id: number; name: string }[];
  teams: TeamRow[];
}

export interface TeamListing {
  id: number;
  name: string;
  short_name: string;
  league_position: number | null;
  user_strength: number | null;
}

export interface FixtureListing {
  id: number;
  gw: number;
  home_team: { id: number; name: string; short: string };
  away_team: { id: number; name: string; short: string };
  home_difficulty: Difficulty;
  away_difficulty: Difficulty;
  home_difficulty_override: DifficultyOverride;
  away_difficulty_override: DifficultyOverride;
  high_scoring: boolean;
  clean_sheet_likely: boolean;
}

export interface Player {
  id: number;
  name: string;
  full_name: string;
  team_id: number;
  team_short: string;
  position: string;
  position_id: number;
  cost: number;
  cost_display: string;
  total_points: number;
  form: string;
  points_per_game: string;
  selected_by_percent: string;
  status: string;
}

export interface SquadPlayer {
  id: number;
  name: string;
  team_short: string;
  position: string;
  cost: number;
  multiplier: number;
  is_captain: boolean;
  is_vice_captain: boolean;
  fixture: {
    opponent: string;
    is_home: boolean;
    difficulty: Difficulty;
    high_scoring: boolean;
    clean_sheet_likely: boolean;
  } | null;
}

export interface Plan {
  id: number;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface PlanDetail extends Plan {
  starting_squad: number[];
  transfers: Transfer[];
}

export interface Transfer {
  gw: number;
  sell_id: number | null;
  buy_id: number | null;
}

export interface SimulatedGW {
  gw: number;
  squad: {
    id: number;
    name: string;
    team_short: string;
    position: string;
    cost: number;
    fixture: {
      opponent: string;
      is_home: boolean;
      difficulty: Difficulty;
      high_scoring: boolean;
      clean_sheet_likely: boolean;
    } | null;
  }[];
}

export const api = {
  getFixtureGrid: (gwFrom?: number, gwTo?: number) => {
    const params = new URLSearchParams();
    if (gwFrom) params.set("gw_from", String(gwFrom));
    if (gwTo) params.set("gw_to", String(gwTo));
    const qs = params.toString();
    return get<FixtureGrid>(`/fixture-grid${qs ? "?" + qs : ""}`);
  },
  getTeams: () => get<TeamListing[]>("/teams"),
  setTeamStrength: (id: number, strength: number) =>
    put<{ id: number; user_strength: number }>(`/teams/${id}/strength`, { strength }),
  getFixtures: (gwFrom?: number, gwTo?: number) => {
    const params = new URLSearchParams();
    if (gwFrom) params.set("gw_from", String(gwFrom));
    if (gwTo) params.set("gw_to", String(gwTo));
    const qs = params.toString();
    return get<FixtureListing[]>(`/fixtures${qs ? "?" + qs : ""}`);
  },
  setFixtureRating: (
    id: number,
    payload: {
      home_rating?: number | null;
      away_rating?: number | null;
      high_scoring?: boolean;
      clean_sheet_likely?: boolean;
    }
  ) => put<{ id: number }>(`/fixtures/${id}/rating`, payload),
  getPlayers: (teamId?: number, position?: number) => {
    const params = new URLSearchParams();
    if (teamId) params.set("team_id", String(teamId));
    if (position) params.set("position", String(position));
    const qs = params.toString();
    return get<Player[]>(`/players${qs ? "?" + qs : ""}`);
  },
  getSquad: (entryId: number, gw?: number) => {
    const params = new URLSearchParams({ entry_id: String(entryId) });
    if (gw) params.set("gw", String(gw));
    return get<{ gw: number; entry_id: number; players: SquadPlayer[] }>(`/squad?${params}`);
  },
  listPlans: () => get<Plan[]>("/plans"),
  getPlan: (id: number) => get<PlanDetail>(`/plans/${id}`),
  createPlan: (body: { name: string; starting_squad: number[]; transfers: Transfer[] }) =>
    post<{ id: number; name: string }>("/plans", body),
  updatePlan: (id: number, body: Partial<{ name: string; starting_squad: number[]; transfers: Transfer[] }>) =>
    put<{ id: number; name: string }>(`/plans/${id}`, body),
  deletePlan: (id: number) => del(`/plans/${id}`),
  simulatePlan: (id: number, gwFrom?: number, gwTo?: number) => {
    const params = new URLSearchParams();
    if (gwFrom) params.set("gw_from", String(gwFrom));
    if (gwTo) params.set("gw_to", String(gwTo));
    const qs = params.toString();
    return get<{ plan_id: number; plan_name: string; states: SimulatedGW[] }>(
      `/plans/${id}/simulate${qs ? "?" + qs : ""}`
    );
  },
};
