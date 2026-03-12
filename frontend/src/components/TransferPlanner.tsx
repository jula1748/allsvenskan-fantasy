import { useState, useEffect } from "react";
import { api, type Player, type Plan, type PlanDetail, type Transfer, type SimulatedGW } from "../api/client";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { PlayerCombobox } from "./PlayerCombobox";

const DIFFICULTY_COLORS: Record<number, { bg: string; text: string }> = {
  1: { bg: "#1a7f4b", text: "#fff" },
  2: { bg: "#5a9e2f", text: "#fff" },
  3: { bg: "#e0a800", text: "#000" },
  4: { bg: "#d96b00", text: "#fff" },
  5: { bg: "#c0392b", text: "#fff" },
};

function FixturePill({ fix }: { fix: SimulatedGW["squad"][0]["fixture"] | null }) {
  if (!fix) return <span className="text-muted-foreground">—</span>;
  const c = DIFFICULTY_COLORS[fix.difficulty] ?? { bg: "#333", text: "#aaa" };
  return (
    <span
      style={{
        background: c.bg,
        color: c.text,
        padding: "1px 5px",
        borderRadius: 3,
        fontSize: "0.75rem",
        fontWeight: 600,
      }}
    >
      {fix.is_home ? "vs" : "@"} {fix.opponent}
      {fix.high_scoring && <span style={{ marginLeft: 3 }}>⚽</span>}
      {fix.clean_sheet_likely && <span style={{ marginLeft: 3 }}>🛡</span>}
    </span>
  );
}

// ── Squad State View ───────────────────────────────────────────────────────────

function GWSquadState({ state }: { state: SimulatedGW }) {
  const byPos: Record<string, typeof state.squad> = {};
  for (const p of state.squad) {
    (byPos[p.position] = byPos[p.position] || []).push(p);
  }
  const order = ["GK", "DEF", "MID", "FWD"];

  return (
    <div className="mb-3">
      <h4 className="text-primary font-semibold mt-2 mb-1">GW {state.gw}</h4>
      {order.map((pos) =>
        byPos[pos] ? (
          <div key={pos} className="flex flex-wrap gap-1.5 mb-1">
            {byPos[pos].map((p) => (
              <div
                key={p.id}
                className="bg-card border border-border rounded p-2 text-sm min-w-[100px]"
              >
                <div className="font-semibold">{p.name}</div>
                <div className="text-muted-foreground text-xs">
                  {pos} · {p.team_short} · {p.cost ? `${(p.cost / 10).toFixed(1)}M` : "?"}
                </div>
                <div className="mt-0.5">
                  <FixturePill fix={p.fixture} />
                </div>
              </div>
            ))}
          </div>
        ) : null
      )}
    </div>
  );
}

// ── Transfer Row ───────────────────────────────────────────────────────────────

