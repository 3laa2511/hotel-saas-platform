import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BedDouble,
  CalendarDays,
  Globe2,
  Search,
  Sparkles,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Command,
  CommandInput,
  CommandItem,
  CommandList,
  CommandGroup,
} from "@/components/ui/command";
import { deskPages } from "@/config/hotel-desk-pages";
import { smartDeskCopy } from "@/i18n/smart-desk";
import { searchKey } from "@/lib/daily-work";
import {
  smartDeskAllowed,
  smartDeskRecords,
  smartDeskSuggestions,
  type DeskDestination,
} from "@/lib/smart-desk";
import type { DeskCatalog } from "@/lib/room-desk";

export function SmartDeskSearch({
  data,
  ar,
  busy,
  onNavigate,
}: {
  data: DeskCatalog;
  ar: boolean;
  busy: boolean;
  onNavigate: (target: DeskDestination) => void;
}) {
  const m = smartDeskCopy[ar ? "ar" : "en"];
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const normalized = searchKey(query);
  const suggestions = smartDeskSuggestions(data, ar);
  const sections = deskPages.filter(
    (p) =>
      smartDeskAllowed(data, p.id) &&
      (!normalized ||
        normalized
          .split(" ")
          .every((word) => searchKey([...p.label, ...p.hint, p.id].join(" ")).includes(word))),
  );
  const records = smartDeskRecords(data, query, ar);
  const Arrow = ar ? ArrowLeft : ArrowRight;
  function choose(target: DeskDestination) {
    if (busy) return;
    setOpen(false);
    setQuery("");
    onNavigate(target);
  }
  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        setOpen(value);
        if (!value) setQuery("");
      }}
    >
      <DialogTrigger asChild>
        <button type="button" disabled={busy} className="smart-desk-trigger" aria-label={m.title}>
          <Search size={18} aria-hidden="true" />
          <span>{m.trigger}</span>
          {suggestions.length > 0 && (
            <span className="smart-desk-trigger-count" title={m.suggestions}>
              <Sparkles size={15} aria-hidden="true" />
              {suggestions.length}
            </span>
          )}
        </button>
      </DialogTrigger>
      <DialogContent
        dir={ar ? "rtl" : "ltr"}
        className="w-[calc(100%-1.5rem)] max-w-xl rounded-2xl p-0 gap-0 overflow-hidden"
      >
        <div className="p-4 pe-12">
          <DialogTitle className="text-lg">{m.title}</DialogTitle>
          <DialogDescription className="mt-2 text-xs">{m.hint}</DialogDescription>
        </div>
        <Command shouldFilter={false} loop>
          <CommandInput
            value={query}
            onValueChange={setQuery}
            placeholder={m.placeholder}
            aria-label={m.title}
          />
          <CommandList className="max-h-[min(55dvh,420px)]">
            {!normalized && suggestions.length > 0 && (
              <CommandGroup heading={m.suggestions}>
                {suggestions.map((r) => (
                  <CommandItem
                    key={r.key}
                    value={"suggestion:" + r.key}
                    onSelect={() => choose(r.destination)}
                    className="min-h-12"
                  >
                    <Sparkles className="text-primary" aria-hidden="true" />
                    <span className="flex-1 min-w-0">{r.title}</span>
                    <span className="rounded-full bg-muted px-2 py-1 tabular-nums text-xs">
                      {r.count}
                    </span>
                    <Arrow aria-hidden="true" />
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
            {records.length > 0 && (
              <CommandGroup heading={m.records}>
                {records.map((r) => {
                  const Icon =
                    r.destination.kind === "room"
                      ? BedDouble
                      : r.destination.kind === "request"
                        ? Globe2
                        : CalendarDays;
                  return (
                    <CommandItem
                      key={r.key}
                      value={r.key}
                      onSelect={() => choose(r.destination)}
                      className="min-h-12"
                    >
                      <Icon aria-hidden="true" className="text-primary" />
                      <span className="flex-1 min-w-0">
                        <strong className="block break-words">{r.title}</strong>
                        <span className="text-xs text-muted-foreground break-words">
                          {r.detail}
                        </span>
                      </span>
                      <Arrow aria-hidden="true" />
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            )}
            {sections.length > 0 && (
              <CommandGroup heading={m.sections}>
                {sections.map((p) => (
                  <CommandItem
                    key={p.id}
                    value={"section:" + p.id}
                    onSelect={() => choose({ kind: "section", section: p.id })}
                    className="min-h-11"
                  >
                    <p.icon aria-hidden="true" className="text-primary" />
                    <span className="flex-1">{p.label[ar ? 0 : 1]}</span>
                    <Arrow aria-hidden="true" />
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
            {normalized && !sections.length && !records.length && (
              <p role="status" className="p-5 text-center text-sm text-muted-foreground">
                {m.noResults}
              </p>
            )}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
