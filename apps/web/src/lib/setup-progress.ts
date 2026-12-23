import type { DeskCatalog } from "./room-desk";
export function setupProgress(d: DeskCatalog) {
  const active = d.rooms.filter(
    (r) => !r.paused && r.state !== "outOfService" && r.state !== "outOfOrder",
  );
  const usable = new Set(active.map((r) => r.typeId));
  const plans = d.plans.filter((p) => usable.has(p.typeId) && p.end >= d.today);
  const pending = d.rates.filter((r) => !r.approved && r.end >= d.today && usable.has(r.typeId));
  const ready = active.filter(
    (r) => r.state === "ready" && plans.some((p) => p.typeId === r.typeId),
  );
  const counts = [
    d.buildings.filter((b) => b.floors.length).length,
    d.types.length,
    active.length,
    plans.length,
    ready.length,
  ];
  const next = counts.findIndex((n) => !n);
  return { counts, next, completed: counts.filter((n) => n > 0).length, pending };
}
