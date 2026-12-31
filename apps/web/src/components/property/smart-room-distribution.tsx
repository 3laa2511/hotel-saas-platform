import { useRef, useState } from "react";
import {
  BedDouble,
  Building2,
  CheckCircle2,
  CloudUpload,
  Download,
  Grid2X2,
  List,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { readHotelDraft, writeHotelDraft, type FloorDrafts } from "@/lib/hotel-drafts";
import {
  floorDraftResponse,
  sameFloorDraft,
  type FloorDraftResponse,
} from "@/lib/floor-draft-contract";
import type { DeskCatalog } from "@/lib/room-desk";
import {
  prepareDistribution,
  importFloorRows,
  type DistributionDraft,
  type UnitKind,
} from "@/lib/smart-hotel-builder";

const colors = [
  "border-sky-400",
  "border-violet-400",
  "border-amber-500",
  "border-teal-500",
  "border-pink-400",
];
export function SmartRoomDistribution({
  data,
  ar,
  onSave,
  onOpenRoom,
  draftKey,
  onDraft,
}: {
  data: DeskCatalog;
  ar: boolean;
  onOpenRoom?: (id: string) => void;
  draftKey?: string | undefined;
  onDraft?: (command: object) => Promise<unknown>;
  onSave: (command: { op: string; [key: string]: unknown }) => void;
}) {
  const t = (a: string, e: string) => (ar ? a : e);
  const [buildingId, setBuilding] = useState(data.buildings[0]?.id ?? "");
  const building = data.buildings.find((b) => b.id === buildingId);
  const [floor, setFloor] = useState(building?.floors[0] ?? "");
  // Floor drafts must never be implicitly reassigned to another floor.
  const [floorDrafts, setFloorDrafts] = useState<FloorDrafts>(() => readHotelDraft(draftKey));
  const [draftSaved, setDraftSaved] = useState(!!draftKey);
  const localRef = useRef(floorDrafts);
  const [syncBusy, setSyncBusy] = useState(false);
  const [synced, setSynced] = useState<Record<string, FloorDraftResponse>>({});
  const [syncNotice, setSyncNotice] = useState<Record<string, string>>({});
  const [conflicts, setConflicts] = useState<Record<string, FloorDraftResponse>>({});

  const floorKey = JSON.stringify([buildingId, floor]);
  const drafts = floorDrafts[floorKey] ?? {};
  const setDrafts = (next: Record<string, DistributionDraft>) => {
    const value = { ...localRef.current, [floorKey]: next };
    localRef.current = value;
    setFloorDrafts(value);
    setDraftSaved(writeHotelDraft(draftKey, value));
  };
  function applyRemote(key: string, reponse: FloorDraftResponse) {
    const value = { ...localRef.current, [key]: reponse.draft };
    localRef.current = value;
    setFloorDrafts(value);
    setDraftSaved(writeHotelDraft(draftKey, value));
    setSynced((old) => ({ ...old, [key]: reponse }));
    setConflicts((old) => {
      const next = { ...old };
      delete next[key];
      return next;
    });
    setPreview(false);
  }
  async function syncDraft(mode: "load" | "save", overwrite = false) {
    if (!onDraft || syncBusy || !building?.floors.includes(floor)) return;
    const key = floorKey;
    const current = localRef.current[key] ?? {};
    const conflict = conflicts[key];
    const known = synced[key];
    if (
      overwrite &&
      !window.confirm(
        t("استبدال نسخة الخادم بالمسودة المحلية؟", "Replace server draft with this local draft?"),
      )
    )
      return;
    if (mode === "save" && new TextEncoder().encode(JSON.stringify(current)).length > 12000) {
      setSyncNotice((old) => ({
        ...old,
        [key]: t(
          "المسودة أكبر من الحد المسموح للحفظ على الخادم؛ قلّل عدد البيانات.",
          "Draft is too large for cloud storage; reduce its contents.",
        ),
      }));
      return;
    }
    setSyncBusy(true);
    try {
      const response = floorDraftResponse.parse(
        await onDraft(
          mode === "load"
            ? { op: "loadFloorDraft", buildingId, floor }
            : {
                op: "saveFloorDraft",
                buildingId,
                floor,
                revision: overwrite && conflict ? conflict.revision : (known?.revision ?? 0),
                draft: current,
              },
        ),
      );
      if (response.conflict) {
        setConflicts((old) => ({ ...old, [key]: response }));
        setSyncNotice((old) => ({
          ...old,
          [key]: t(
            "توجد نسخة أحدث على جهاز آخر. اختر استرجاعها أو الاحتفاظ بنسختك.",
            "A newer server version exists. Choose to restore it or keep your version.",
          ),
        }));
        return;
      }
      if (mode === "load") {
        const live = localRef.current[key] ?? {};
        if (
          Object.keys(live).length > 0 &&
          !sameFloorDraft(live, response.draft) &&
          !window.confirm(
            t(
              "استبدال المسودة المحلية بالنسخة المحفوظة على الخادم؟",
              "Replace local draft with the server version?",
            ),
          )
        )
          return;
        applyRemote(key, response);
      } else {
        setSynced((old) => ({ ...old, [key]: response }));
        setConflicts((old) => {
          const next = { ...old };
          delete next[key];
          return next;
        });
      }
      setSyncNotice((old) => ({
        ...old,
        [key]:
          mode === "load"
            ? t("تم تحميل نسخة الخادم.", "Server version loaded.")
            : t("تم حفظ نسخة المسودة على الخادم.", "Draft snapshot saved to server."),
      }));
    } catch {
      setSyncNotice((old) => ({
        ...old,
        [key]: t(
          "تعذرت المزامنة. المسودة المحلية لم تتغير؛ أعد المحاولة.",
          "Sync failed. Your local draft was not changed; retry.",
        ),
      }));
    } finally {
      setSyncBusy(false);
    }
  }
  function changeFloor(building: string, nextFloor: string) {
    setBuilding(building);
    setFloor(nextFloor);
    setPreview(false);
    setImportText("");
    setImportErrors([]);
    setImportFailed(false);
  }
  const [preview, setPreview] = useState(false);
  const [list, setList] = useState(false);
  const [query, setQuery] = useState("");
  const [kindFilter, setKindFilter] = useState("");
  const [importText, setImportText] = useState("");
  const [importErrors, setImportErrors] = useState<number[]>([]);
  const [importFailed, setImportFailed] = useState(false);
  const draftFor = (type: DeskCatalog["types"][number]): DistributionDraft =>
    drafts[type.id] ?? {
      typeId: type.id,
      raw: "",
      capacity: type.capacity,
      beds: type.profile?.bedLayout.reduce((n, b) => n + b.count, 0) ?? 1,
      kind: type.profile?.kind ?? "room",
      wing: "",
      amenities: type.profile?.amenities ?? "",
    };
  const ordered = data.types.map(draftFor);
  const result = prepareDistribution(
    ordered,
    data.rooms.map((r) => r.code),
  );
  const exceedsType = ordered.some((r, i) => r.raw.trim() && r.capacity > data.types[i]!.capacity);
  const oversized = new TextEncoder().encode(JSON.stringify(result.groups)).length > 14500;
  const valid = result.valid && !exceedsType && !oversized && !!building?.floors.includes(floor);
  function loadRows() {
    const imported = importFloorRows(importText, data.types);
    setImportErrors(imported.errors);
    if (imported.errors.length) return;
    if (
      ordered.some((d) => d.raw.trim()) &&
      !window.confirm(
        t("استبدال توزيع المسودة بالملف؟", "Replace the draft with the imported rows?"),
      )
    )
      return;
    setDrafts(
      Object.fromEntries(
        data.types.map((type) => [
          type.id,
          {
            ...draftFor(type),
            raw: imported.groups[type.id]?.join(", ") ?? "",
          },
        ]),
      ),
    );
    setPreview(false);
    setImportText("");
  }
  function downloadTemplate() {
    const url = URL.createObjectURL(
      new Blob(["\uFEFFroom,type\r\n"], { type: "text/csv;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "hotel-floor-units.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function patch(type: DeskCatalog["types"][number], change: Partial<DistributionDraft>) {
    setDrafts({ ...drafts, [type.id]: { ...draftFor(type), ...change } });
    setPreview(false);
  }
  const floorRooms = data.rooms.filter((r) => r.buildingId === buildingId && r.floor === floor);
  const visible = floorRooms.filter(
    (r) =>
      r.code.toUpperCase().includes(query.toUpperCase()) &&
      (!kindFilter || r.typeId === kindFilter),
  );
  const palette = (id?: string) =>
    colors[
      Math.max(
        0,
        data.types.findIndex((type) => type.id === id),
      ) % colors.length
    ];
  const kinds: [UnitKind, string][] = [
    ["room", t("غرفة", "Room")],
    ["suite", t("جناح", "Suite")],
    ["apartment", t("شقة", "Apartment")],
    ["chalet", t("شاليه", "Chalet")],
  ];
  return (
    <section
      aria-label={t("مخطط الفندق الذكي", "Smart Hotel Builder")}
      className="space-y-4 rounded-2xl border bg-card p-4"
      dir={ar ? "rtl" : "ltr"}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-lg font-semibold">
            <Building2 className="size-5 text-primary" />
            {t("مخطط الفندق الذكي", "Smart Hotel Builder")}
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {t(
              "اختر الدور ووزّع أرقام الوحدات حسب نوعها ثم راجعها قبل الحفظ.",
              "Select a floor, assign room numbers by type, then review before saving.",
            )}
          </p>
        </div>
        <div className="rounded-lg bg-muted px-4 py-2 text-sm">
          <strong className="text-xl tabular-nums">{data.rooms.length}</strong>{" "}
          {t("وحدة مسجلة", "registered units")}
        </div>
      </div>
      <div className="grid gap-3 lg:grid-cols-[minmax(12rem,0.55fr)_minmax(0,1.45fr)]">
        <aside className="space-y-3 rounded-xl border p-3">
          <label className="grid gap-1 text-sm">
            {t("المبنى", "Building")}
            <select
              className="h-10 rounded-md border bg-background px-2"
              value={buildingId}
              disabled={syncBusy}
              onChange={(e) =>
                changeFloor(
                  e.target.value,
                  data.buildings.find((b) => b.id === e.target.value)?.floors[0] ?? "",
                )
              }
            >
              {data.buildings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>
          <nav aria-label={t("أدوار المبنى", "Building floors")} className="grid gap-1">
            {building?.floors.map((value) => {
              const rooms = data.rooms.filter(
                (r) => r.buildingId === buildingId && r.floor === value,
              );
              return (
                <button
                  type="button"
                  key={value}
                  disabled={syncBusy}
                  aria-pressed={floor === value}
                  className={
                    "flex items-center justify-between gap-2 rounded-lg border p-3 text-start " +
                    (floor === value ? "border-primary bg-primary/10" : "hover:bg-muted")
                  }
                  onClick={() => changeFloor(buildingId, value)}
                >
                  <span className="font-medium break-all">{value}</span>
                  <span className="text-xs text-muted-foreground">
                    {rooms.length} {t("وحدة", "units")} ·{" "}
                    {rooms.reduce((sum, room) => sum + room.capacity, 0)} {t("نزيل", "guests")}
                    {Object.values(floorDrafts[JSON.stringify([buildingId, value])] ?? {}).some(
                      (draft) => draft.raw.trim(),
                    ) && <span className="block text-primary">{t("مسودة", "Draft")}</span>}
                  </span>
                </button>
              );
            })}
          </nav>
        </aside>
        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <strong>
              {t("الوحدات المسجلة بالدور", "Registered units on this floor")} ({floorRooms.length})
            </strong>
            <div className="ms-auto flex gap-1">
              <Button
                type="button"
                variant={list ? "outline" : "default"}
                size="sm"
                aria-label={t("مخطط", "Grid")}
                onClick={() => setList(false)}
              >
                <Grid2X2 className="size-4" />
              </Button>
              <Button
                type="button"
                variant={list ? "default" : "outline"}
                size="sm"
                aria-label={t("قائمة", "List")}
                onClick={() => setList(true)}
              >
                <List className="size-4" />
              </Button>
            </div>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <Input
              aria-label={t("البحث برقم الوحدة", "Search room number")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("رقم الوحدة", "Room number")}
            />
            <select
              aria-label={t("تصفية الأنواع", "Filter room types")}
              className="h-10 rounded-md border bg-background px-2"
              value={kindFilter}
              onChange={(e) => setKindFilter(e.target.value)}
            >
              <option value="">{t("كل الأنواع", "All types")}</option>
              {data.types.map((type) => (
                <option value={type.id} key={type.id}>
                  {type.name}
                </option>
              ))}
            </select>
          </div>
          <div
            className={list ? "grid gap-2" : "grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-4"}
          >
            {visible.map((r) => (
              <article
                key={r.id ?? r.code}
                className={"min-w-0 rounded-xl border-2 p-3 " + palette(r.typeId)}
              >
                <div className="flex items-center justify-between gap-1">
                  <strong className="break-all text-lg" dir="ltr">
                    {r.code}
                  </strong>
                  <BedDouble className="size-4 shrink-0 text-muted-foreground" />
                </div>
                <p className="break-words text-sm">
                  {r.type} · {r.capacity} {t("نزيل", "guests")}
                </p>
                <span className="text-xs text-muted-foreground">{t("مسجلة", "Registered")}</span>
                {onOpenRoom && (
                  <Button
                    type="button"
                    className="mt-2 w-full"
                    variant="outline"
                    size="sm"
                    onClick={() => onOpenRoom(r.id ?? r.code)}
                  >
                    {t("تفاصيل الوحدة", "Unit details")}
                  </Button>
                )}
              </article>
            ))}
          </div>
          {!visible.length && (
            <p className="rounded-xl border border-dashed p-5 text-center text-muted-foreground">
              {t("لا توجد وحدات مطابقة في هذا الدور.", "No matching rooms on this floor.")}
            </p>
          )}
        </div>
      </div>
      <div className="space-y-3 border-t pt-4">
        <h4 className="font-semibold">
          {t("توزيع وحدات جديدة حسب النوع", "Distribute new units by type")}
        </h4>
        <details className="rounded-xl border p-3">
          <summary className="cursor-pointer font-medium">
            {t("استيراد CSV أو لصق من Excel", "Import CSV or paste from Excel")}
          </summary>
          <p className="my-2 text-xs text-muted-foreground">
            {t(
              "استخدم عمودين: رقم الوحدة واسم النوع المسجل. يتم الاستيراد للدور المختار فقط.",
              "Use two columns: room identifier and exact registered type name. Imports target the selected floor.",
            )}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" type="button" onClick={downloadTemplate}>
              {t("تنزيل قالب CSV", "Download CSV template")}
            </Button>
            <Input
              type="file"
              accept=".csv,.tsv,text/csv,text/tab-separated-values"
              aria-label={t("استيراد ملف CSV", "Import CSV file")}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                setImportFailed(false);
                setImportErrors([]);
                if (!file) return;
                if (file.size > 64000) {
                  setImportFailed(true);
                  return;
                }
                try {
                  setImportText(await file.text());
                } catch {
                  setImportFailed(true);
                }
              }}
            />
          </div>
          <textarea
            value={importText}
            aria-label={t("لصق بيانات الوحدات", "Paste unit data")}
            onChange={(e) => {
              setImportText(e.target.value);
              setImportErrors([]);
            }}
            className="mt-2 min-h-20 w-full rounded-md border bg-background p-2"
            maxLength={32000}
            dir="auto"
          />
          {importFailed && (
            <p role="alert" className="text-destructive">
              {t("تعذر قراءة الملف أو حجمه كبير.", "File could not be read or was too large.")}
            </p>
          )}
          {!!importErrors.length && (
            <p role="alert" className="text-destructive">
              {t("راجع الصفوف:", "Review rows:")} {importErrors.join(", ")}
            </p>
          )}
          <Button
            className="mt-2"
            type="button"
            variant="outline"
            disabled={!importText.trim()}
            onClick={loadRows}
          >
            {t("تحميل إلى مسودة التوزيع", "Load into distribution draft")}
          </Button>
        </details>
        {data.types.map((type) => {
          const draft = draftFor(type);
          return (
            <article
              key={type.id}
              className={"space-y-2 rounded-lg border-s-4 border p-3 " + palette(type.id)}
            >
              <label className="grid gap-1 text-sm font-medium">
                {type.name}
                <Input
                  dir="ltr"
                  value={draft.raw}
                  onChange={(e) => patch(type, { raw: e.target.value })}
                  placeholder="101, 108 / 0201-0203 / VIP-01"
                />
              </label>
              {draft.raw.trim() && (
                <div className="grid gap-2 sm:grid-cols-3">
                  <label className="grid gap-1 text-xs">
                    {t("الحد الأقصى للنزلاء", "Maximum guests")}
                    <Input
                      type="number"
                      min={1}
                      max={type.capacity}
                      value={draft.capacity}
                      onChange={(e) => patch(type, { capacity: Number(e.target.value) })}
                    />
                  </label>
                  <label className="grid gap-1 text-xs">
                    {t("عدد الأسرة", "Beds")}
                    <Input
                      type="number"
                      min={1}
                      max={30}
                      value={draft.beds}
                      onChange={(e) => patch(type, { beds: Number(e.target.value) })}
                    />
                  </label>
                  <label className="grid gap-1 text-xs">
                    {t("فئة الوحدة", "Unit category")}
                    <select
                      className="h-10 rounded-md border bg-background px-2"
                      value={draft.kind}
                      onChange={(e) => patch(type, { kind: e.target.value as UnitKind })}
                    >
                      {kinds.map(([key, label]) => (
                        <option key={key} value={key}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="grid gap-1 text-xs">
                    {t("الجناح", "Wing")}
                    <Input
                      maxLength={64}
                      value={draft.wing}
                      onChange={(e) => patch(type, { wing: e.target.value })}
                    />
                  </label>
                  <label className="grid gap-1 text-xs sm:col-span-2">
                    {t("التجهيزات", "Amenities")}
                    <Input
                      maxLength={500}
                      value={draft.amenities}
                      onChange={(e) => patch(type, { amenities: e.target.value })}
                    />
                  </label>
                </div>
              )}
            </article>
          );
        })}
        {data.floorDraftSync && onDraft && (
          <div className="space-y-2 rounded-xl border bg-muted/30 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-semibold flex gap-2 items-center">
                  <CloudUpload className="size-4 text-primary" />
                  {t("مسودة على الخادم", "Cloud draft")}
                </h4>
                <p className="text-xs text-muted-foreground">
                  {t(
                    "احفظ نسخة لاستكمال العمل بنفس الحساب من جهاز آخر.",
                    "Save a snapshot to resume on another device using the same account.",
                  )}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  type="button"
                  variant="outline"
                  disabled={syncBusy || !building?.floors.includes(floor)}
                  onClick={() => void syncDraft("load")}
                >
                  <Download className="size-4" />
                  {t("استرجاع المسودة", "Restore draft")}
                </Button>
                <Button
                  size="sm"
                  type="button"
                  disabled={syncBusy || !!conflicts[floorKey] || !building?.floors.includes(floor)}
                  onClick={() => void syncDraft("save")}
                >
                  <CloudUpload className="size-4" />
                  {t("حفظ على الخادم", "Save to server")}
                </Button>
              </div>
            </div>
            {conflicts[floorKey] && (
              <div className="rounded-md border border-amber-500 p-2 text-sm">
                <p>
                  {t(
                    "لم تُستبدل أي نسخة. راجع النسخة الأخرى أو اعتمد المحلية صراحة.",
                    "Neither version was overwritten. Restore the other version or explicitly keep yours.",
                  )}
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={syncBusy}
                  onClick={() => void syncDraft("save", true)}
                >
                  {t("اعتماد النسخة المحلية", "Keep local version")}
                </Button>
              </div>
            )}
            <p role="status" className="text-xs text-muted-foreground">
              {syncBusy
                ? t("جارٍ المزامنة…", "Syncing…")
                : (syncNotice[floorKey] ??
                  (synced[floorKey]
                    ? t("تم استرجاع النسخة المحفوظة.", "Saved version available.")
                    : t(
                        "لم تُحمّل نسخة الخادم لهذا الدور بعد.",
                        "Server draft has not been loaded for this floor yet.",
                      )))}
            </p>
            {synced[floorKey] && !sameFloorDraft(drafts, synced[floorKey].draft) && (
              <p className="text-xs text-amber-700 dark:text-amber-300">
                {t("تعديلات محلية لم تُحفظ على الخادم.", "Unsynced local changes.")}
              </p>
            )}
          </div>
        )}
        {draftKey && (
          <p className="text-xs text-muted-foreground">
            {draftSaved
              ? t(
                  "تُحفظ المسودة في جلسة المتصفح الحالية عند التنقل أو تحديث الصفحة.",
                  "Draft is saved in this browser session when navigating or refreshing.",
                )
              : t(
                  "تعذر الحفظ في المتصفح؛ تبقى المسودة حتى مغادرة الشاشة.",
                  "Browser storage unavailable; draft lasts until you leave this screen.",
                )}
          </p>
        )}
        <p className="text-xs text-muted-foreground">
          {t(
            "النطاق الرقمي مثل 101-110 يتم توسيعه، أما VIP-01 فيبقى كما هو. الحد 100 وحدة في العملية.",
            "Numeric ranges such as 101-110 expand; VIP-01 stays literal. Up to 100 units per operation.",
          )}
        </p>
        {(result.invalid.length > 0 || exceedsType || result.total > 100 || oversized) && (
          <p role="alert" className="text-destructive">
            {t(
              "راجع الأرقام والحد الأقصى للنزلاء وعدد الوحدات (100).",
              "Check room numbers, capacity and the 100-unit limit.",
            )}
          </p>
        )}
        {result.duplicates.length > 0 && (
          <p role="alert" className="text-destructive">
            {t("أرقام مكررة:", "Duplicate room numbers:")} <bdi>{result.duplicates.join(", ")}</bdi>
          </p>
        )}
        {preview && valid && (
          <div className="space-y-2 rounded-xl border bg-muted/30 p-3">
            <h4 className="flex gap-2 font-semibold">
              <CheckCircle2 className="size-4" />
              {t("معاينة التوزيع", "Distribution review")} · {floor}
            </h4>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {result.groups.flatMap((g) =>
                g.codes.map((code) => (
                  <div
                    key={code}
                    className={"rounded-lg border-2 bg-card p-2 " + palette(g.typeId)}
                  >
                    <strong dir="ltr">{code}</strong>
                    <p className="break-words text-xs">
                      {data.types.find((type) => type.id === g.typeId)?.name} · {g.capacity}
                    </p>
                  </div>
                )),
              )}
            </div>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2 border-t pt-3">
          <strong className="me-auto">
            {result.total} {t("وحدة جديدة", "new units")}
          </strong>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setDrafts({});
              setPreview(false);
            }}
          >
            {t("مسح المسودة", "Clear draft")}
          </Button>
          {!preview ? (
            <Button type="button" disabled={!valid} onClick={() => setPreview(true)}>
              {t("مراجعة التوزيع", "Review distribution")}
            </Button>
          ) : (
            <Button
              type="button"
              disabled={!valid || syncBusy}
              onClick={() =>
                onSave({
                  op: "distributeRooms",
                  requestId: crypto.randomUUID(),
                  buildingId,
                  floor,
                  groups: result.groups,
                  ...(synced[floorKey] && !conflicts[floorKey]
                    ? { draftRevision: synced[floorKey].revision }
                    : {}),
                })
              }
            >
              {t("حفظ جميع الوحدات", "Save all units")}
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}
