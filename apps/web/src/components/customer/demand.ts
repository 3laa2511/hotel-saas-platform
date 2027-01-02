import { useEffect } from "react";
import { searchKey } from "@/lib/daily-work";

type Match = {
  name: string;
  propertyId: string;
  facilities?: string | null | undefined;
  deals: { title: string; room: string }[];
};
export function intent(term: string, list: Match[] | undefined) {
  const q = searchKey(term);
  if (!q || !list) return "browse";
  if (!list.length) return "empty";
  const matches = (s: string) => searchKey(s).includes(q);
  if (/^(مسبح|حمام سباحة|pool|swimming pool)$/.test(q)) return "pool";
  if (/^(مواقف|موقف|parking)$/.test(q)) return "parking";
  if (/^(افطار|فطور|breakfast)$/.test(q)) return "breakfast";
  if (/^(غرفة وصالة|غرفه وصاله|one bedroom)$/.test(q)) return "suite";
  if (/^(عائلي|عائلية|family)$/.test(q)) return "family";
  if (list.some((h) => matches(h.name))) return "name";
  if (list.some((h) => h.deals.some((d) => matches(d.room)))) return "room";
  if (list.some((h) => matches(h.facilities ?? ""))) return "amenity";
  if (list.some((h) => h.deals.some((d) => matches(d.title)))) return "deal";
  return "search";
}
let fallback: string | undefined;
function browser() {
  const now = Date.now();
  try {
    const [id, time] = (localStorage.getItem("demand-v1") ?? "").split("|");
    const b = id && Number(time) > now - 90000 ? id : crypto.randomUUID();
    localStorage.setItem("demand-v1", b + "|" + now);
    return b;
  } catch {
    return (fallback ??= crypto.randomUUID());
  }
}
const sources = new Map<symbol, { kind: string; hotel: string | null }>();
export function useDemand(kind: string, hotel?: string) {
  useEffect(() => {
    if (!kind) return;
    const key = Symbol();
    sources.set(key, { kind, hotel: hotel ?? null });
    window.dispatchEvent(new Event("demand-change"));
    return () => {
      sources.delete(key);
      window.dispatchEvent(new Event("demand-change"));
    };
  }, [kind, hotel]);
}
export function usePresence(path: string) {
  useEffect(() => {
    if (path === "/live-demand" || navigator.doNotTrack === "1" || !crypto.randomUUID) return;
    const base =
      path === "/" || path === "/about"
        ? "home"
        : path === "/book"
          ? "browse"
          : path.includes("login") || path === "/access"
            ? "access"
            : "work";
    let timer: number;
    function send() {
      if (document.visibilityState !== "visible") return;
      const entries = Array.from(sources.values());
      const detail = entries.find((x) => x.kind === "booking") ?? entries.at(-1);
      void fetch("/api/customer/offers", {
        method: "POST",
        credentials: "omit",
        referrerPolicy: "no-referrer",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "presence",
          b: browser(),
          k: detail?.kind ?? base,
          h: detail?.hotel ?? null,
        }),
      }).catch(() => {});
    }
    function schedule() {
      clearTimeout(timer);
      timer = window.setTimeout(send, 900);
    }
    schedule();
    const interval = setInterval(send, 30000);
    window.addEventListener("demand-change", schedule);
    document.addEventListener("visibilitychange", schedule);
    return () => {
      clearTimeout(timer);
      clearInterval(interval);
      window.removeEventListener("demand-change", schedule);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [path]);
}
