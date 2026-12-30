import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { normalizeRoomCode, distributionCodes, type UnitKind } from "@/lib/smart-hotel-builder";
import type { DeskCatalog } from "@/lib/room-desk";
export function CopyFloor({
  data,
  ar,
  onSave,
}: {
  data: DeskCatalog;
  ar: boolean;
  onSave: (command: { op: string; [key: string]: unknown }) => void;
}) {
  const t = (a: string, e: string) => (ar ? a : e);
  const [source, setSource] = useState(""),
    [target, setTarget] = useState(""),
    [codes, setCodes] = useState<Record<string, string>>({}),
    [review, setReview] = useState(false);
  const options = data.buildings.flatMap((b) =>
    b.floors.map((f) => ({
      key: JSON.stringify([b.id, f]),
      buildingId: b.id,
      floor: f,
      label: b.name + " · " + f,
    })),
  );
  const from = options.find((o) => o.key === source),
    to = options.find((o) => o.key === target);
  const rooms = from
    ? data.rooms.filter((r) => r.buildingId === from.buildingId && r.floor === from.floor)
    : [];
  const occupied = new Set(data.rooms.map((r) => normalizeRoomCode(r.code))),
    seen = new Set<string>();
  const rows = rooms.map((r) => {
    const code = normalizeRoomCode(codes[r.code] ?? ""),
      type = data.types.find((t) => t.id === r.typeId);
    const invalid =
      !code ||
      distributionCodes(code)?.length !== 1 ||
      distributionCodes(code)?.[0] !== code ||
      occupied.has(code) ||
      seen.has(code) ||
      !type ||
      r.capacity > type.capacity;
    seen.add(code);
    return {
      old: r.code,
      invalid,
      item: {
        buildingId: to?.buildingId ?? "",
        floor: to?.floor ?? "",
        typeId: r.typeId ?? "",
        code,
        capacity: r.capacity,
        beds: r.beds ?? 1,
        kind: (["room", "suite", "apartment", "chalet"].includes(r.kind ?? "")
          ? r.kind
          : "room") as UnitKind,
        wing: r.wing ?? "",
        amenities: r.amenities ?? "",
      },
    };
  });
  const valid =
    source !== target &&
    !!from &&
    !!to &&
    rows.length > 0 &&
    rows.length <= 100 &&
    !rows.some((r) => r.invalid) &&
    new TextEncoder().encode(JSON.stringify(rows.map((r) => r.item))).length <= 14500;
  const select = "h-10 w-full rounded-md border bg-background px-2";
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        {t(
          "انسخ أنواع الوحدات وسعتها وأسرّتها وتجهيزاتها إلى دور آخر. أدخل أرقامًا جديدة لكل وحدة؛ لا يتم نسخ الحجوزات أو الإقامات أو الأسعار.",
          "Copy unit types, capacities, beds and amenities to another floor. Enter new numbers for every unit; reservations, stays and rates are never copied.",
        )}
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        <label>
          {t("الدور المصدر", "Source floor")}
          <select
            className={select}
            value={source}
            onChange={(e) => {
              setSource(e.target.value);
              setCodes({});
              setReview(false);
            }}
          >
            <option value="">{t("اختر الدور", "Choose floor")}</option>
            {options.map((o) => (
              <option key={o.key} value={o.key}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t("الدور المستهدف", "Destination floor")}
          <select
            className={select}
            value={target}
            onChange={(e) => {
              setTarget(e.target.value);
              setReview(false);
            }}
          >
            <option value="">{t("اختر الدور", "Choose floor")}</option>
            {options
              .filter((o) => o.key !== source)
              .map((o) => (
                <option key={o.key} value={o.key}>
                  {o.label}
                </option>
              ))}
          </select>
        </label>
      </div>
      {from && rooms.length === 0 && (
        <p className="text-sm">{t("لا توجد وحدات في الدور المصدر", "No units on source floor")}</p>
      )}
      {rows.length > 0 && (
        <div className="max-h-80 space-y-2 overflow-auto rounded-lg border p-3">
          {rows.map((r, i) => (
            <div key={r.old} className="grid grid-cols-[1fr_1fr] items-center gap-2">
              <div className="text-sm">
                <strong dir="ltr">{r.old}</strong>
                <p className="text-muted-foreground">
                  {rooms[i]?.type} · {r.item.capacity}
                </p>
              </div>
              <label className="text-xs">
                {t("الرقم الجديد", "New number")}
                <Input
                  dir="ltr"
                  value={codes[r.old] ?? ""}
                  maxLength={32}
                  aria-label={t("الرقم الجديد لـ", "New number for") + " " + r.old}
                  aria-invalid={!!codes[r.old] && r.invalid}
                  onChange={(e) => {
                    setCodes((old) => ({ ...old, [r.old]: e.target.value }));
                    setReview(false);
                  }}
                />
              </label>
            </div>
          ))}
        </div>
      )}
      {rows.some((r) => r.invalid && r.item.code) && (
        <p role="alert" className="text-sm text-destructive">
          {t(
            "راجع الأرقام المكررة أو غير الصالحة والأنواع المتاحة.",
            "Check duplicate or invalid numbers and available types.",
          )}
        </p>
      )}
      <Button type="button" disabled={!valid} onClick={() => setReview(true)}>
        {t("مراجعة النسخ", "Review floor copy")} ({rows.length})
      </Button>
      {review && valid && (
        <div className="rounded-lg border p-3">
          <p className="mb-2 text-sm">
            {to?.label} · {rows.map((r) => r.item.code).join("، ")}
          </p>
          <Button
            type="button"
            onClick={() =>
              onSave({
                op: "distributeHotel",
                requestId: crypto.randomUUID(),
                items: rows.map((r) => r.item),
              })
            }
          >
            {t("اعتماد نسخة الدور", "Commit floor copy")}
          </Button>
        </div>
      )}
    </div>
  );
}
