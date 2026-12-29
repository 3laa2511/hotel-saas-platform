import { WorkspaceChoices } from "@/components/common/workspace-choices";
import { useState, useEffect, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePreferences } from "@/providers/preferences-provider";
import { stockCommand, type StockKind, type StockPage } from "@/lib/stock-master";
import { requestStock } from "@/services/stock-master";
import type { Hotel } from "@/lib/live-workspace";
type Field = {
  key: string;
  title: string;
  options?: string[];
  lookup?: StockKind;
  optional?: boolean;
};
const f = (key: string, title: string, extra: Partial<Field> = {}): Field => ({
  key,
  title,
  ...extra,
});
const columns: Record<string, string[]> = {
  category: ["code", "name_ar", "name_en"],
  unit: ["code", "name_ar", "name_en", "dimension"],
  item: [
    "sku",
    "barcode",
    "name_ar",
    "name_en",
    "item_type",
    "tracking",
    "cafe_consumable",
    "active",
    "version",
  ],
  conversion: ["item_id", "unit_id", "factor"],
  warehouse: ["code", "name_ar", "name_en", "kind", "property_id", "department_id"],
  location: ["code", "name_ar", "name_en", "warehouse_id", "parent_id"],
  policy: ["item_id", "location_id", "minimum", "reorder_point", "maximum", "version"],
  lot: ["item_id", "code", "expires_on"],
  balance: [
    "item_id",
    "location_id",
    "lot_id",
    "on_hand",
    "available",
    "reserved",
    "in_transit",
    "expires_on",
    "expired",
    "expiring",
  ],
  reorder: ["item_id", "location_id", "available", "reserved", "reorder_point", "low_stock"],
};
export function StockMaster({ hotel, token }: { hotel: Hotel; token: string }) {
  const {
    locale,
    t: { inventoryMaster: m },
  } = usePreferences();
  const ar = locale === "ar";
  const names = [f("name_ar", m.arabicName), f("name_en", m.englishName)];
  const code = f("code", m.code);
  const item = f("item_id", m.item, { lookup: "item" });
  const location = f("location_id", m.location, { lookup: "location" });
  const forms: Partial<Record<string, Field[]>> = {
    category: [code, ...names],
    unit: [
      code,
      ...names,
      f("dimension", m.dimension, { options: ["count", "mass", "volume", "length"] }),
    ],
    item: [
      f("sku", m.sku),
      f("barcode", m.barcode, { optional: true }),
      ...names,
      f("category_id", m.category, { lookup: "category" }),
      f("base_unit_id", m.baseUnit, { lookup: "unit" }),
      f("tracking", m.tracking, { options: ["none", "lot", "expiry"] }),
      f("item_type", m.itemType, { options: ["stock", "service", "asset"] }),
      f("cafe_consumable", m.cafePolicy, { options: ["standard", "cafe_permanent"] }),
    ],
    item_update: [
      item,
      ...names,
      f("version", m.version),
      f("active", m.active, { options: ["true", "false"] }),
      f("cafe_consumable", m.cafePolicy, { options: ["standard", "cafe_permanent"] }),
    ],
    conversion: [item, f("unit_id", m.alternativeUnit, { lookup: "unit" }), f("factor", m.factor)],
    warehouse: [
      code,
      ...names,
      f("kind", m.warehouseType, { options: ["central", "property", "department"] }),
      f("property_id", m.hotel, { lookup: "property", optional: true }),
      f("department_id", m.department, { lookup: "department", optional: true }),
    ],
    location: [
      code,
      ...names,
      f("warehouse_id", m.warehouse, { lookup: "warehouse" }),
      f("parent_id", m.parentLocation, { lookup: "location", optional: true }),
    ],
    policy: [
      item,
      location,
      f("minimum", m.minimum),
      f("reorder_point", m.reorderPoint),
      f("maximum", m.maximum),
      f("version", m.version0ToCreate),
    ],
    lot: [item, code, f("expires_on", m.expiryDate, { optional: true })],
  };
  const labels: Record<string, string> = {
    category: m.categories,
    unit: m.units,
    item: m.items,
    item_update: m.editItem,
    conversion: m.conversions,
    warehouse: m.warehouses,
    location: m.locations,
    policy: m.stockPolicies,
    lot: m.lots,
    balance: m.balances,
    reorder: m.reorderAlerts,
    stock: m.stock,
    service: m.service,
    asset: m.asset,
    count: m.count,
    mass: m.mass,
    volume: m.volume,
    length: m.length,
    none: m.none,
    expiry: m.expiry,
    central: m.central,
    property: m.property,
    department: m.departmentLabel,
    true: m.activeLabel,
    false: m.inactive,
    standard: m.standardReturnPolicy,
    cafe_permanent: m.cafeNoReturn,
  };

  const headings: Record<string, string> = {
    item_type: m.itemType,
    cafe_consumable: m.cafePolicy,
    on_hand: m.onHand,
    in_transit: m.inTransit,
    code: m.code,
    name_ar: m.arabicName,
    name_en: m.englishName,
    sku: m.sku,
    barcode: m.barcode,
    dimension: m.dimension,
    tracking: m.tracking,
    active: m.activeLabel,
    version: m.version,
    item_id: m.item,
    unit_id: m.unit,
    factor: m.factorLabel,
    kind: m.type,
    property_id: m.hotel,
    department_id: m.department,
    warehouse_id: m.warehouse,
    parent_id: m.parent,
    location_id: m.locationLabel,
    minimum: m.minimumLabel,
    maximum: m.maximumLabel,
    reorder_point: m.reorderPoint,
    expires_on: m.expiryLabel,
    lot_id: m.lot,
    available: m.available,
    reserved: m.reserved,
    quarantined: m.quarantined,
    damaged: m.damaged,
    expired: m.expired,
    expiring: m.expiring,
    low_stock: m.lowStock,
  };

  const scope = { companyId: hotel.company_id, propertyId: hotel.property_id };
  const [alerts, onlyAlerts] = useState(false);
  const [kind, setKind] = useState<StockKind>("item"),
    [term, setTerm] = useState(""),
    [page, setPage] = useState(0),
    [data, setData] = useState<StockPage | null>(null);
  const [revision, refresh] = useState(0),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [mode, setMode] = useState(""),
    [values, setValues] = useState<Record<string, string>>({}),
    [lookups, setLookups] = useState<Partial<Record<StockKind, StockPage["items"]>>>({});
  const [retry, setRetry] = useState<{ id: string; fingerprint: string } | null>(null);
  const label = (k: string) => labels[k] ?? k;
  useEffect(() => {
    const controller = new AbortController();
    setData(null);
    setError("");
    void requestStock(
      token,
      {
        action: "read",
        companyId: hotel.company_id,
        propertyId: hotel.property_id,
        kind,
        term,
        page,
      },
      controller.signal,
    )
      .then((v) => {
        if (!controller.signal.aborted && "items" in v) setData(v);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError("read");
      });
    return () => controller.abort();
  }, [token, hotel.company_id, hotel.property_id, kind, term, page, revision]);
  useEffect(() => {
    const controller = new AbortController();
    const keys = new Set<StockKind>();
    const references: Record<string, StockKind> = {
      item_id: "item",
      unit_id: "unit",
      warehouse_id: "warehouse",
      location_id: "location",
      parent_id: "location",
      property_id: "property",
      department_id: "department",
      lot_id: "lot",
    };
    for (const column of columns[kind] ?? []) {
      const ref = references[column];
      if (ref) keys.add(ref);
    }
    const dependencies: Record<string, StockKind[]> = {
      item: ["category", "unit"],
      item_update: ["item"],
      conversion: ["item", "unit"],
      warehouse: ["property", "department"],
      location: ["warehouse", "location"],
      policy: ["item", "location"],
      lot: ["item"],
    };
    for (const ref of dependencies[mode] ?? []) keys.add(ref);
    async function load(k: StockKind) {
      const rows: StockPage["items"] = [];
      let next = 0;
      while (!controller.signal.aborted) {
        const x = await requestStock(
          token,
          {
            action: "read",
            companyId: hotel.company_id,
            propertyId: hotel.property_id,
            kind: k,
            term: "",
            page: next,
          },
          controller.signal,
        );
        if (!("items" in x)) throw Error("response");
        rows.push(...x.items);
        if (!x.more) break;
        if (++next > 100) throw Error("lookup_limit");
      }
      if (!controller.signal.aborted) setLookups((old) => ({ ...old, [k]: rows }));
    }
    setLookups({});
    void Promise.all(Array.from(keys, load)).catch(() => {
      if (!controller.signal.aborted) setError("lookup");
    });
    return () => controller.abort();
  }, [token, hotel.company_id, hotel.property_id, revision, kind, mode]);
  const switchKind = (k: StockKind) => {
    setKind(k);
    setPage(0);
    setTerm("");
    setMode("");
    setValues({});
  };
  const open = (m: string) => {
    setMode(m);
    setValues(
      m === "policy" ? { version: "0" } : m === "item" ? { cafe_consumable: "standard" } : {},
    );
    setRetry(null);
    setError("");
  };
  const lookupLabel = (r: StockPage["items"][number]) =>
    String(r[ar ? "name_ar" : "name_en"] ?? r["name"] ?? r["sku"] ?? r["code"] ?? r["id"]);
  const display = (key: string, value: unknown) => {
    if (value === null || value === undefined) return "—";
    if (key === "cafe_consumable") return value === true ? m.cafeNoReturn : m.standardReturnPolicy;
    const map: Record<string, StockKind> = {
      item_id: "item",
      unit_id: "unit",
      warehouse_id: "warehouse",
      location_id: "location",
      parent_id: "location",
      property_id: "property",
      department_id: "department",
      lot_id: "lot",
    };
    const k = map[key],
      row = k ? lookups[k]?.find((r) => r["id"] === value) : undefined;
    return row
      ? lookupLabel(row)
      : typeof value === "boolean"
        ? value
          ? m.yes
          : m.no
        : labels[String(value)]
          ? label(String(value))
          : String(value);
  };
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const payload: Record<string, unknown> = {};
    for (const field of forms[mode] ?? []) {
      const value = values[field.key] ?? "";
      payload[field.key] =
        field.key === "version"
          ? Number(value)
          : field.key === "active"
            ? value === "true"
            : field.key === "cafe_consumable"
              ? value === "cafe_permanent"
              : field.optional && !value
                ? null
                : value;
    }
    const fingerprint = JSON.stringify([mode, payload]);
    const requestId = retry?.fingerprint === fingerprint ? retry.id : crypto.randomUUID();
    const parsed = stockCommand.safeParse({
      action: "write",
      ...scope,
      kind: mode,
      requestId,
      data: payload,
    });
    if (!parsed.success) {
      setError("invalid");
      return;
    }
    setRetry({ id: requestId, fingerprint });
    setBusy(true);
    setError("");
    try {
      await requestStock(token, parsed.data);
      setMode("");
      setValues({});
      setRetry(null);
      refresh((n) => n + 1);
    } catch {
      setError("write");
    } finally {
      setBusy(false);
    }
  }
  const permitted = (k: string) =>
    !!data && (["warehouse", "location", "policy"].includes(k) || data.canManage);
  const editable = kind === "item" || kind === "policy";
  const isAlert = (row: StockPage["items"][number]) =>
    kind === "reorder"
      ? row["low_stock"] === true
      : row["expired"] === true || row["expiring"] === true;
  const canFilter = kind === "balance" || kind === "reorder";
  const shown = data?.items.filter((r) => !alerts || !canFilter || isAlert(r)) ?? [];
  return (
    <section
      className="space-y-4 rounded-xl border bg-card p-4 sm:p-6"
      dir={ar ? "rtl" : "ltr"}
      data-testid="stock-master"
    >
      <header className="space-y-1">
        <h2 className="text-xl font-semibold">{m.inventoryMasterData}</h2>
        <p className="text-sm text-muted-foreground">{m.onePersistedCatalogueStockBalances}</p>
      </header>
      <WorkspaceChoices
        label={m.inventorySections}
        selected={kind}
        disabled={busy}
        choices={(Object.keys(columns) as StockKind[]).map((id) => ({ id, label: label(id) }))}
        onSelect={(id) => {
          onlyAlerts(false);
          switchKind(id);
        }}
      />
      <div className="flex flex-wrap gap-2">
        <Input
          className="max-w-sm"
          aria-label={m.search}
          placeholder={m.searchAndFilter}
          value={term}
          disabled={busy}
          onChange={(e) => {
            setTerm(e.target.value);
            setPage(0);
          }}
        />
        <Button variant="outline" disabled={busy} onClick={() => refresh((n) => n + 1)}>
          {m.refresh}
        </Button>
        {forms[kind] && permitted(kind) && (
          <Button disabled={busy} onClick={() => open(kind)}>
            {m.add} {label(kind)}
          </Button>
        )}
      </div>
      {error && (
        <p role="alert" className="rounded border border-destructive/30 p-3 text-sm">
          {error === "invalid"
            ? m.checkRequiredFields
            : (kind === "balance" || kind === "reorder") && error === "read"
              ? m.balancesAndAlertsRequireThe
              : m.operationUnavailableCheckScopeOr}
        </p>
      )}
      {mode && (
        <form onSubmit={submit} className="grid gap-3 rounded-lg border p-4 sm:grid-cols-2">
          <h3 className="font-semibold sm:col-span-2">{label(mode)}</h3>
          {(mode === "item" || mode === "item_update") && (
            <p className="text-sm text-muted-foreground sm:col-span-2">{m.cafePolicyNote}</p>
          )}
          {forms[mode]?.map((field) => (
            <label key={field.key} className="grid gap-1 text-sm">
              {field.title}
              {field.lookup || field.options ? (
                <select
                  required={!field.optional}
                  disabled={
                    busy ||
                    (mode === "item_update" &&
                      (field.key === "item_id" ||
                        (field.key === "cafe_consumable" &&
                          data?.items.find((r) => r["id"] === values["item_id"])?.[
                            "cafe_consumable"
                          ] === true)))
                  }
                  className="h-10 rounded border bg-background px-2"
                  value={values[field.key] ?? ""}
                  onChange={(e) => setValues((v) => ({ ...v, [field.key]: e.target.value }))}
                >
                  <option value="">{m.select}</option>
                  {field.lookup
                    ? (lookups[field.lookup] ?? []).map((row) => (
                        <option key={String(row["id"])} value={String(row["id"])}>
                          {lookupLabel(row)} · {String(row["sku"] ?? row["code"] ?? "")}
                        </option>
                      ))
                    : field.options?.map((v) => (
                        <option key={v} value={v}>
                          {label(v)}
                        </option>
                      ))}
                </select>
              ) : (
                <Input
                  required={!field.optional}
                  disabled={busy}
                  type={field.key === "expires_on" ? "date" : "text"}
                  value={values[field.key] ?? ""}
                  onChange={(e) => setValues((v) => ({ ...v, [field.key]: e.target.value }))}
                />
              )}
            </label>
          ))}
          <div className="flex gap-2 sm:col-span-2">
            <Button type="submit" disabled={busy}>
              {m.save}
            </Button>
            <Button type="button" variant="outline" disabled={busy} onClick={() => setMode("")}>
              {m.cancel}
            </Button>
          </div>
        </form>
      )}
      {!data && !error && <p role="status">{m.loadingRegister}</p>}
      {data && (
        <>
          <div className="flex flex-wrap items-center gap-3 rounded-xl bg-muted p-3">
            <p>
              {ar ? "صفحة" : "Page"} {page + 1} · {ar ? "المعروض" : "Shown"} {shown.length} /{" "}
              {data.items.length}
            </p>
            {canFilter && (
              <Button
                type="button"
                variant={alerts ? "default" : "outline"}
                aria-pressed={alerts}
                onClick={() => onlyAlerts(!alerts)}
              >
                {kind === "reorder"
                  ? ar
                    ? "نقص المخزون"
                    : "Low stock"
                  : ar
                    ? "تنبيهات الصلاحية"
                    : "Expiry alerts"}{" "}
                · {data.items.filter(isAlert).length}
              </Button>
            )}
            {(alerts || term) && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  onlyAlerts(false);
                  setTerm("");
                  setPage(0);
                }}
              >
                {ar ? "مسح التصفية" : "Reset filters"}
              </Button>
            )}
          </div>
          {canFilter && alerts && !shown.length && (
            <p role="status">{ar ? "لا توجد تنبيهات في هذه الصفحة" : "No alerts on this page"}</p>
          )}
          <div className="overflow-x-auto">
            <table className="w-full text-start text-sm">
              <thead>
                <tr>
                  {columns[kind]?.map((k) => (
                    <th key={k} className="border-b p-2 text-start">
                      {headings[k] ?? k}
                    </th>
                  ))}
                  {editable && permitted(kind) && <th>{m.actions}</th>}
                </tr>
              </thead>
              <tbody>
                {shown.map((row, i) => (
                  <tr
                    className={
                      canFilter && isAlert(row) ? "border-b bg-amber-50 text-amber-950" : "border-b"
                    }
                    key={String(row["id"] ?? row["item_id"] ?? "") + ":" + i}
                  >
                    {columns[kind]?.map((k) => (
                      <td className="p-2" key={k}>
                        {display(k, row[k])}
                      </td>
                    ))}
                    {editable && permitted(kind) && (
                      <td>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busy}
                          onClick={() => {
                            open(kind === "item" ? "item_update" : "policy");
                            const selected: Record<string, string> = {};
                            for (const field of forms[kind === "item" ? "item_update" : "policy"] ??
                              [])
                              selected[field.key] = String(
                                field.key === "item_id" && kind === "item"
                                  ? row["id"]
                                  : field.key === "cafe_consumable"
                                    ? row[field.key] === true
                                      ? "cafe_permanent"
                                      : "standard"
                                    : (row[field.key] ?? ""),
                              );
                            setValues(selected);
                          }}
                        >
                          {m.edit}
                        </Button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!data.items.length && <p className="text-sm text-muted-foreground">{m.noRecords}</p>}
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              disabled={page === 0 || busy}
              onClick={() => setPage((p) => p - 1)}
            >
              {m.previous}
            </Button>
            <span>{page + 1}</span>
            <Button
              size="sm"
              variant="outline"
              disabled={!data.more || busy}
              onClick={() => setPage((p) => p + 1)}
            >
              {m.next}
            </Button>
          </div>
        </>
      )}
    </section>
  );
}
