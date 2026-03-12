import { useState, useEffect } from "react";
import { api, type FixtureGrid as FixtureGridData, type TeamRow } from "../api/client";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const DIFFICULTY_COLORS: Record<number, { bg: string; text: string }> = {
  1: { bg: "#1a7f4b", text: "#fff" },
  2: { bg: "#5a9e2f", text: "#fff" },
  3: { bg: "#e0a800", text: "#000" },
  4: { bg: "#d96b00", text: "#fff" },
  5: { bg: "#c0392b", text: "#fff" },
};

function DifficultyCell({
  opponent,
  isHome,
  difficulty,
  highScoring,
  cleanSheetLikely,
}: {
  opponent: string | null;
  isHome: boolean | null;
  difficulty: number | null;
  highScoring: boolean;
  cleanSheetLikely: boolean;
}) {
  if (!opponent) return <td className="bg-muted/20 text-muted-foreground text-center">—</td>;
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
      {highScoring && <span style={{ marginLeft: 2 }}>⚽</span>}
      {cleanSheetLikely && <span style={{ marginLeft: 2 }}>🛡</span>}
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
      setSortAsc(col === "avg_difficulty");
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
      className="px-2 py-1.5 text-left bg-muted/50 text-muted-foreground font-semibold cursor-pointer select-none whitespace-nowrap"
    >
      {label} {sortBy === col ? (sortAsc ? "▲" : "▼") : ""}
    </th>
  );

  return (
    <div>
      <h2 className="text-lg font-semibold mb-3">Fixture Difficulty Grid</h2>

      <div className="flex flex-wrap gap-3 items-center mb-4">
        <div className="flex items-center gap-1.5">
          <Label htmlFor="gw-from" className="text-sm">GW from</Label>
          <Input
            id="gw-from"
            type="number"
            value={gwFrom}
            onChange={(e) => setGwFrom(e.target.value)}
            className="w-16 h-8 text-sm"
          />
        </div>
        <div className="flex items-center gap-1.5">
          <Label htmlFor="gw-to" className="text-sm">to</Label>
          <Input
            id="gw-to"
            type="number"
            value={gwTo}
            onChange={(e) => setGwTo(e.target.value)}
            className="w-16 h-8 text-sm"
          />
        </div>
        <Button size="sm" onClick={handleFilter}>Apply</Button>
        <Button size="sm" variant="outline" onClick={() => { setGwFrom(""); setGwTo(""); load(); }}>Reset</Button>

        <div className="ml-4 flex gap-1.5 items-center">
          {([1, 2, 3, 4, 5] as const).map((d) => (
            <Badge
              key={d}
              style={{ background: DIFFICULTY_COLORS[d].bg, color: DIFFICULTY_COLORS[d].text }}
            >
              {d}
            </Badge>
          ))}
          <span className="text-xs text-muted-foreground ml-1">1=easy 5=hard</span>
        </div>
      </div>

      {loading && <p className="text-muted-foreground">Loading...</p>}
      {error && <p className="text-destructive">Error: {error}</p>}

      {data && (
        <div className="overflow-x-auto">
          <table className="border-collapse text-sm">
            <thead>
              <tr>
                <SortHeader col="position" label="Pos" />
                <SortHeader col="name" label="Team" />
                {data.gameweeks.map((gw) => (
                  <th key={gw.id} className="px-1.5 py-1.5 min-w-[54px] text-center bg-muted/50 text-muted-foreground font-semibold">
                    {gw.name}
                  </th>
                ))}
                <SortHeader col="avg_difficulty" label="Avg" />
              </tr>
            </thead>
            <tbody>
              {sortedTeams(data.teams).map((team) => (
                <tr key={team.team_id} className="border-b border-border">
                  <td className="px-2 py-1 text-muted-foreground text-center">
                    {team.league_position ?? "—"}
                  </td>
                  <td className="px-2 py-1 whitespace-nowrap font-semibold">
                    {team.team_name}
                  </td>
                  {team.fixtures.map((fix) => (
                    <DifficultyCell
                      key={fix.gw}
                      opponent={fix.opponent}
                      isHome={fix.is_home}
                      difficulty={fix.difficulty}
                      highScoring={fix.high_scoring}
                      cleanSheetLikely={fix.clean_sheet_likely}
                    />
                  ))}
                  <td className="px-2 py-1 text-center text-muted-foreground">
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
