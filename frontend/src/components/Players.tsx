import { useState, useEffect } from "react";
import { api, type Player } from "../api/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const POSITIONS = ["All", "GK", "DEF", "MID", "FWD"];
const MAX_COMPARE = 5;

type SortKey = "name" | "team_short" | "position" | "cost" | "total_points" | "form" | "selected_by_percent";

export function Players() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [posFilter, setPosFilter] = useState("All");
  const [teamFilter, setTeamFilter] = useState("All");
  const [sortKey, setSortKey] = useState<SortKey>("total_points");
  const [sortAsc, setSortAsc] = useState(false);

  const [selected, setSelected] = useState<Set<number>>(new Set());

  useEffect(() => {
    api.getPlayers()
      .then(setPlayers)
      .catch((e) => setError(String(e)))
      .finally(() => setLoading(false));
  }, []);

  const teams = ["All", ...Array.from(new Set(players.map((p) => p.team_short))).sort()];

  const filtered = players
    .filter((p) => {
      if (posFilter !== "All" && p.position !== posFilter) return false;
      if (teamFilter !== "All" && p.team_short !== teamFilter) return false;
      if (search) {
        const q = search.toLowerCase();
        if (!p.name.toLowerCase().includes(q) && !p.team_short.toLowerCase().includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      let va: number | string = a[sortKey] ?? 0;
      let vb: number | string = b[sortKey] ?? 0;
      // Numeric coercion for string fields like form
      if (sortKey === "form" || sortKey === "selected_by_percent") {
        va = parseFloat(va as string) || 0;
        vb = parseFloat(vb as string) || 0;
      }
      if (va < vb) return sortAsc ? -1 : 1;
      if (va > vb) return sortAsc ? 1 : -1;
      return 0;
    });

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortAsc((v) => !v);
    else { setSortKey(key); setSortAsc(false); }
  }

  function toggleSelect(id: number) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else if (next.size < MAX_COMPARE) {
        next.add(id);
      }
      return next;
    });
  }

  const compareList = players.filter((p) => selected.has(p.id));

  const Th = ({ label, k }: { label: string; k: SortKey }) => (
    <th
      onClick={() => toggleSort(k)}
      className="px-3 py-2 text-left text-xs font-semibold text-muted-foreground cursor-pointer select-none whitespace-nowrap hover:text-foreground"
    >
      {label}{sortKey === k ? (sortAsc ? " ▲" : " ▼") : ""}
    </th>
  );

  return (
    <div>
      <h2 className="text-lg font-semibold mb-3">Players</h2>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 items-center mb-4">
        <Input
          placeholder="Search name or team…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-8 text-sm w-48"
        />
        <Select value={posFilter} onValueChange={(v) => setPosFilter(v ?? "All")}>
          <SelectTrigger className="h-8 text-sm w-28">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {POSITIONS.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={teamFilter} onValueChange={(v) => setTeamFilter(v ?? "All")}>
          <SelectTrigger className="h-8 text-sm w-24">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {teams.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
          </SelectContent>
        </Select>
        <span className="text-xs text-muted-foreground ml-1">{filtered.length} players</span>
        {selected.size > 0 && (
          <Button size="sm" variant="outline" onClick={() => setSelected(new Set())} className="ml-auto">
            Clear comparison ({selected.size})
          </Button>
        )}
      </div>

      {loading && <p className="text-muted-foreground">Loading...</p>}
      {error && <p className="text-destructive">Error: {error}</p>}

      {/* Comparison panel */}
      {compareList.length > 0 && (
        <div className="mb-5 overflow-x-auto">
          <h3 className="text-sm font-semibold mb-2">
            Comparing {compareList.length} player{compareList.length > 1 ? "s" : ""}
            <span className="text-muted-foreground font-normal ml-2">(tick up to {MAX_COMPARE})</span>
          </h3>
          <table className="border-collapse text-sm w-auto">
            <thead>
              <tr className="bg-muted/50">
                <th className="px-3 py-2 text-left text-xs font-semibold text-muted-foreground">Name</th>
                <th className="px-3 py-2 text-left text-xs font-semibold text-muted-foreground">Team</th>
                <th className="px-3 py-2 text-left text-xs font-semibold text-muted-foreground">Pos</th>
                <th className="px-3 py-2 text-right text-xs font-semibold text-muted-foreground">Cost</th>
                <th className="px-3 py-2 text-right text-xs font-semibold text-muted-foreground">Pts</th>
                <th className="px-3 py-2 text-right text-xs font-semibold text-muted-foreground">Form</th>
                <th className="px-3 py-2 text-right text-xs font-semibold text-muted-foreground">Sel%</th>
                <th className="px-3 py-2 text-right text-xs font-semibold text-muted-foreground">Pts/G</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {compareList.map((p) => (
                <tr key={p.id} className="border-b border-border bg-primary/5">
                  <td className="px-3 py-1.5 font-semibold whitespace-nowrap">{p.name}</td>
                  <td className="px-3 py-1.5">{p.team_short}</td>
                  <td className="px-3 py-1.5">
                    <Badge variant="secondary">{p.position}</Badge>
                  </td>
                  <td className="px-3 py-1.5 text-right">{p.cost_display}</td>
                  <td className="px-3 py-1.5 text-right font-semibold">{p.total_points}</td>
                  <td className="px-3 py-1.5 text-right">{p.form}</td>
                  <td className="px-3 py-1.5 text-right">{p.selected_by_percent}%</td>
                  <td className="px-3 py-1.5 text-right">{p.points_per_game ?? "—"}</td>
                  <td className="px-3 py-1.5">
                    <button
                      onClick={() => toggleSelect(p.id)}
                      className="text-muted-foreground hover:text-foreground text-xs"
                    >
                      ✕
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Player table */}
      {!loading && (
        <div className="overflow-x-auto">
          <table className="border-collapse text-sm w-full">
            <thead>
              <tr className="border-b border-border">
                <th className="px-3 py-2 w-8" title={`Select up to ${MAX_COMPARE} to compare`}>
                  <span className="text-xs text-muted-foreground">Cmp</span>
                </th>
                <Th label="Name" k="name" />
                <Th label="Team" k="team_short" />
                <Th label="Pos" k="position" />
                <Th label="Cost" k="cost" />
                <Th label="Pts" k="total_points" />
                <Th label="Form" k="form" />
                <Th label="Sel%" k="selected_by_percent" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => {
                const isSelected = selected.has(p.id);
                const canSelect = isSelected || selected.size < MAX_COMPARE;
                return (
                  <tr
                    key={p.id}
                    className={`border-b border-border/50 hover:bg-muted/30 ${isSelected ? "bg-primary/5" : ""}`}
                  >
                    <td className="px-3 py-1.5 text-center">
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={() => toggleSelect(p.id)}
                        disabled={!canSelect}
                        aria-label={`Compare ${p.name}`}
                      />
                    </td>
                    <td className="px-3 py-1.5 font-medium whitespace-nowrap">{p.name}</td>
                    <td className="px-3 py-1.5 text-muted-foreground">{p.team_short}</td>
                    <td className="px-3 py-1.5">
                      <Badge variant="secondary" className="text-xs">{p.position}</Badge>
                    </td>
                    <td className="px-3 py-1.5">{p.cost_display}</td>
                    <td className="px-3 py-1.5 font-semibold">{p.total_points}</td>
                    <td className="px-3 py-1.5 text-muted-foreground">{p.form}</td>
                    <td className="px-3 py-1.5 text-muted-foreground">{p.selected_by_percent}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
