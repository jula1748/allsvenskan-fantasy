import { useState } from "react";
import { FixtureGrid } from "./components/FixtureGrid";
import { TransferPlanner } from "./components/TransferPlanner";

type Tab = "fixtures" | "planner";

export default function App() {
  const [tab, setTab] = useState<Tab>("fixtures");

  return (
    <div style={{ fontFamily: "system-ui, sans-serif", background: "#121212", color: "#e0e0e0", minHeight: "100vh", padding: "0 0 48px" }}>
      <header style={{ background: "#1a1a2e", padding: "12px 24px", display: "flex", alignItems: "center", gap: 24, marginBottom: 24 }}>
        <h1 style={{ margin: 0, fontSize: "1.1rem", color: "#7ec8e3", letterSpacing: 1 }}>
          Allsvenskan Fantasy
        </h1>
        <nav style={{ display: "flex", gap: 4 }}>
          {(["fixtures", "planner"] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              style={{
                padding: "6px 16px",
                background: tab === t ? "#2a4a6a" : "transparent",
                border: tab === t ? "1px solid #7ec8e3" : "1px solid #444",
                color: tab === t ? "#7ec8e3" : "#aaa",
                borderRadius: 4,
                cursor: "pointer",
                fontSize: "0.9rem",
              }}
            >
              {t === "fixtures" ? "Fixture Grid" : "Transfer Planner"}
            </button>
          ))}
        </nav>
      </header>

      <main style={{ padding: "0 24px" }}>
        {tab === "fixtures" && <FixtureGrid />}
        {tab === "planner" && <TransferPlanner />}
      </main>
    </div>
  );
}
