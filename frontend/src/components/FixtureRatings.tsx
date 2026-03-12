import { useState, useEffect } from "react";
import { api, type FixtureListing } from "../api/client";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type LocalState = {
  home_difficulty_override: number | null;
  away_difficulty_override: number | null;
  high_scoring: boolean;
  clean_sheet_likely: boolean;
};

export function FixtureRatings() {
  const [fixtures, setFixtures] = useState<FixtureListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [local, setLocal] = useState<Map<number, LocalState>>(new Map());

  useEffect(() => {
    api
      .getFixtures()
      .then((data) => {
        setFixtures(data);
        const m = new Map<number, LocalState>();
        for (const f of data) {
          m.set(f.id, {
            home_difficulty_override: f.home_difficulty_override,
            away_difficulty_override: f.away_difficulty_override,
            high_scoring: f.high_scoring,
            clean_sheet_likely: f.clean_sheet_likely,
          });
        }
        setLocal(m);
      })
      .catch((e) => setError(String(e)))
      .finally(() => setLoading(false));
  }, []);

  function getState(id: number): LocalState {
    return (
      local.get(id) ?? {
        home_difficulty_override: null,
        away_difficulty_override: null,
        high_scoring: false,
        clean_sheet_likely: false,
      }
    );
  }

  async function updateFixture(id: number, patch: Partial<LocalState>) {
    // Optimistic update
    setLocal((prev) => {
      const next = new Map(prev);
      next.set(id, { ...getState(id), ...patch });
      return next;
    });

    // Build API payload from patch
    const payload: Parameters<typeof api.setFixtureRating>[1] = {};
    if ("home_difficulty_override" in patch) payload.home_rating = patch.home_difficulty_override;
    if ("away_difficulty_override" in patch) payload.away_rating = patch.away_difficulty_override;
    if ("high_scoring" in patch) payload.high_scoring = patch.high_scoring;
    if ("clean_sheet_likely" in patch) payload.clean_sheet_likely = patch.clean_sheet_likely;

    try {
      await api.setFixtureRating(id, payload);
    } catch (e) {
      setError(String(e));
    }
  }

  // Group fixtures by GW
  const byGw = new Map<number, FixtureListing[]>();
  for (const f of fixtures) {
    if (!byGw.has(f.gw)) byGw.set(f.gw, []);
    byGw.get(f.gw)!.push(f);
  }
  const gws = [...byGw.keys()].sort((a, b) => a - b);

  const ratingOptions = [
    { value: "", label: "Auto" },
    { value: "1", label: "1" },
    { value: "2", label: "2" },
    { value: "3", label: "3" },
    { value: "4", label: "4" },
    { value: "5", label: "5" },
  ];

  return (
    <div>
      <h2 className="text-lg font-semibold mb-1">Fixture Ratings</h2>
      <p className="text-sm text-muted-foreground mb-4">
        Override difficulty per fixture per perspective. "Auto" uses team strength or league position.
      </p>

      {loading && <p className="text-muted-foreground">Loading...</p>}
      {error && <p className="text-destructive">Error: {error}</p>}

      {gws.map((gw) => (
        <div key={gw} className="mb-6">
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-2">
            GW {gw}
          </h3>
          <div className="flex flex-col gap-1.5">
            {/* Header row */}
            <div className="flex items-center gap-3 text-xs text-muted-foreground px-1">
              <span className="w-52">Match</span>
              <span className="w-20 text-center">Home diff</span>
              <span className="w-20 text-center">Away diff</span>
              <span className="w-8 text-center">⚽</span>
              <span className="w-8 text-center">🛡</span>
            </div>
            {byGw.get(gw)!.map((f) => {
              const s = getState(f.id);
              return (
                <div key={f.id} className="flex items-center gap-3">
                  <span className="w-52 text-sm font-medium truncate">
                    {f.home_team.name} vs {f.away_team.name}
                  </span>

                  {/* Home perspective override */}
                  <div className="w-20">
                    <Select
                      value={s.home_difficulty_override != null ? String(s.home_difficulty_override) : ""}
                      onValueChange={(v) =>
                        updateFixture(f.id, {
                          home_difficulty_override: v === "" ? null : Number(v) as 1|2|3|4|5,
                        })
                      }
                    >
                      <SelectTrigger className="h-7 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ratingOptions.map((o) => (
                          <SelectItem key={o.value} value={o.value}>
                            {o.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Away perspective override */}
                  <div className="w-20">
                    <Select
                      value={s.away_difficulty_override != null ? String(s.away_difficulty_override) : ""}
                      onValueChange={(v) =>
                        updateFixture(f.id, {
                          away_difficulty_override: v === "" ? null : Number(v) as 1|2|3|4|5,
                        })
                      }
                    >
                      <SelectTrigger className="h-7 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ratingOptions.map((o) => (
                          <SelectItem key={o.value} value={o.value}>
                            {o.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* High scoring toggle */}
                  <div className="w-8 flex justify-center">
                    <Switch
                      checked={s.high_scoring}
                      onCheckedChange={(v) => updateFixture(f.id, { high_scoring: v })}
                    />
                  </div>

                  {/* Clean sheet toggle */}
                  <div className="w-8 flex justify-center">
                    <Switch
                      checked={s.clean_sheet_likely}
                      onCheckedChange={(v) => updateFixture(f.id, { clean_sheet_likely: v })}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