function TransferRow({
  transfer,
  players,
  onChange,
  onDelete,
}: {
  transfer: Transfer;
  players: Player[];
  onChange: (t: Transfer) => void;
  onDelete: () => void;
}) {
  return (
    <div className="flex gap-2 items-center mb-1.5">
      <span className="text-muted-foreground text-sm w-8">GW</span>
      <Input
        type="number"
        value={transfer.gw || ""}
        onChange={(e) => onChange({ ...transfer, gw: Number(e.target.value) })}
        className="w-14 h-8 text-sm"
        placeholder="GW"
      />
      <span className="text-muted-foreground text-sm">sell</span>
      <PlayerCombobox
        players={players}
        value={transfer.sell_id}
        onChange={(id) => onChange({ ...transfer, sell_id: id })}
      />
      <span className="text-muted-foreground text-sm">buy</span>
      <PlayerCombobox
        players={players}
        value={transfer.buy_id}
        onChange={(id) => onChange({ ...transfer, buy_id: id })}
      />
      <Button
        variant="ghost"
        size="icon"
        onClick={onDelete}
        className="text-destructive hover:text-destructive h-8 w-8"
      >
        ✕
      </Button>
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────

export function TransferPlanner() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<PlanDetail | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [simulation, setSimulation] = useState<SimulatedGW[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newPlanName, setNewPlanName] = useState("");
  const [entryId, setEntryId] = useState<string>("");
  const [squadLoading, setSquadLoading] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    api.listPlans().then(setPlans).catch(console.error);
    api.getPlayers().then(setPlayers).catch(console.error);
  }, []);

  function loadPlan(id: number) {
    setLoading(true);
    setError(null);
    setSimulation(null);
    api
      .getPlan(id)
      .then((p) => { setSelectedPlan(p); setDirty(false); })
      .catch((e) => setError(String(e)))
      .finally(() => setLoading(false));
  }

  async function createPlan() {
    if (!newPlanName.trim()) return;
    try {
      const created = await api.createPlan({ name: newPlanName, starting_squad: [], transfers: [] });
      const plans2 = await api.listPlans();
      setPlans(plans2);
      setNewPlanName("");
      loadPlan(created.id);
    } catch (e) {
      setError(String(e));
    }
  }

  async function savePlan() {
    if (!selectedPlan) return;
    try {
      await api.updatePlan(selectedPlan.id, {
        name: selectedPlan.name,
        starting_squad: selectedPlan.starting_squad,
        transfers: selectedPlan.transfers,
      });
      setDirty(false);
    } catch (e) {
      setError(String(e));
    }
  }

  async function deletePlan(id: number) {
    if (!confirm("Delete this plan?")) return;
    await api.deletePlan(id);
    const plans2 = await api.listPlans();
    setPlans(plans2);
    if (selectedPlan?.id === id) { setSelectedPlan(null); setSimulation(null); }
  }

  async function simulate() {
    if (!selectedPlan) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.simulatePlan(selectedPlan.id);
      setSimulation(res.states);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }

  async function loadSquadFromApi() {
    if (!entryId || !selectedPlan) return;
    setSquadLoading(true);
    try {
      const squad = await api.getSquad(Number(entryId));
      const ids = squad.players.map((p) => p.id);
      setSelectedPlan({ ...selectedPlan, starting_squad: ids });
      setDirty(true);
    } catch (e) {
      setError(String(e));
    } finally {
      setSquadLoading(false);
    }
  }

  function updateTransfer(index: number, t: Transfer) {
    if (!selectedPlan) return;
    const transfers = [...selectedPlan.transfers];
    transfers[index] = t;
    setSelectedPlan({ ...selectedPlan, transfers });
    setDirty(true);
  }

  function addTransfer() {
    if (!selectedPlan) return;
    setSelectedPlan({
      ...selectedPlan,
      transfers: [...selectedPlan.transfers, { gw: 0, sell_id: null, buy_id: null }],
    });
    setDirty(true);
  }

  function removeTransfer(index: number) {
    if (!selectedPlan) return;
    const transfers = selectedPlan.transfers.filter((_, i) => i !== index);
    setSelectedPlan({ ...selectedPlan, transfers });
    setDirty(true);
  }

  const squadPlayerIds = new Set(selectedPlan?.starting_squad ?? []);
  const squadPlayers = players.filter((p) => squadPlayerIds.has(p.id));

  return (
    <div className="flex gap-6 flex-wrap">
      {/* Left panel: plan list */}
      <div className="min-w-[200px] max-w-[260px]">
        <h2 className="text-lg font-semibold mb-3">Plans</h2>

        <div className="mb-4">
          <Input
            value={newPlanName}
            onChange={(e) => setNewPlanName(e.target.value)}
            placeholder="New plan name"
            className="mb-1.5 h-8 text-sm"
            onKeyDown={(e) => e.key === "Enter" && createPlan()}
          />
          <Button size="sm" onClick={createPlan} className="w-full">+ Create plan</Button>
        </div>

        {plans.map((p) => (
          <Card
            key={p.id}
            onClick={() => loadPlan(p.id)}
            className={cn(
              "mb-1 cursor-pointer",
              selectedPlan?.id === p.id && "border-primary bg-primary/10"
            )}
          >
            <CardContent className="p-2 flex justify-between items-center">
              <span className="text-sm">{p.name}</span>
              <Button
                variant="ghost"
                size="icon"
                onClick={(e) => { e.stopPropagation(); deletePlan(p.id); }}
                className="text-destructive hover:text-destructive h-6 w-6"
              >
                ✕
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Right panel: plan editor */}
      <div className="flex-1 min-w-[400px]">
        {!selectedPlan && <p className="text-muted-foreground">Select or create a plan to get started.</p>}

        {selectedPlan && (
          <>
            <div className="flex items-center gap-3 mb-4">
              <h2 className="text-lg font-semibold m-0">{selectedPlan.name}</h2>
              <Button size="sm" onClick={savePlan} disabled={!dirty}>Save</Button>
              <Button size="sm" variant="outline" onClick={simulate} disabled={loading}>
                {loading ? "Running..." : "Simulate"}
              </Button>
              {dirty && <span className="text-yellow-500 text-xs">Unsaved changes</span>}
            </div>

            {error && <p className="text-destructive text-sm mb-3">Error: {error}</p>}

            {/* Starting squad */}
            <section className="mb-5">
              <h3 className="font-semibold mb-2">Starting Squad ({selectedPlan.starting_squad.length} players)</h3>
              <div className="flex gap-2 items-center mb-2">
                <Input
                  value={entryId}
                  onChange={(e) => setEntryId(e.target.value)}
                  placeholder="Entry ID (from fantasy URL)"
                  className="flex-1 h-8 text-sm"
                />
                <Button size="sm" onClick={loadSquadFromApi} disabled={!entryId || squadLoading}>
                  {squadLoading ? "Loading..." : "Load from API"}
                </Button>
              </div>
              <p className="text-muted-foreground text-xs mb-1.5">Player IDs (edit directly):</p>
              <Textarea
                value={selectedPlan.starting_squad.join(", ")}
                onChange={(e) => {
                  const ids = e.target.value
                    .split(",")
                    .map((s) => Number(s.trim()))
                    .filter((n) => !isNaN(n) && n > 0);
                  setSelectedPlan({ ...selectedPlan, starting_squad: ids });
                  setDirty(true);
                }}
                className="font-mono text-xs min-h-[60px]"
                placeholder="Comma-separated player IDs"
              />
              {squadPlayers.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {squadPlayers.map((p) => (
                    <Badge key={p.id} variant="secondary">
                      {p.name} <span className="opacity-60 ml-1">({p.team_short}/{p.position})</span>
                    </Badge>
                  ))}
                </div>
              )}
            </section>

            {/* Transfers */}
            <section className="mb-5">
              <h3 className="font-semibold mb-2">Transfers</h3>
              {selectedPlan.transfers.map((t, i) => (
                <TransferRow
                  key={i}
                  transfer={t}
                  players={players}
                  onChange={(updated) => updateTransfer(i, updated)}
                  onDelete={() => removeTransfer(i)}
                />
              ))}
              <Button size="sm" variant="outline" onClick={addTransfer} className="mt-1">+ Add transfer</Button>
            </section>

            {/* Simulation results */}
            {simulation && (
              <section>
                <h3 className="font-semibold mb-2">Simulated Squad States</h3>
                {simulation.map((state) => (
                  <GWSquadState key={state.gw} state={state} />
                ))}
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}
