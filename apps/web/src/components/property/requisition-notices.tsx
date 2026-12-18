import { useState, useEffect, useRef } from "react";
import { Bell } from "lucide-react";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { requisitionNotices } from "@/lib/requisition-draft";
import { usePreferences } from "@/providers/preferences-provider";
import { requestRequisition } from "@/services/requisitions";

type Notices = z.infer<typeof requisitionNotices>;
type Props = {
  token: string;
  scope: Omit<Notices, "items">;
  onExpire: () => void;
  disabled: boolean;
};
export function RequisitionNotices({ token, scope, onExpire, disabled }: Props) {
  const {
    locale,
    t: { purchasing: m },
  } = usePreferences();
  const { companyId, propertyId, departmentId } = scope;
  const [open, toggle] = useState(false);
  const [items, setItems] = useState<Notices["items"]>([]);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const expire = useRef(onExpire);
  const request = useRef<AbortController | null>(null);
  useEffect(() => {
    expire.current = onExpire;
  }, [onExpire]);
  useEffect(() => {
    const controller = new AbortController();
    request.current = controller;
    const { signal } = controller;
    void requestRequisition(
      token,
      { companyId, propertyId, departmentId, action: "notices" },
      signal,
    )
      .then((raw) => {
        if (signal.aborted) return;
        const result = requisitionNotices.parse(raw);
        if (
          result.companyId !== companyId ||
          result.propertyId !== propertyId ||
          result.departmentId !== departmentId
        )
          throw Error("scope");
        setItems(result.items);
      })
      .catch((e) => {
        if (signal.aborted) return;
        setFailed(true);
        if (e instanceof Error && e.message === "401") expire.current();
      });
    return () => controller.abort();
  }, [token, companyId, propertyId, departmentId]);
  async function read(n: Notices["items"][number]) {
    const signal = request.current?.signal;
    if (!signal || signal.aborted || busy) return;
    setBusy(true);
    try {
      const raw = await requestRequisition(
        token,
        { ...scope, action: "readNotice", itemId: n.item_id, version: n.version },
        signal,
      );
      if (signal.aborted) return;
      const result = requisitionNotices.parse(raw);
      if (
        result.companyId !== companyId ||
        result.propertyId !== propertyId ||
        result.departmentId !== departmentId ||
        result.items.some((x) => x.item_id === n.item_id && x.version === n.version)
      )
        throw Error("read");
      setItems(result.items);
    } catch (e) {
      if (signal.aborted) return;
      setItems([]);
      setFailed(true);
      if (e instanceof Error && e.message === "401") expire.current();
    } finally {
      if (!signal.aborted) setBusy(false);
    }
  }
  if (failed)
    return (
      <p role="alert" className="text-sm text-destructive">
        {m.noticeError}
      </p>
    );
  if (!items.length) return null;
  const format = new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  });
  return (
    <section
      data-testid="requisition-notices"
      className="min-w-0 space-y-3 rounded-xl border bg-secondary/50 p-4 text-sm [overflow-wrap:anywhere]"
    >
      <Button
        type="button"
        variant="ghost"
        className="w-full justify-start"
        aria-expanded={open}
        onClick={() => toggle(!open)}
      >
        <Bell />
        {m.notices} · {items.length}
      </Button>
      {open && (
        <>
          <p className="text-muted-foreground">{m.noticeInfo}</p>
          <ul className="divide-y">
            {items.map((n) => (
              <li
                className="flex flex-wrap items-center justify-between gap-3 py-3"
                key={n.item_id + n.version}
              >
                <div className="min-w-0 space-y-1">
                  <p className="font-medium">
                    {m.noticeAction[n.operation]} · {n.subject}
                  </p>
                  {n.reason && <p>{n.reason}</p>}
                  <p className="text-xs text-muted-foreground">
                    <time dateTime={n.occurred_at}>{format.format(new Date(n.occurred_at))}</time> ·{" "}
                    {m.version} {n.version} · <bdi>{n.item_id.slice(0, 8)}</bdi>
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={busy || disabled}
                  onClick={() => void read(n)}
                >
                  {m.readNotice}
                </Button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
