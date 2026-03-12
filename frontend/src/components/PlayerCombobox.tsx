import { useState } from "react";
import { type Player } from "../api/client";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";

interface Props {
  players: Player[];
  value: number | null;
  onChange: (id: number | null) => void;
  placeholder?: string;
}

export function PlayerCombobox({ players, value, onChange, placeholder = "— select player —" }: Props) {
  const [open, setOpen] = useState(false);

  const selected = value != null ? players.find((p) => p.id === value) : null;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        className={cn(
          "flex flex-1 h-8 min-w-0 items-center justify-between gap-1 rounded-md border border-input bg-background px-3 text-sm font-normal shadow-xs hover:bg-accent hover:text-accent-foreground",
          !selected && "text-muted-foreground"
        )}
      >
        <span className="truncate">
          {selected
            ? `${selected.name} (${selected.team_short}, ${selected.position}, ${selected.cost_display})`
            : placeholder}
        </span>
        <span className="shrink-0 opacity-50">▾</span>
      </PopoverTrigger>
      <PopoverContent className="w-[360px] p-0" align="start">
        <Command>
          <CommandInput placeholder="Search by name or team..." className="h-9" />
          <CommandList>
            <CommandEmpty>No players found.</CommandEmpty>
            <CommandGroup>
              {value != null && (
                <CommandItem
                  value="__clear__"
                  onSelect={() => { onChange(null); setOpen(false); }}
                  className="text-muted-foreground italic"
                >
                  — clear selection —
                </CommandItem>
              )}
              {players.map((p) => (
                <CommandItem
                  key={p.id}
                  value={`${p.name} ${p.team_short} ${p.position}`}
                  onSelect={() => { onChange(p.id); setOpen(false); }}
                  className={cn(p.id === value && "bg-accent")}
                >
                  <span className="flex-1">{p.name}</span>
                  <span className="text-xs text-muted-foreground ml-2 shrink-0">
                    {p.team_short} · {p.position} · {p.cost_display}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
