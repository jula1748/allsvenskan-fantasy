import { useState, useEffect } from "react";
import { api, type Player, type Plan, type PlanDetail, type Transfer, type SimulatedGW } from "../api/client";

const DIFFICULTY_COLORS = {
  easy: { bg: "#1a7f4b", text: "#fff" },
  medium: { bg: "#e0a800", text: "#000" },
  hard: { bg: "#c0392b", text: "#fff" },
};

function FixturePill({ fix }: { fix: SimulatedGW["squad"][0]["fixture"] | null }) {
  if (!fix) return <span style={{ color: "#555" }}>—</span>;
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
    <div style={{ marginBottom: 12 }}>
      <h4 style={{ margin: "8px 0 4px", color: "#7ec8e3" }}>GW {state.gw}</h4>
      {order.map((pos) =>
        byPos[pos] ? (
          <div key={pos} style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 4 }}>
            {byPos[pos].map((p) => (
              <div
                key={p.id}
                style={{
                  background: "#2a2a2a",
                  border: "1px solid #444",
                  borderRadius: 4,
                  padding: "4px 8px",
                  fontSize: "0.8rem",
                  minWidth: 100,
                }}
              >
                <div style={{ fontWeight: 600 }}>{p.name}</div>
                <div style={{ color: "#888", fontSize: "0.7rem" }}>
                  {pos} · {p.team_short} · {p.cost ? `${(p.cost / 10).toFixed(1)}M` : "?"}
                </div>
                <div style={{ marginTop: 2 }}>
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
    <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 6 }}>
      <span style={{ minWidth: 40, color: "#aaa", fontSize: "0.85rem" }}>GW</span>
      <input
        type="number"
        value={transfer.gw || ""}
        onChange={(e) => onChange({ ...transfer, gw: Number(e.target.value) })}
        style={{ width: 56, padding: "2px 4px" }}
        placeholder="GW"
      />
      <span style={{ color: "#888" }}>sell</span>
      <select
        value={transfer.sell_id ?? ""}
        onChange={(e) => onChange({ ...transfer, sell_id: e.target.value ? Number(e.target.value) : null })}
        style={{ flex: 1, padding: "2px 4px" }}
      >
        <option value="">— select player —</option>
        {players.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name} ({p.team_short}, {p.position}, {p.cost_display})
          </option>
        ))}
      </select>
      <span style={{ color: "#888" }}>buy</span>
      <select
        value={transfer.buy_id ?? ""}
        onChange={(e) => onChange({ ...transfer, buy_id: e.target.value ? Number(e.target.value) : null })}
        style={{ flex: 1, padding: "2px 4px" }}
      >
        <option value="">— select player —</option>
        {players.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name} ({p.team_short}, {p.position}, {p.cost_display})
          </option>
        ))}
      </select>
      <button onClick={onDelete} style={{ color: "#e74c3c", background: "none", border: "1px solid #e74c3c", borderRadius: 3, cursor: "pointer", padding: "2px 6px" }}>
        ✕
      </button>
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
    <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
      {/* Left panel: plan list */}
      <div style={{ minWidth: 200, maxWidth: 260 }}>
        <h2 style={{ marginBottom: 12 }}>Plans</h2>

        <div style={{ marginBottom: 16 }}>
          <input
            value={newPlanName}
            onChange={(e) => setNewPlanName(e.target.value)}
            placeholder="New plan name"
            style={{ padding: "4px 8px", width: "100%", marginBottom: 6 }}
            onKeyDown={(e) => e.key === "Enter" && createPlan()}
          />
          <button onClick={createPlan} style={{ width: "100%" }}>+ Create plan</button>
        </div>

        {plans.map((p) => (
          <div
            key={p.id}
            style={{
              padding: "6px 10px",
              marginBottom: 4,
              background: selectedPlan?.id === p.id ? "#2a4a6a" : "#2a2a2a",
              borderRadius: 4,
              cursor: "pointer",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
            onClick={() => loadPlan(p.id)}
          >
            <span>{p.name}</span>
            <button
              onClick={(e) => { e.stopPropagation(); deletePlan(p.id); }}
              style={{ background: "none", border: "none", color: "#e74c3c", cursor: "pointer" }}
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      {/* Right panel: plan editor */}
      <div style={{ flex: 1, minWidth: 400 }}>
        {!selectedPlan && <p style={{ color: "#888" }}>Select or create a plan to get started.</p>}

        {selectedPlan && (
          <>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
              <h2 style={{ margin: 0 }}>{selectedPlan.name}</h2>
              <button onClick={savePlan} disabled={!dirty} style={{ opacity: dirty ? 1 : 0.4 }}>
                Save
              </button>
              <button onClick={simulate} disabled={loading}>
                {loading ? "Running..." : "Simulate"}
              </button>
              {dirty && <span style={{ color: "#e0a800", fontSize: "0.8rem" }}>Unsaved changes</span>}
            </div>

            {error && <p style={{ color: "#e74c3c" }}>Error: {error}</p>}

            {/* Starting squad */}
            <section style={{ marginBottom: 20 }}>
              <h3>Starting Squad ({selectedPlan.starting_squad.length} players)</h3>
              <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }}>
                <input
                  value={entryId}
                  onChange={(e) => setEntryId(e.target.value)}
                  placeholder="Entry ID (from fantasy URL)"
                  style={{ flex: 1, padding: "4px 8px" }}
                />
                <button onClick={loadSquadFromApi} disabled={!entryId || squadLoading}>
                  {squadLoading ? "Loading..." : "Load from API"}
                </button>
              </div>
              <div style={{ color: "#888", fontSize: "0.8rem", marginBottom: 8 }}>
                Player IDs (edit directly):{" "}
              </div>
              <textarea
                value={selectedPlan.starting_squad.join(", ")}
                onChange={(e) => {
                  const ids = e.target.value
                    .split(",")
                    .map((s) => Number(s.trim()))
                    .filter((n) => !isNaN(n) && n > 0);
                  setSelectedPlan({ ...selectedPlan, starting_squad: ids });
                  setDirty(true);
                }}
                style={{ width: "100%", minHeight: 60, padding: "6px 8px", fontFamily: "monospace", fontSize: "0.8rem" }}
                placeholder="Comma-separated player IDs"
              />
              {squadPlayers.length > 0 && (
                <div style={{ marginTop: 8, display: "flex", flexWrap: "wrap", gap: 4 }}>
                  {squadPlayers.map((p) => (
                    <span
                      key={p.id}
                      style={{ background: "#2a2a2a", border: "1px solid #444", borderRadius: 3, padding: "2px 6px", fontSize: "0.75rem" }}
                    >
                      {p.name} <span style={{ color: "#888" }}>({p.team_short}/{p.position})</span>
                    </span>
                  ))}
                </div>
              )}
            </section>

            {/* Transfers */}
            <section style={{ marginBottom: 20 }}>
              <h3>Transfers</h3>
              {selectedPlan.transfers.map((t, i) => (
                <TransferRow
                  key={i}
                  transfer={t}
                  players={players}
                  onChange={(updated) => updateTransfer(i, updated)}
                  onDelete={() => removeTransfer(i)}
                />
              ))}
              <button onClick={addTransfer} style={{ marginTop: 4 }}>+ Add transfer</button>
            </section>

            {/* Simulation results */}
            {simulation && (
              <section>
                <h3>Simulated Squad States</h3>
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
