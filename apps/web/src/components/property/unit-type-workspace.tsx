import { useState } from "react";
import { BedDouble, Building2, Check, LayoutGrid, Plus, Trash2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { DeskCatalog, UnitTypeProfile } from "@/lib/room-desk";
import { unitPresets } from "@/lib/smart-hotel-builder";

const field = "grid gap-1.5 text-sm font-medium min-w-0";
const select = "h-10 w-full rounded-md border bg-background px-2";
type Type = DeskCatalog["types"][number];
function initial(type?: Type): UnitTypeProfile {
  return (
    type?.profile ?? {
      nameAr: type?.name ?? "",
      nameEn: type?.name ?? "",
      kind: "room",
      bedrooms: 1,
      livingRooms: 0,
      bathrooms: 1,
      kitchens: 0,
      area: 0,
      view: "",
      amenities: "",
      description: "",
      maxAdults: type?.capacity ?? 2,
      maxChildren: 0,
      bedLayout: [{ area: "bedroom", index: 1, kind: "double", count: 1 }],
    }
  );
}
export function UnitTypeWorkspace({
  data,
  ar,
  busy,
  onSave,
}: {
  data: DeskCatalog;
  ar: boolean;
  busy: boolean;
  onSave: (command: { op: string; [key: string]: unknown }) => void;
}) {
  const t = (a: string, b: string) => (ar ? a : b);
  const [editing, setEditing] = useState<Type>();
  const [profile, setProfile] = useState<UnitTypeProfile>(() => initial());
  const [capacity, setCapacity] = useState(2);
  const [preset, setPreset] = useState(-1);
  const [amount, setAmount] = useState("");
  const [start, setStart] = useState(data.today);
  const [end, setEnd] = useState("");
  const [error, setError] = useState("");
  const patch = <K extends keyof UnitTypeProfile>(key: K, value: UnitTypeProfile[K]) =>
    setProfile((p) => ({ ...p, [key]: value }));
  function choose(i: number) {
    setEditing(undefined);
    setPreset(i);
    setError("");
    const values = unitPresets[i];
    if (!values) {
      setProfile(initial());
      setCapacity(2);
      return;
    }
    const apartment = (i >= 5 && i <= 8) || i >= 14;
    const bedrooms = i >= 5 && i <= 8 ? i - 4 : i === 15 ? 3 : i === 14 ? 2 : i === 9 ? 0 : 1;
    const living = apartment || (i >= 10 && i <= 12) ? 1 : 0;
    const beds: UnitTypeProfile["bedLayout"] = Array.from(
      { length: Math.max(1, bedrooms) },
      (_, k) => ({
        area: bedrooms ? "bedroom" : "main",
        index: k + 1,
        kind: i === 0 || i === 2 || i === 3 || i === 4 ? "single" : "double",
        count: i === 2 ? 2 : i === 3 ? 3 : i === 4 ? 4 : 1,
      }),
    );
    setProfile({
      ...initial(),
      nameAr: values[0],
      nameEn: values[1],
      kind: apartment ? "apartment" : i >= 10 && i <= 12 ? "suite" : "room",
      bedrooms,
      livingRooms: living,
      kitchens: apartment ? 1 : 0,
      maxAdults: values[2],
      maxChildren: 0,
      bedLayout: beds,
    });
    setCapacity(values[2]);
  }
  function edit(type: Type) {
    setEditing(type);
    setPreset(-1);
    setProfile(initial(type));
    setCapacity(type.capacity);
    setError("");
    setAmount("");
  }
  const number = (
    key:
      "bedrooms" | "livingRooms" | "bathrooms" | "kitchens" | "area" | "maxAdults" | "maxChildren",
    label: string,
    min = 0,
    max = 20,
  ) => (
    <label className={field}>
      {label}
      <Input
        type="number"
        min={min}
        max={max}
        required
        value={profile[key]}
        onChange={(e) => patch(key, Number(e.target.value))}
      />
    </label>
  );
  const bedCount = profile.bedLayout.reduce((sum, b) => sum + b.count, 0);
  const invalidBeds = profile.bedLayout.some(
    (b) =>
      b.index < 1 ||
      b.index >
        (b.area === "bedroom" ? profile.bedrooms : b.area === "living" ? profile.livingRooms : 1) ||
      b.count < 1,
  );
  const currencyDigits =
    new Intl.NumberFormat("en", { style: "currency", currency: data.currency }).resolvedOptions()
      .maximumFractionDigits ?? 2;
  const minor = Math.round(Number(amount) * 10 ** currencyDigits);
  return (
    <section aria-label={t("إدارة أنواع الوحدات", "Unit type workspace")} className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
        <div>
          <h2 className="text-xl font-bold">
            {t("أنواع الوحدات والإقامة", "Unit types & accommodation")}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {t(
              "أنشئ مواصفات النوع مرة واحدة واستخدمها عند توزيع الوحدات على الأدوار.",
              "Define each type once and reuse its settings across floors.",
            )}
          </p>
        </div>
        <div className="flex gap-2">
          <span className="rounded-lg border px-3 py-2 text-sm">
            {data.types.length} {t("أنواع", "types")}
          </span>
          <Button type="button" variant="outline" onClick={() => choose(-1)}>
            <Plus className="size-4" />
            {t("نوع جديد", "New type")}
          </Button>
        </div>
      </div>
      {data.types.length > 0 && (
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {data.types.map((type) => (
            <button
              key={type.id}
              type="button"
              onClick={() => edit(type)}
              className="flex min-w-0 items-center gap-3 rounded-xl border bg-card p-3 text-start hover:border-primary"
            >
              <span className="rounded-lg bg-primary/10 p-3 text-primary">
                <BedDouble className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <strong className="block break-words">{type.name}</strong>
                <span className="text-xs text-muted-foreground">
                  {type.capacity} {t("نزلاء", "guests")} ·{" "}
                  {data.rooms.filter((r) => r.typeId === type.id).length} {t("وحدات", "units")}
                </span>
              </span>
              <span className="text-xs text-primary">{t("تعديل", "Edit")}</span>
            </button>
          ))}
        </div>
      )}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <aside className="rounded-2xl border bg-card p-4">
          <h3 className="mb-3 flex items-center gap-2 font-semibold">
            <LayoutGrid className="size-4 text-primary" />
            {t("ابدأ من نوع جاهز", "Start with a template")}
          </h3>
          <div className="grid grid-cols-2 gap-2">
            {unitPresets.map((p, i) => (
              <button
                key={p[1]}
                type="button"
                aria-pressed={preset === i}
                onClick={() => choose(i)}
                className={
                  "min-w-0 rounded-xl border p-3 text-start transition-colors " +
                  (preset === i ? "border-primary bg-primary/10 text-primary" : "hover:bg-muted")
                }
              >
                <BedDouble className="mb-2 size-4" />
                <span className="block break-words text-sm font-medium">{p[ar ? 0 : 1]}</span>
                <span className="text-xs text-muted-foreground">
                  {p[2]} {t("نزلاء مقترح", "suggested guests")}
                </span>
              </button>
            ))}
          </div>
        </aside>
        <form
          className="space-y-4 rounded-2xl border bg-card p-4 sm:p-5"
          onSubmit={(e) => {
            e.preventDefault();
            setError("");
            if (
              profile.maxAdults > capacity ||
              profile.maxChildren > Math.min(capacity, 29) ||
              profile.maxAdults + profile.maxChildren < capacity ||
              invalidBeds ||
              bedCount > 30 ||
              !bedCount
            ) {
              setError(
                t(
                  "راجع حدود النزلاء وتوزيع الأسرة؛ لا يجوز أن تتجاوز الحدود الإجمالي أو تشير الأسرة إلى مساحة غير موجودة.",
                  "Check guest limits and bed placement; beds must belong to existing areas.",
                ),
              );
              return;
            }
            if (
              amount &&
              (!Number.isSafeInteger(minor) ||
                minor < 1 ||
                minor > 1e9 ||
                !start ||
                !end ||
                end < start)
            ) {
              setError(t("راجع قيمة السعر وتواريخ سريانه.", "Check price and effective dates."));
              return;
            }
            onSave({
              op: editing ? "editTypeProfile" : "createTypeProfile",
              requestId: crypto.randomUUID(),
              name: ar ? profile.nameAr : profile.nameEn,
              capacity,
              profile,
              ...(editing
                ? { typeId: editing.id, profileRevision: editing.profileRevision }
                : amount
                  ? { rate: { amount: minor, start, end } }
                  : {}),
            });
          }}
        >
          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-primary/10 p-3 text-primary">
              <Building2 className="size-6" />
            </span>
            <div>
              <h3 className="font-bold">
                {editing
                  ? t("تعديل مواصفات النوع", "Edit unit type")
                  : t("مواصفات نوع جديد", "New type specifications")}
              </h3>
              <p className="text-xs text-muted-foreground">
                {t(
                  "لا تحتاج إلى كتابة أي كود داخلي",
                  "Internal identifiers are generated automatically",
                )}
              </p>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={field}>
              {t("اسم النوع بالعربية", "Arabic name")}
              <Input
                required
                maxLength={100}
                value={profile.nameAr}
                onChange={(e) => patch("nameAr", e.target.value)}
                placeholder="غرفتان وصالة"
              />
            </label>
            <label className={field}>
              {t("اسم النوع بالإنجليزية", "English name")}
              <Input
                required
                maxLength={100}
                dir="ltr"
                value={profile.nameEn}
                onChange={(e) => patch("nameEn", e.target.value)}
                placeholder="Two bedroom apartment"
              />
            </label>
            <label className={field}>
              {t("فئة الوحدة", "Unit category")}
              <select
                className={select}
                value={profile.kind}
                onChange={(e) => patch("kind", e.target.value as UnitTypeProfile["kind"])}
              >
                {["room", "suite", "apartment", "chalet"].map((k, i) => (
                  <option key={k} value={k}>
                    {ar ? ["غرفة", "جناح", "شقة / فيلا", "شاليه"][i] : k}
                  </option>
                ))}
              </select>
            </label>
            {number(
              "area",
              t("المساحة بالمتر المربع (اختياري، 0 غير محدد)", "Area m² (0 = unspecified)"),
              0,
              10000,
            )}
          </div>
          <div className="rounded-xl bg-muted/50 p-3">
            <h4 className="mb-3 font-semibold">{t("توزيع المساحات", "Space layout")}</h4>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {number("bedrooms", t("غرف النوم", "Bedrooms"))}
              {number("livingRooms", t("الصالات", "Living rooms"))}
              {number("bathrooms", t("الحمامات", "Bathrooms"))}
              {number("kitchens", t("المطابخ", "Kitchens"))}
            </div>
          </div>
          <div className="rounded-xl border p-3">
            <h4 className="flex items-center gap-2 font-semibold">
              <Users className="size-4 text-primary" />
              {t("عدد النزلاء المسموح بالإقامة", "Guest occupancy limits")}
            </h4>
            <p className="my-2 text-xs text-muted-foreground">
              {t(
                "الإجمالي هو أقصى عدد أشخاص (بالغين وأطفال معًا) في الوحدة الواحدة، وليس عدد الغرف أو الأسرة.",
                "Total is the maximum number of people, adults and children combined, not the number of rooms or beds.",
              )}
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className={field}>
                {t("الحد الأقصى للنزلاء", "Maximum guests")}
                <Input
                  required
                  type="number"
                  min={1}
                  max={30}
                  value={capacity}
                  onChange={(e) => setCapacity(Number(e.target.value))}
                />
              </label>
              {number("maxAdults", t("أقصى عدد بالغين", "Maximum adults"), 1, 30)}
              {number("maxChildren", t("أقصى عدد أطفال", "Maximum children"), 0, 29)}
            </div>
          </div>
          <div className="rounded-xl border p-3 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-semibold">
                {t("تركيبة الأسرة", "Bed configuration")} · {bedCount}
              </h4>
              <Button
                size="sm"
                variant="outline"
                type="button"
                disabled={profile.bedLayout.length >= 30}
                onClick={() =>
                  patch("bedLayout", [
                    ...profile.bedLayout,
                    {
                      area: profile.bedrooms ? "bedroom" : "main",
                      index: 1,
                      kind: "single",
                      count: 1,
                    },
                  ])
                }
              >
                <Plus className="size-4" />
                {t("إضافة سرير", "Add bed")}
              </Button>
            </div>
            {profile.bedLayout.map((bed, i) => (
              <div
                key={i}
                className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_1fr_1fr_auto] items-end"
              >
                <label className={field}>
                  {t("المكان", "Location")}
                  <select
                    className={select}
                    value={bed.area + ":" + bed.index}
                    onChange={(e) => {
                      const [area, index] = e.target.value.split(":");
                      patch(
                        "bedLayout",
                        profile.bedLayout.map((b, k) =>
                          k === i
                            ? { ...b, area: area as typeof bed.area, index: Number(index) }
                            : b,
                        ),
                      );
                    }}
                  >
                    <option value="main:1">{t("المساحة الرئيسية", "Main area")}</option>
                    {Array.from({ length: profile.bedrooms }, (_, n) => (
                      <option key={n} value={"bedroom:" + (n + 1)}>
                        {t("غرفة نوم", "Bedroom")} {n + 1}
                      </option>
                    ))}
                    {Array.from({ length: profile.livingRooms }, (_, n) => (
                      <option key={n} value={"living:" + (n + 1)}>
                        {t("صالة", "Living room")} {n + 1}
                      </option>
                    ))}
                  </select>
                </label>
                <label className={field}>
                  {t("نوع السرير", "Bed kind")}
                  <select
                    className={select}
                    value={bed.kind}
                    onChange={(e) =>
                      patch(
                        "bedLayout",
                        profile.bedLayout.map((b, k) =>
                          k === i ? { ...b, kind: e.target.value as typeof bed.kind } : b,
                        ),
                      )
                    }
                  >
                    {["single", "double", "queen", "king", "bunk", "sofa", "crib"].map((k, n) => (
                      <option key={k} value={k}>
                        {ar
                          ? ["مفرد", "مزدوج", "كوين", "كينج", "طابقين", "أريكة سرير", "سرير طفل"][n]
                          : k}
                      </option>
                    ))}
                  </select>
                </label>
                <label className={field}>
                  {t("العدد", "Quantity")}
                  <Input
                    required
                    type="number"
                    min={1}
                    max={30}
                    value={bed.count}
                    onChange={(e) =>
                      patch(
                        "bedLayout",
                        profile.bedLayout.map((b, k) =>
                          k === i ? { ...b, count: Number(e.target.value) } : b,
                        ),
                      )
                    }
                  />
                </label>
                <Button
                  aria-label={t("إزالة تركيبة سرير", "Remove bed configuration")}
                  variant="ghost"
                  type="button"
                  disabled={profile.bedLayout.length === 1}
                  onClick={() =>
                    patch(
                      "bedLayout",
                      profile.bedLayout.filter((_, k) => k !== i),
                    )
                  }
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            ))}
          </div>
          <details className="rounded-xl border p-3">
            <summary className="cursor-pointer font-semibold">
              {t("الإطلالة والمرافق والوصف", "View, amenities & description")}
            </summary>
            <div className="mt-3 grid gap-3">
              <label className={field}>
                {t("الإطلالة", "View")}
                <Input
                  maxLength={100}
                  value={profile.view}
                  onChange={(e) => patch("view", e.target.value)}
                  placeholder={t("بحر، مدينة، حديقة", "Sea, city, garden")}
                />
              </label>
              <label className={field}>
                {t("المرافق والتجهيزات", "Amenities")}
                <Input
                  maxLength={500}
                  value={profile.amenities}
                  onChange={(e) => patch("amenities", e.target.value)}
                  placeholder={t("تكييف، واي فاي، تلفزيون", "AC, Wi-Fi, TV")}
                />
              </label>
              <label className={field}>
                {t("الوصف", "Description")}
                <textarea
                  className="min-h-20 rounded-md border bg-background p-2"
                  maxLength={1000}
                  value={profile.description}
                  onChange={(e) => patch("description", e.target.value)}
                />
              </label>
            </div>
          </details>
          {!editing && data.pricing && (
            <details className="rounded-xl border p-3">
              <summary className="cursor-pointer font-semibold">
                {t("سعر الليلة شامل الضرائب (اختياري)", "Tax-inclusive nightly rate (optional)")}
              </summary>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <label className={field}>
                  {data.currency}
                  <Input
                    type="number"
                    min="0"
                    step={10 ** -currencyDigits}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                  />
                </label>
                <label className={field}>
                  {t("من", "From")}
                  <Input type="date" value={start} onChange={(e) => setStart(e.target.value)} />
                </label>
                <label className={field}>
                  {t("إلى", "Until")}
                  <Input type="date" value={end} onChange={(e) => setEnd(e.target.value)} />
                </label>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {data.directPricing
                  ? t("ينشر السعر مباشرة بصلاحية المالك.", "Owner rate is published directly.")
                  : t(
                      "يُرسل السعر للاعتماد وفق الصلاحيات الحالية.",
                      "Rate is submitted for approval.",
                    )}
              </p>
            </details>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button className="w-full" disabled={busy}>
            <Check className="size-4" />
            {editing
              ? t("حفظ تعديلات النوع", "Save type changes")
              : t("حفظ نوع الوحدة", "Save unit type")}
          </Button>
        </form>
      </div>
    </section>
  );
}
