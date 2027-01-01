import { ZoneEditor } from "./nearby";
import { zoneSchema } from "@/lib/nearby";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatMinorUnits } from "@/services/money";
import { z } from "zod";
export const photo = z.object({ id: z.string().uuid(), caption: z.string() });
type Photo = z.infer<typeof photo>;
export function Picture({ item }: { item: Photo }) {
  const [src, set] = useState<string>();
  useEffect(() => {
    const c = new AbortController();
    set(undefined);
    void fetch("/api/customer/offers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "marketImage", photo: item.id }),
      signal: c.signal,
    })
      .then((r) => r.json())
      .then((v) => {
        if (!c.signal.aborted)
          set(z.object({ image: z.string().startsWith("data:image/webp;base64,") }).parse(v).image);
      })
      .catch(() => {
        if (!c.signal.aborted) set("");
      });
    return () => c.abort();
  }, [item.id]);
  return src ? (
    <img className="aspect-video w-full rounded-2xl object-cover" alt={item.caption} src={src} />
  ) : (
    <div className="grid aspect-video place-items-center rounded-2xl bg-muted" role="status">
      {src === "" ? item.caption : "…"}
    </div>
  );
}
export function Gallery({ images, ar }: { images: Photo[]; ar: boolean }) {
  const [index, select] = useState(0);
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const item = images[index] ?? images[0];
  if (!item) return null;
  return (
    <figure className="stay-gallery space-y-3">
      <div className="relative">
        <Picture key={item.id} item={item} />
        <button
          type="button"
          className="absolute bottom-3 end-3 rounded-xl bg-slate-950 px-4 py-3 font-bold text-white"
          onClick={() => {
            setOpen(true);
            dialog.current?.showModal();
          }}
        >
          {ar ? "تكبير الصورة" : "Enlarge photo"} · {images.indexOf(item) + 1}/{images.length}
        </button>
      </div>
      <dialog
        ref={dialog}
        aria-label={ar ? "معرض الصور" : "Photo gallery"}
        onClose={() => setOpen(false)}
      >
        {open && <Picture key={item.id} item={item} />}
        <p aria-live="polite" className="my-3">
          {item.caption} · {images.indexOf(item) + 1}/{images.length}
        </p>
        <div className="flex flex-wrap justify-between gap-2">
          <Button type="button" onClick={() => dialog.current?.close()}>
            {ar ? "إغلاق" : "Close"}
          </Button>
          {images.length > 1 && (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() => select((images.indexOf(item) + images.length - 1) % images.length)}
              >
                {ar ? "السابقة" : "Previous"}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => select((images.indexOf(item) + 1) % images.length)}
              >
                {ar ? "التالية" : "Next"}
              </Button>
            </>
          )}
        </div>
      </dialog>
      <figcaption aria-live="polite" className="font-semibold">
        {item.caption}
      </figcaption>
      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto">
          {images.map((x, i) => (
            <Button
              key={x.id}
              className="min-h-11 shrink-0"
              aria-pressed={x.id === item.id}
              variant={x.id === item.id ? "default" : "outline"}
              onClick={() => select(i)}
            >
              {ar ? "صورة" : "Photo"} {i + 1}
            </Button>
          ))}
        </div>
      )}
    </figure>
  );
}
async function compress(file: File) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 8000000)
    throw Error();
  const bmp = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    for (const width of [1440, 1080, 800, 560]) {
      const scale = Math.min(1, width / Math.max(bmp.width, bmp.height));
      canvas.width = Math.round(bmp.width * scale);
      canvas.height = Math.round(bmp.height * scale);
      canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
      const out = canvas.toDataURL("image/webp", 0.78);
      if (out.length <= 240000 && out.startsWith("data:image/webp;")) return out;
    }
    throw Error();
  } finally {
    bmp.close();
  }
}
const model = z.object({
  zones: z.array(zoneSchema).default([]),
  zoneRevision: z.number().int().default(0),
  description: z.string().nullable(),
  facilities: z.string().nullable(),
  photos: z.array(photo),
  stats: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      currency: z.string(),
      visitors: z.number(),
      bookings: z.number(),
      net: z.number(),
      accepted: z.number(),
      ends: z.string(),
      withdrawn: z.string().nullable(),
      scheduled: z.string().nullable(),
      cancelled: z.boolean().nullable(),
      favorites: z.boolean().nullable(),
    }),
  ),
});
export function Showcase({
  scope,
  token,
  ar,
}: {
  scope: { companyId: string; propertyId: string };
  token: string;
  ar: boolean;
}) {
  const t = (a: string, b: string) => (ar ? a : b);
  const [data, set] = useState<z.infer<typeof model>>(),
    [busy, lock] = useState(false),
    [note, msg] = useState("");
  async function run(command: object, file?: File) {
    if (busy) return;
    lock(true);
    msg("");
    try {
      const picture = file ? await compress(file) : undefined;
      const r = await fetch("/api/customer/offers", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
          ...(file ? { "x-hotel-photo": "1" } : {}),
        },
        body: JSON.stringify({ ...scope, action: "showcase", command: { ...command, picture } }),
      });
      if (!r.ok) throw Error();
      set(model.parse(await r.json()));
      if ("op" in command && command.op !== "read") msg(t("تم تحديث البيانات", "Updated"));
    } catch {
      msg(
        t(
          "تعذر التنفيذ. راجع الصلاحية والبيانات ووقت انتهاء العرض.",
          "Check access, inputs and offer expiry.",
        ),
      );
    } finally {
      lock(false);
    }
  }
  return (
    <details
      className="rounded-2xl border p-4"
      onToggle={(e) => {
        if (e.currentTarget.open) void run({ op: "read" });
      }}
    >
      <summary className="cursor-pointer py-2 text-lg font-bold">
        {t("صفحة الفندق والحملات ونتائج العروض", "Hotel page, campaigns and results")}
      </summary>
      <p role="status">{busy ? "…" : note}</p>
      <fieldset disabled={busy} className="grid gap-4">
        <Button variant="outline" onClick={() => void run({ op: "read" })}>
          {t("تحديث", "Refresh")}
        </Button>
        {data && (
          <>
            <ZoneEditor
              key={scope.propertyId + data.zoneRevision}
              ar={ar}
              zones={data.zones}
              revision={data.zoneRevision}
              save={(command) => void run(command)}
            />
            <form
              className="grid gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                void run({ op: "save", ...Object.fromEntries(new FormData(e.currentTarget)) });
              }}
            >
              <label>
                {t("نبذة عن الفندق", "About the hotel")}
                <textarea
                  className="block w-full rounded-xl border p-3"
                  name="description"
                  defaultValue={data.description ?? ""}
                  maxLength={800}
                />
              </label>
              <label>
                {t("المرافق والخدمات", "Facilities and amenities")}
                <Input name="facilities" defaultValue={data.facilities ?? ""} maxLength={400} />
              </label>
              <Button>{t("حفظ الصفحة", "Save page")}</Button>
            </form>
            <Gallery images={data.photos} ar={ar} />
            {data.photos.map((i) => (
              <div key={i.id} className="flex justify-between gap-2">
                {i.caption}
                <Button
                  variant="outline"
                  onClick={() => {
                    if (confirm(t("حذف الصورة؟", "Delete image?")))
                      void run({ op: "remove", photo: i.id });
                  }}
                >
                  {t("حذف", "Delete")}
                </Button>
              </div>
            ))}
            {data.photos.length < 10 && (
              <form
                className="grid gap-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  void run({ op: "photo", caption: f.get("caption") }, f.get("file") as File);
                }}
              >
                <label>
                  {t("صورة الفندق أو الغرفة · حتى 8 ميجابايت", "Hotel or room image · up to 8 MB")}
                  <Input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    name="file"
                    required
                  />
                </label>
                <label>
                  {t("وصف الصورة أو نوع الغرفة", "Image description or room type")}
                  <Input name="caption" required maxLength={100} />
                </label>
                <Button>{t("نشر الصورة", "Publish photo")}</Button>
              </form>
            )}
            <h3 className="text-lg font-bold">{t("نتائج آخر ١٠٠ عرض", "Latest 100 offers")}</h3>
            <p>
              {t(
                "المشاهدات تحسب كل نزيل مسجل مرة عند فتح صفحة الفندق. صافي التحصيل يشمل كل مدفوعات الحجز بعد الاستردادات.",
                "Unique signed-in viewers on hotel page open. Net collections include all booking payments less refunds.",
              )}
            </p>
            {!data.stats.length && <p>{t("لم تُنشر عروض بعد", "No published offers yet")}</p>}
            {data.stats.map((o) => (
              <article key={o.id} className="grid gap-3 rounded-xl border p-4">
                <strong>{o.title}</strong>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    [t("مشاهدون", "Viewers"), o.visitors],
                    [t("حجوزات مؤكدة", "Confirmed bookings"), o.bookings],
                    [
                      t("صافي التحصيل", "Net collections"),
                      formatMinorUnits(o.net, o.currency, ar ? "ar" : "en"),
                    ],
                    [t("إشعارات قبلها المزود", "Provider accepted"), o.accepted],
                  ].map(([name, n]) => (
                    <div className="rounded-xl bg-muted p-3" key={name}>
                      {name}
                      <b className="block">{n}</b>
                    </div>
                  ))}
                </div>
                {o.scheduled && !o.cancelled && (
                  <>
                    <p>
                      {t("موعد الحملة", "Campaign time")} ·{" "}
                      {new Date(o.scheduled).toLocaleString(ar ? "ar" : "en")} ·{" "}
                      {o.favorites
                        ? t("المفضلة", "Favorites")
                        : t("كل المشتركين", "All subscribers")}
                    </p>
                    <Button
                      variant="outline"
                      onClick={() => void run({ op: "cancel", offerId: o.id })}
                    >
                      {t("إيقاف الإرسال المتبقي", "Stop remaining sends")}
                    </Button>
                  </>
                )}
                {!o.withdrawn &&
                  Date.parse(o.ends) > Date.now() &&
                  (!o.scheduled || Date.parse(o.scheduled) > Date.now()) && (
                    <form
                      className="grid gap-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const f = new FormData(e.currentTarget);
                        if (confirm(t("جدولة إشعار العرض للمشتركين؟", "Schedule this campaign?")))
                          void run({
                            op: "schedule",
                            offerId: o.id,
                            sendAt: new Date(String(f.get("time"))).toISOString(),
                            favoritesOnly: f.has("favorites"),
                          });
                      }}
                    >
                      <label>
                        {t(
                          "وقت جهازك · قبل انتهاء العرض بـ ١٥ دقيقة على الأقل",
                          "Local time · at least 15 minutes before expiry",
                        )}
                        <Input type="datetime-local" name="time" required />
                      </label>
                      <label>
                        <input name="favorites" type="checkbox" defaultChecked />{" "}
                        {t("فقط لمن حفظوا الفندق", "Only guests who saved this hotel")}
                      </label>
                      <Button>{t("جدولة الإشعار", "Schedule alert")}</Button>
                    </form>
                  )}
              </article>
            ))}
          </>
        )}
      </fieldset>
    </details>
  );
}
