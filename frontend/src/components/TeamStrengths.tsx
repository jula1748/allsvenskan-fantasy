import { useState, useEffect } from "react";
import { api, type TeamListing } from "../api/client";
import { Button } from "@/components/ui/button";

const DIFFICULTY_COLORS: Record<number, { bg: string; text: string }> = {
  1: { bg: "#1a7f4b", text: "#fff" },
  2: { bg: "#5a9e2f", text: "#fff" },
  3: { bg: "#e0a800", text: "#000" },
  4: { bg: "#d96b00", text: "#fff" },
  5: { bg: "#c0392b", text: "#fff" },
};

export function TeamStrengths() {
  const [teams, setTeams] = useState<TeamListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getTeams()
      .then(setTeams)
      .catch((e) => setError(String(e)))
      .finally(() => setLoading(false));
  }, []);

  async function setStrength(teamId: number, strength: number) {
    // Optimistic update
    setTeams((prev) =>
      prev.map((t) => (t.id === teamId ? { ...t, user_strength: strength } : t))
    );
    try {
      await api.setTeamStrength(teamId, strength);
    } catch (e) {
      setError(String(e));
      // Reload on error
      api.getTeams().then(setTeams).catch(console.error);
    }
  }

  return (
    <div>
      <h2 className="text-lg font-semibold mb-1">Team Strengths</h2>
      <p className="text-sm text-muted-foreground mb-4">
        Rate each team 1–5. Strength 1 = weakest (easy fixture), 5 = strongest (hard fixture).
        This drives fixture difficulty in the grid and planner.
      </p>

      {loading && <p className="text-muted-foreground">Loading...</p>}
      {error && <p className="text-destructive">Error: {error}</p>}

      {teams.length > 0 && (
        <div className="flex flex-col gap-1.5">
          {teams.map((team) => (
            <div key={team.id} className="flex items-center gap-3">
              <span className="text-muted-foreground text-sm w-6 text-right">
                {team.league_position ?? "—"}
              </span>
              <span className="w-44 font-medium text-sm truncate">{team.name}</span>
              <div className="flex gap-1">
                {([1, 2, 3, 4, 5] as const).map((n) => {
                  const active = team.user_strength === n;
                  const colors = DIFFICULTY_COLORS[n];
                  return (
                    <Button
                      key={n}
                      size="sm"
                      onClick={() => setStrength(team.id, n)}
                      style={
                        active
                          ? { background: colors.bg, color: colors.text, borderColor: colors.bg }
                          : undefined
                      }
                      variant={active ? "default" : "outline"}
                      className="w-8 h-8 p-0 text-xs font-semibold"
                    >
                      {n}
                    </Button>
                  );
                })}
              </div>
              {team.user_strength == null && (
                <span className="text-xs text-muted-foreground italic">unrated</span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
