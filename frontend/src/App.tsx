import { useState } from "react";
import { FixtureGrid } from "./components/FixtureGrid";
import { TransferPlanner } from "./components/TransferPlanner";
import { TeamStrengths } from "./components/TeamStrengths";
import { FixtureRatings } from "./components/FixtureRatings";
import { Players } from "./components/Players";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Menubar, MenubarMenu, MenubarTrigger } from "@/components/ui/menubar";
import { useTheme } from "@/hooks/useTheme";

type View = "fixtures" | "planner" | "players" | "team-strength" | "fixture-ratings";

const NAV: { id: View; label: string }[] = [
  { id: "fixtures", label: "Fixture Grid" },
  { id: "planner", label: "Transfer Planner" },
  { id: "players", label: "Players" },
  { id: "team-strength", label: "Team Strength" },
  { id: "fixture-ratings", label: "Fixture Ratings" },
];

export default function App() {
  const { theme, toggle } = useTheme();
  const [view, setView] = useState<View>("fixtures");

  return (
    <div className="bg-background text-foreground min-h-screen pb-12">
      <header className="bg-card border-b border-border px-6 py-2 flex items-center gap-6 mb-6">
        <h1 className="text-primary font-semibold tracking-wide text-base m-0 shrink-0">
          Allsvenskan Fantasy
        </h1>

        <Menubar className="border-none shadow-none bg-transparent p-0 h-auto gap-1">
          {NAV.map(({ id, label }) => (
            <MenubarMenu key={id}>
              <MenubarTrigger
                onClick={() => setView(id)}
                data-active={view === id}
                className="cursor-pointer data-[active=true]:bg-accent data-[active=true]:text-accent-foreground"
              >
                {label}
              </MenubarTrigger>
            </MenubarMenu>
          ))}
        </Menubar>

        <div className="flex-1" />
        <div className="flex items-center gap-2">
          <Switch
            id="theme-toggle"
            checked={theme === "light"}
            onCheckedChange={toggle}
          />
          <Label htmlFor="theme-toggle" className="text-sm text-muted-foreground cursor-pointer">
            {theme === "dark" ? "Dark" : "Light"}
          </Label>
        </div>
      </header>

      <main className="px-6 max-w-[1600px] mx-auto">
        {view === "fixtures" && <FixtureGrid />}
        {view === "planner" && <TransferPlanner />}
        {view === "players" && <Players />}
        {view === "team-strength" && <TeamStrengths />}
        {view === "fixture-ratings" && <FixtureRatings />}
      </main>
    </div>
  );
}
