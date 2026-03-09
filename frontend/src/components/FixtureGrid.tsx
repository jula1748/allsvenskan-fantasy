import { useState, useEffect } from "react";
import { api, type FixtureGrid as FixtureGridData, type TeamRow } from "../api/client";

const DIFFICULTY_COLORS = {
  easy: { bg: "#1a7f4b", text: "#fff" },
  medium: { bg: "#e0a800", text: "#000" },
  hard: { bg: "#c0392b", text: "#fff" },
};

function DifficultyCell({
  opponent,
  isHome,
  difficulty,
}: {
  opponent: string | null;
  isHome: boolean | null;
  difficulty: "easy" | "medium" | "hard" | null;
}) {
  if (!opponent) return <td style={{ background: "#1e1e1e", color: "#555" }}>—</td>;
  const colors = difficulty ? DIFFICULTY_COLORS[difficulty] : { bg: "#333", text: "#aaa" };
  return (
    <td
      style={{
        background: colors.bg,
        color: colors.text,
        textAlign: "center",
        padding: "4px 6px",
        fontSize: "0.8rem",
        fontWeight: 600,
        minWidth: 54,
      }}
      title={`${isHome ? "vs" : "@"} ${opponent} (${difficulty})`}
    >
      {isHome ? "" : "@"}
      {opponent}
    </td>
  );
}

type SortBy = "name" | "avg_difficulty" | "position";

export function FixtureGrid() {
  const [data, setData] = useState<FixtureGridData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [gwFrom, setGwFrom] = useState<string>("");
  const [gwTo, setGwTo] = useState<string>("");
  const [sortBy, setSortBy] = useState<SortBy>("avg_difficulty");
  const [sortAsc, setSortAsc] = useState(true);

  function load(from?: number, to?: number) {
    setLoading(true);
    setError(null);
    api
      .getFixtureGrid(from, to)
      .then(setData)
      .catch((e) => setError(String(e)))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
  }, []);

  function handleFilter() {
    load(gwFrom ? Number(gwFrom) : undefined, gwTo ? Number(gwTo) : undefined);
  }

  function toggleSort(col: SortBy) {
    if (sortBy === col) setSortAsc((a) => !a);
    else {
      setSortBy(col);
      setSortAsc(col === "avg_difficulty"); // ascending difficulty = easier first
    }
  }

  function sortedTeams(teams: TeamRow[]): TeamRow[] {
    return [...teams].sort((a, b) => {
      let va: number | string, vb: number | string;
      if (sortBy === "name") {
        va = a.team_name;
        vb = b.team_name;
      } else if (sortBy === "position") {
        va = a.league_position ?? 99;
        vb = b.league_position ?? 99;
      } else {
        va = a.avg_difficulty ?? 99;
        vb = b.avg_difficulty ?? 99;
      }
      if (va < vb) return sortAsc ? -1 : 1;
      if (va > vb) return sortAsc ? 1 : -1;
      return 0;
    });
  }

  const SortHeader = ({ col, label }: { col: SortBy; label: string }) => (
    <th
      onClick={() => toggleSort(col)}
      style={{ cursor: "pointer", userSelect: "none", whiteSpace: "nowrap" }}
    >
      {label} {sortBy === col ? (sortAsc ? "▲" : "▼") : ""}
    </th>
  );

  return (
    <div>
      <h2 style={{ marginBottom: 12 }}>Fixture Difficulty Grid</h2>

      <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 16, flexWrap: "wrap" }}>
        <label>
          GW from{" "}
          <input
            type="number"
            value={gwFrom}
            onChange={(e) => setGwFrom(e.target.value)}
            style={{ width: 56, padding: "2px 4px" }}
          />
        </label>
        <label>
          to{" "}
          <input
            type="number"
            value={gwTo}
            onChange={(e) => setGwTo(e.target.value)}
            style={{ width: 56, padding: "2px 4px" }}
          />
        </label>
        <button onClick={handleFilter}>Apply</button>
        <button onClick={() => { setGwFrom(""); setGwTo(""); load(); }}>Reset</button>

        <span style={{ marginLeft: 16, color: "#888", fontSize: "0.85rem" }}>
          <span style={{ background: DIFFICULTY_COLORS.easy.bg, color: DIFFICULTY_COLORS.easy.text, padding: "2px 6px", borderRadius: 3, marginRight: 4 }}>Easy</span>
          <span style={{ background: DIFFICULTY_COLORS.medium.bg, color: DIFFICULTY_COLORS.medium.text, padding: "2px 6px", borderRadius: 3, marginRight: 4 }}>Medium</span>
          <span style={{ background: DIFFICULTY_COLORS.hard.bg, color: DIFFICULTY_COLORS.hard.text, padding: "2px 6px", borderRadius: 3 }}>Hard</span>
        </span>
      </div>

      {loading && <p>Loading...</p>}
      {error && <p style={{ color: "#e74c3c" }}>Error: {error}</p>}

      {data && (
        <div style={{ overflowX: "auto" }}>
          <table style={{ borderCollapse: "collapse", fontSize: "0.875rem" }}>
            <thead>
              <tr style={{ background: "#2a2a2a" }}>
                <SortHeader col="position" label="Pos" />
                <SortHeader col="name" label="Team" />
                {data.gameweeks.map((gw) => (
                  <th key={gw.id} style={{ padding: "4px 6px", minWidth: 54, textAlign: "center" }}>
                    {gw.name}
                  </th>
                ))}
                <SortHeader col="avg_difficulty" label="Avg" />
              </tr>
            </thead>
            <tbody>
              {sortedTeams(data.teams).map((team) => (
                <tr key={team.team_id} style={{ borderBottom: "1px solid #333" }}>
                  <td style={{ padding: "4px 8px", color: "#aaa", textAlign: "center" }}>
                    {team.league_position ?? "—"}
                  </td>
                  <td style={{ padding: "4px 8px", whiteSpace: "nowrap", fontWeight: 600 }}>
                    {team.team_name}
                  </td>
                  {team.fixtures.map((fix) => (
                    <DifficultyCell
                      key={fix.gw}
                      opponent={fix.opponent}
                      isHome={fix.is_home}
                      difficulty={fix.difficulty}
                    />
                  ))}
                  <td style={{ padding: "4px 8px", textAlign: "center", color: "#ccc" }}>
                    {team.avg_difficulty ?? "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
