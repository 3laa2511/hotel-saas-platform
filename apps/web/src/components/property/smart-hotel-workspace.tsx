import { CopyFloor } from "./copy-floor";
import { useState } from "react";
import { Building2, FileUp, Layers3, ListChecks } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { importHotelRows, hotelImportHeaders, workbookRowsToCsv } from "@/lib/hotel-workspace";
import type { DeskCatalog } from "@/lib/room-desk";
type Props = {
  data: DeskCatalog;
  ar: boolean;
  onSave: (command: { op: string; [key: string]: unknown }) => void;
};
export function SmartHotelWorkspace({ data, ar, onSave }: Props) {
  const t = (a: string, e: string) => (ar ? a : e);
  const [tab, setTab] = useState<"overview" | "import" | "bulk" | "buildings" | "copy">("overview");
  const [text, setText] = useState(""),
    [review, setReview] = useState(false),
    [fileError, setFileError] = useState(false);
  const [selected, setSelected] = useState<string[]>([]),
    [action, setAction] = useState("pauseRoom"),
    [capacity, setCapacity] = useState(1),
    [targetType, setTargetType] = useState(""),
    [targetBuilding, setTargetBuilding] = useState(""),
    [targetFloor, setTargetFloor] = useState(""),
    [bulkReview, setBulkReview] = useState(false);
  const [editId, setEditId] = useState(""),
    [name, setName] = useState(""),
    [floorText, setFloorText] = useState("");
  const [renameFrom, setRenameFrom] = useState(""),
    [renameTo, setRenameTo] = useState("");
  const parsed = importHotelRows(text, data),
    editable = data.rooms.filter((r) => r.id && r.revision !== undefined),
    chosen = editable.filter((r) => selected.includes(r.id!));
  const building = data.buildings.find((b) => b.id === editId),
    destination = data.buildings.find((b) => b.id === targetBuilding);
  const floors = floorText
    .split(/[,،\n]+/u)
    .map((f) => f.trim())
    .filter(Boolean);
  const canEdit =
    !!building &&
    name.trim() &&
    floors.length > 0 &&
    floors.length <= 150 &&
    new Set(floors).size === floors.length &&
    building.floors.every((f) => floors.includes(f));
  const bulkValid =
    chosen.length > 0 &&
    chosen.length <= 100 &&
    (action !== "editRoom" || (Number.isInteger(capacity) && capacity > 0 && capacity <= 30)) &&
    (action !== "editLocation" || (!!targetType && !!destination?.floors.includes(targetFloor)));
  const controls = "h-10 w-full rounded-md border bg-background px-2";
  async function downloadWorkbook() {
    try {
      const { default: write } = await import("write-excel-file");
      await write(
        [
          hotelImportHeaders.map((value) => ({
            value,
            type: String,
            fontWeight: "bold" as const,
            backgroundColor: "#E5E7EB",
          })),
          ...Array.from({ length: 100 }, () =>
            hotelImportHeaders.map(() => ({ value: "", type: String, format: "@" })),
          ),
        ],
        {
          fileName: "hotel-units.xlsx",
          sheet: "Units",
          columns: hotelImportHeaders.map(() => ({ width: 18 })),
        },
      );
    } catch {
      setFileError(true);
    }
  }
  function download() {
    const url = URL.createObjectURL(
      new Blob(["\uFEFF" + hotelImportHeaders.join(",") + "\r\n"], {
        type: "text/csv;charset=utf-8",
      }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "hotel-units.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function submitBulk() {
    const items = chosen.map((r) => ({
      op: action,
      id: r.id,
      revision: r.revision,
      ...(action === "editRoom"
        ? { code: r.code, capacity }
        : action === "editLocation"
          ? { typeId: targetType, buildingId: targetBuilding, floor: targetFloor }
          : {}),
    }));
    onSave({ op: "bulkRooms", requestId: crypto.randomUUID(), items });
    setBulkReview(false);
  }
  const reasons = {
    columns: t("راجع الأعمدة", "Check columns"),
    location: t("المبنى أو الدور غير مسجل", "Unknown building or floor"),
    type: t("نوع الوحدة غير مسجل أو غير مميز", "Unknown or ambiguous type"),
    code: t("رقم الوحدة غير صالح", "Invalid unit number"),
    duplicate: t("رقم مكرر", "Duplicate number"),
    capacity: t("السعة أو الأسرة أو التجهيزات غير صالحة", "Invalid capacity, beds or amenities"),
    limit: t("الحد 100 وحدة وحجم الطلب محدود", "Limit: 100 units and bounded request size"),
  };
  return (
    <section
      aria-label={t("مساحة إعداد الفندق", "Hotel setup workspace")}
      className="space-y-4 rounded-2xl border bg-card p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-semibold">
          {t("إدارة الفندق بالكامل", "Hotel-wide workspace")}
        </h3>
        <span className="text-sm text-muted-foreground">
          {data.buildings.length} {t("مبنى", "buildings")} · {data.rooms.length}{" "}
          {t("وحدة", "units")}
        </span>
      </div>
      <nav
        className="grid grid-cols-2 gap-2 md:grid-cols-5"
        aria-label={t("أدوات الفندق", "Hotel tools")}
      >
        {(
          [
            { id: "overview", label: t("نظرة عامة", "Overview"), Icon: Layers3 },
            { id: "import", label: t("استيراد الفندق", "Hotel import"), Icon: FileUp },
            { id: "bulk", label: t("تعديل جماعي", "Bulk edit"), Icon: ListChecks },
            {
              id: "buildings",
              label: t("المباني والأدوار", "Buildings & floors"),
              Icon: Building2,
            },
            { id: "copy", label: t("نسخ دور", "Copy floor"), Icon: Layers3 },
          ] as const
        ).map(({ id, label, Icon }) => (
          <Button
            type="button"
            key={id}
            variant={tab === id ? "default" : "outline"}
            onClick={() => setTab(id)}
            aria-pressed={tab === id}
          >
            <Icon className="size-4" />
            {label}
          </Button>
        ))}
      </nav>
      {tab === "overview" && (
        <div className="grid gap-3 md:grid-cols-2">
          {data.buildings.map((b) => (
            <article key={b.id} className="rounded-xl border p-3">
              <h4 className="font-semibold">{b.name}</h4>
              <div className="mt-2 grid gap-1">
                {b.floors.map((f) => {
                  const rooms = data.rooms.filter((r) => r.buildingId === b.id && r.floor === f);
                  return (
                    <div
                      key={f}
                      className="flex justify-between gap-2 rounded bg-muted px-3 py-2 text-sm"
                    >
                      <span>{f}</span>
                      <span>
                        {rooms.length} {t("وحدة", "units")} ·{" "}
                        {rooms.reduce((n, r) => n + r.capacity, 0)} {t("نزيل", "guests")}
                      </span>
                    </div>
                  );
                })}
              </div>
            </article>
          ))}
        </div>
      )}
      {tab === "copy" && <CopyFloor data={data} ar={ar} onSave={onSave} />}
      {tab === "import" && (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            {t(
              "استورد حتى 100 وحدة من مبانٍ وأدوار مسجلة. يجب أن تكون أسماء الأنواع موجودة. أي خطأ يمنع حفظ الملف بالكامل.",
              "Import up to 100 units across registered buildings and floors. Types must already exist. Any error blocks the entire import.",
            )}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={download}>
              {t("قالب CSV", "CSV template")}
            </Button>
            <Button type="button" variant="outline" onClick={() => void downloadWorkbook()}>
              {t("قالب Excel", "Excel template")}
            </Button>
            <Input
              type="file"
              accept=".csv,.tsv,.xlsx"
              aria-label={t("ملف الفندق", "Hotel file")}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                setReview(false);
                setFileError(false);
                if (!file) return;
                setText("");
                if (file.size > (file.name.toLowerCase().endsWith(".xlsx") ? 256000 : 64000)) {
                  setFileError(true);
                  return;
                }
                try {
                  if (file.name.toLowerCase().endsWith(".xlsx")) {
                    const { default: read, readSheetNames } = await import("read-excel-file");
                    if ((await readSheetNames(file)).length !== 1) throw Error("one sheet");
                    setText(workbookRowsToCsv(await read(file)));
                  } else setText(await file.text());
                } catch {
                  setFileError(true);
                }
              }}
            />
          </div>
          {fileError && (
            <p role="alert" className="text-destructive">
              {t(
                "تعذر قراءة الملف. استخدم ورقة واحدة وأرقام وحدات بصيغة نص، وليس أرقام Excel.",
                "Cannot read file. Use one worksheet and text-format room identifiers, not Excel numbers.",
              )}
            </p>
          )}
          <textarea
            className="min-h-28 w-full rounded-lg border bg-background p-3 font-mono text-sm"
            dir="ltr"
            aria-label={t("بيانات الفندق", "Hotel data")}
            value={text}
            maxLength={64000}
            onChange={(e) => {
              setText(e.target.value);
              setReview(false);
            }}
            placeholder={hotelImportHeaders.join(",")}
          />
          {text.trim() && (
            <p className="text-sm">
              {parsed.items.length} {t("صف صالح", "valid rows")} · {parsed.errors.length}{" "}
              {t("خطأ", "errors")}
            </p>
          )}
          {text.trim() &&
            parsed.errors.map((e, i) => (
              <p className="text-sm text-destructive" key={i}>
                {t("الصف", "Row")} {e.row}: {reasons[e.reason]}
              </p>
            ))}
          <Button
            type="button"
            disabled={!text.trim() || !!parsed.errors.length}
            onClick={() => setReview(true)}
          >
            {t("معاينة الفندق", "Review hotel import")}
          </Button>
          {review && !parsed.errors.length && (
            <div className="space-y-3">
              <div className="max-h-72 overflow-auto rounded-lg border">
                <table className="w-full text-sm">
                  <thead>
                    <tr>
                      <th>{t("الوحدة", "Unit")}</th>
                      <th>{t("المبنى / الدور", "Building / floor")}</th>
                      <th>{t("النوع", "Type")}</th>
                      <th>{t("السعة", "Capacity")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parsed.items.map((r) => (
                      <tr key={r.code} className="border-t">
                        <td className="p-2" dir="ltr">
                          {r.code}
                        </td>
                        <td>
                          {data.buildings.find((b) => b.id === r.buildingId)?.name} / {r.floor}
                        </td>
                        <td>{data.types.find((x) => x.id === r.typeId)?.name}</td>
                        <td>{r.capacity}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Button
                type="button"
                onClick={() =>
                  onSave({
                    op: "distributeHotel",
                    requestId: crypto.randomUUID(),
                    items: parsed.items,
                  })
                }
              >
                {t("اعتماد الاستيراد بالكامل", "Commit entire import")}
              </Button>
            </div>
          )}
        </div>
      )}
      {tab === "bulk" && (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            {t(
              "اختر الوحدات. تُرفض العملية كلها إذا كانت أي وحدة مرتبطة بحجز أو إقامة أو صيانة تمنع التعديل.",
              "Select units. The entire change is rejected if any room has a blocking reservation, stay or maintenance record.",
            )}
          </p>
          <div className="grid max-h-64 gap-2 overflow-auto rounded-lg border p-3 sm:grid-cols-2">
            {editable.map((r) => (
              <label key={r.id} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={selected.includes(r.id!)}
                  onChange={(e) => {
                    setSelected((old) =>
                      e.target.checked ? [...old, r.id!] : old.filter((x) => x !== r.id),
                    );
                    setBulkReview(false);
                  }}
                />
                <span>
                  {r.code} · {r.type} · {r.building}/{r.floor}
                </span>
              </label>
            ))}
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <label>
              {t("الإجراء", "Action")}
              <select
                className={controls}
                value={action}
                onChange={(e) => {
                  setAction(e.target.value);
                  setBulkReview(false);
                }}
              >
                <option value="pauseRoom">{t("إيقاف", "Pause")}</option>
                <option value="resumeRoom">{t("إعادة تفعيل", "Resume")}</option>
                <option value="editRoom">{t("تعديل السعة", "Change capacity")}</option>
                <option value="editLocation">
                  {t("نقل وتغيير النوع", "Move and change type")}
                </option>
              </select>
            </label>
            {action === "editRoom" && (
              <label>
                {t("السعة الجديدة", "New capacity")}
                <Input
                  type="number"
                  min={1}
                  max={30}
                  value={capacity}
                  onChange={(e) => {
                    setCapacity(Number(e.target.value));
                    setBulkReview(false);
                  }}
                />
              </label>
            )}
            {action === "editLocation" && (
              <>
                <label>
                  {t("النوع", "Type")}
                  <select
                    className={controls}
                    value={targetType}
                    onChange={(e) => {
                      setTargetType(e.target.value);
                      setBulkReview(false);
                    }}
                  >
                    <option value="">{t("اختر", "Choose")}</option>
                    {data.types.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {t("المبنى", "Building")}
                  <select
                    className={controls}
                    value={targetBuilding}
                    onChange={(e) => {
                      setTargetBuilding(e.target.value);
                      setTargetFloor("");
                      setBulkReview(false);
                    }}
                  >
                    <option value="">{t("اختر", "Choose")}</option>
                    {data.buildings.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {t("الدور", "Floor")}
                  <select
                    className={controls}
                    value={targetFloor}
                    onChange={(e) => {
                      setTargetFloor(e.target.value);
                      setBulkReview(false);
                    }}
                  >
                    <option value="">{t("اختر", "Choose")}</option>
                    {destination?.floors.map((f) => (
                      <option key={f}>{f}</option>
                    ))}
                  </select>
                </label>
              </>
            )}
          </div>
          <Button type="button" disabled={!bulkValid} onClick={() => setBulkReview(true)}>
            {t("مراجعة التعديل", "Review changes")} ({chosen.length})
          </Button>
          {bulkReview && bulkValid && (
            <div className="rounded-lg border p-3">
              <p className="mb-2 break-words text-sm">{chosen.map((r) => r.code).join("، ")}</p>
              <Button type="button" onClick={submitBulk}>
                {t("اعتماد التعديل الجماعي", "Commit bulk change")}
              </Button>
            </div>
          )}
        </div>
      )}
      {tab === "buildings" && (
        <div className="space-y-3">
          <label>
            {t("اختر المبنى", "Select building")}
            <select
              className={controls}
              value={editId}
              onChange={(e) => {
                const b = data.buildings.find((b) => b.id === e.target.value);
                setEditId(e.target.value);
                setName(b?.name ?? "");
                setFloorText(b?.floors.join("\n") ?? "");
                setRenameFrom("");
                setRenameTo("");
              }}
            >
              <option value="">{t("اختر", "Choose")}</option>
              {data.buildings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>
          {building && (
            <>
              {data.floorDraftSync && (
                <div className="rounded-xl border bg-muted/30 p-4 space-y-3">
                  <h3 className="flex items-center gap-2 font-semibold">
                    <Layers3 className="size-4 text-primary" />
                    {t("إعادة تسمية دور قائم", "Rename an existing floor")}
                  </h3>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="grid gap-1 text-sm">
                      {t("الدور الحالي", "Current floor")}
                      <select
                        className={controls}
                        value={renameFrom}
                        onChange={(e) => setRenameFrom(e.target.value)}
                      >
                        <option value="">{t("اختر الدور", "Choose floor")}</option>
                        {building.floors.map((f) => (
                          <option key={f}>{f}</option>
                        ))}
                      </select>
                    </label>
                    <label className="grid gap-1 text-sm">
                      {t("اسم الدور الجديد", "New floor name")}
                      <Input
                        value={renameTo}
                        maxLength={32}
                        onChange={(e) => setRenameTo(e.target.value)}
                        placeholder={t("مثلاً: الدور الأرضي", "e.g. Ground floor")}
                      />
                    </label>
                  </div>
                  {renameFrom && (
                    <p className="text-sm text-muted-foreground">
                      {
                        data.rooms.filter(
                          (r) => r.buildingId === building.id && r.floor === renameFrom,
                        ).length
                      }{" "}
                      {t(
                        "وحدة مرتبطة. تظل الحجوزات وأرقام الوحدات كما هي.",
                        "linked units. Reservations and unit numbers are preserved.",
                      )}
                    </p>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    disabled={
                      !building.floors.includes(renameFrom) ||
                      !renameTo.trim() ||
                      building.floors.includes(renameTo.trim())
                    }
                    onClick={() => {
                      if (!window.confirm(t("تأكيد تغيير اسم الدور؟", "Confirm floor rename?")))
                        return;
                      onSave({
                        op: "renameFloor",
                        requestId: crypto.randomUUID(),
                        buildingId: building.id,
                        floor: renameFrom,
                        newFloor: renameTo.trim(),
                        beforeFloors: building.floors,
                      });
                    }}
                  >
                    {t("تغيير اسم الدور", "Rename floor")}
                  </Button>
                </div>
              )}
              <label>
                {t("اسم المبنى", "Building name")}
                <Input value={name} maxLength={100} onChange={(e) => setName(e.target.value)} />
              </label>
              <label>
                {t("الأدوار بالترتيب — سطر لكل دور", "Floors in order — one per line")}
                <textarea
                  className="min-h-28 w-full rounded-md border bg-background p-2"
                  value={floorText}
                  onChange={(e) => setFloorText(e.target.value)}
                />
              </label>
              <p className="text-sm text-muted-foreground">
                {t(
                  "يمكن إضافة أدوار وإعادة ترتيبها؛ استخدم أداة إعادة التسمية أعلاه لتغيير اسم دور قائم.",
                  "Add and reorder floors; use the rename tool to change an existing floor.",
                )}
              </p>
              <Button
                type="button"
                disabled={!canEdit}
                onClick={() =>
                  onSave({
                    op: "editBuilding",
                    requestId: crypto.randomUUID(),
                    buildingId: building.id,
                    beforeName: building.name,
                    beforeFloors: building.floors,
                    name,
                    floors,
                  })
                }
              >
                {t("حفظ المبنى", "Save building")}
              </Button>
            </>
          )}
        </div>
      )}
    </section>
  );
}
