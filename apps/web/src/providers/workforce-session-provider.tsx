/* eslint-disable react-refresh/only-export-components */
import { directory } from "@/services/live-workspace";
import {
  forgetTab,
  rememberProperty,
  restoreTab,
  savedProperty,
  tabId,
} from "@/services/portal-session";
import { createContext, useContext, useState, useEffect, useRef, type ReactNode } from "react";
import { z } from "zod";
export const workforceChoicesSchema = z.object({
  count: z.number().int().nonnegative(),
  items: z
    .array(
      z.object({
        company_id: z.string().uuid(),
        property_id: z.string().uuid(),
        company_name: z.string(),
        property_name: z.string(),
        property_code: z.string(),
        can_manage: z.boolean(),
        can_self: z.boolean(),
        can_intake: z.boolean().optional(),
        can_master: z.boolean().optional(),
      }),
    )
    .max(200),
});
type Choices = z.infer<typeof workforceChoicesSchema>;
type Scope = { companyId: string; propertyId: string };
export type WorkforceLanguage = "ar" | "en" | "hi" | "bn";
function useWorkforceSessionState() {
  const [token, setToken] = useState<string | null>(null),
    [choices, setChoices] = useState<Choices | null>(null),
    [selected, setSelected] = useState(""),
    [manager, setManager] = useState(false);
  const [session, setSession] = useState<{ scope: Scope; manager: boolean } | null>(null),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState("");
  const [languageOverride, setLanguageOverride] = useState<WorkforceLanguage | null>(null);
  const [audience,setAudience]=useState("management");
  const [restoring, setRestoring] = useState(false);
  const hadToken = useRef(false);
  useEffect(() => {
    if (token) {
      hadToken.current = true;
      rememberProperty(selected);
    } else if (hadToken.current) {
      forgetTab();
      hadToken.current = false;
    }
  }, [selected, token]);
  useEffect(() => {
    const id = tabId();
    if (!id) return;
    const abort = new AbortController();
    const active = () => !abort.signal.aborted && id === tabId();
    async function renew(tab: string) {
      try {
        const pair = await restoreTab(tab);
        if (!active()) return;
        if (pair.audience === "guest") throw new Error("wrong_portal");
        const list = await directory(pair.accessToken, abort.signal);
        if (!active()) return;
        const wanted = savedProperty();
        const hotel = list.items.find((h) => h.property_id === wanted);
        setChoices({ items: list.items, count: list.count });
        setSelected(hotel?.property_id ?? "");
        setManager(!!hotel?.can_manage && !hotel.can_self);
        setSession((old) =>
          old &&
          hotel &&
          hotel.property_id === old.scope.propertyId &&
          hotel.company_id === old.scope.companyId &&
          (old.manager ? hotel.can_manage : hotel.can_self)
            ? old
            : null,
        );
        setAudience(pair.audience);setToken(pair.accessToken);
      } catch {
        if (active()) {
          forgetTab();
          setToken(null);
          setChoices(null);
          setSession(null);
          setSelected("");
          setManager(false);
          setNotice("expired");
        }
      } finally {
        if (!abort.signal.aborted) setRestoring(false);
      }
    }
    if (!token) {
      setRestoring(true);
      void renew(id);
      return () => abort.abort();
    }
    // Used only for scheduling. The server verifies the session and permissions.
    let delay = 0;
    try {
      const payload = token.split(".")[1] ?? "";
      const exp = Number(JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/"))).exp);
      if (!Number.isFinite(exp)) return;
      delay = Math.max(5000, exp * 1000 - Date.now() - 60000);
    } catch {
      return;
    }
    const timer = setTimeout(() => void renew(id), delay);
    return () => {
      abort.abort();
      clearTimeout(timer);
    };
  }, [token]);
  return {
    audience,setAudience,restoring,
    languageOverride,
    setLanguageOverride,
    token,
    setToken,
    choices,
    setChoices,
    selected,
    setSelected,
    manager,
    setManager,
    session,
    setSession,
    busy,
    setBusy,
    notice,
    setNotice,
  };
}
const Context = createContext<ReturnType<typeof useWorkforceSessionState> | null>(null);
export function WorkforceSessionProvider({ children }: { children: ReactNode }) {
  const state = useWorkforceSessionState();
  if (state.restoring)
    return (
      <p role="status" className="p-6 text-center">
        جارٍ استعادة الجلسة… / Restoring session…
      </p>
    );
  return <Context.Provider value={state}>{children}</Context.Provider>;
}
export function useWorkforceSession() {
  const state = useContext(Context);
  if (!state) throw Error("Missing workforce session provider");
  return state;
}
