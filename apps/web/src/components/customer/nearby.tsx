import { useEffect, useState, useRef } from "react";
import { MapPin, Navigation } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { nearby, type Zone, type HotelArea } from "@/lib/nearby";

export function ZoneEditor({
  zones,
  revision,
  save,
  ar,
}: {
  zones: Zone[];
  revision: number;
  save: (command: object) => void;
  ar: boolean;
}) {
  const t = (a: string, b: string) => (ar ? a : b);
  const [size, resize] = useState(zones.length);
  return (
    <details className="space-y-3 rounded-2xl border bg-muted/30 p-4">
      <summary className="cursor-pointer font-bold">
        {t("نطاقات تنبيهات الوصول", "Arrival alert areas")} · {zones.length}/3
      </summary>
      <p className="text-sm">
        {t(
          "حدّد مركزًا عامًا للمدينة أو الفندق. كل نطاق دائرة تقريبية تظهر بياناتها للزوار. لا تدخل عنوانًا خاصًا. يشمل التنبيه العروض السارية فقط.",
          "Use public city or hotel coordinates. Circular areas are approximate and publicly visible. Do not enter private addresses. Only active deals qualify.",
        )}
      </p>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const next = Array.from({ length: size }, (_, i) => ({
            name: String(f.get("area" + i)).trim(),
            lat: Number(f.get("lat" + i)),
            lng: Number(f.get("lng" + i)),
            km: Number(f.get("km" + i)),
            remove: f.has("remove" + i),
          }))
            .filter((x) => !x.remove)
            .map((x) => ({ name: x.name, lat: x.lat, lng: x.lng, km: x.km }));
          if (
            confirm(
              next.length
                ? t("نشر نطاقات الوصول لهذا الفندق؟", "Publish areas for this hotel?")
                : t("إيقاف تنبيهات الوصول لهذا الفندق؟", "Disable arrival alerts for this hotel?"),
            )
          )
            save({ op: "zones", revision, zones: next });
        }}
      >
        {Array.from({ length: size }, (_, i) => (
          <fieldset
            key={i}
            className="grid min-w-0 gap-3 rounded-xl bg-card border p-3 sm:grid-cols-2"
          >
            <label>
              {t("اسم المنطقة", "Area name")}
              <Input
                name={"area" + i}
                required
                maxLength={60}
                pattern=".*\S.*"
                defaultValue={zones[i]?.name}
              />
            </label>
            {(["lat", "lng", "km"] as const).map((k) => (
              <label key={k}>
                {k === "lat"
                  ? t("خط العرض", "Latitude")
                  : k === "lng"
                    ? t("خط الطول", "Longitude")
                    : t("نصف القطر بالكيلومتر (١–١٥٠)", "Radius in km (1–150)")}
                <Input
                  required
                  type="number"
                  dir="ltr"
                  name={k + i}
                  step="any"
                  min={k === "km" ? 1 : k === "lat" ? -90 : -180}
                  max={k === "km" ? 150 : k === "lat" ? 90 : 180}
                  defaultValue={zones[i]?.[k]}
                />
              </label>
            ))}
            {zones[i] && (
              <label>
                <input type="checkbox" name={"remove" + i} />{" "}
                {t("إزالة عند الحفظ", "Remove on save")}
              </label>
            )}
          </fieldset>
        ))}
        <div className="flex flex-wrap gap-2">
          {size < 3 && (
            <Button type="button" variant="outline" onClick={() => resize(size + 1)}>
              {t("إضافة نطاق", "Add area")}
            </Button>
          )}
          {size > zones.length && (
            <Button type="button" variant="outline" onClick={() => resize(size - 1)}>
              {t("تراجع", "Undo")}
            </Button>
          )}
          {!!size && <Button type="submit">{t("حفظ النطاقات", "Save areas")}</Button>}
        </div>
      </form>
    </details>
  );
}

type Props = {
  ar: boolean;
  hotels: HotelArea[];
  saved: string[];
  verify: () => Promise<boolean>;
  visible: boolean;
};
export function NearbyAlerts({ ar, hotels, saved, verify, visible }: Props) {
  const t = (a: string, b: string) => (ar ? a : b);
  const [on, toggle] = useState(false),
    [status, set] = useState(""),
    [device, notify] = useState(false);
  const [hit, show] = useState<{ id: string; area: string; offer: string }>();
  const seen = useRef(new Set<string>()),
    last = useRef(0);
  const available = hotels.some((h) => h.zones.length && h.deals.length);
  const active = hotels.find((h) => h.propertyId === hit?.id);
  const deal = active?.deals.find((d) => d.id === hit?.offer && Date.parse(d.ends) > Date.now());
  const href = active
    ? "/book?" +
      new URLSearchParams({ hotel: active.propertyId, group: active.companyId }).toString()
    : "";
  useEffect(() => {
    if (!on || !available) return;
    let watch: number | undefined,
      version = 0;
    function stop() {
      version++;
      if (watch !== undefined) navigator.geolocation.clearWatch(watch);
      watch = undefined;
    }
    async function start() {
      stop();
      if (document.visibilityState !== "visible") return;
      const current = version;
      set("checking");
      try {
        if (!(await verify())) throw Error();
        if (current !== version || document.hidden) return;
        const registration =
          device && "serviceWorker" in navigator
            ? await navigator.serviceWorker.getRegistration("/book")
            : undefined;
        if (current !== version || document.hidden) return;
        watch = navigator.geolocation.watchPosition(
          (pos) => {
            if (current !== version || document.hidden || Date.now() - pos.timestamp > 120000)
              return;
            if (pos.coords.accuracy > 5000) {
              set("coarse");
              return;
            }
            const match = nearby(hotels, pos.coords, saved, Date.now());
            set("watching");
            if (
              !match ||
              seen.current.has(match.hotel.propertyId) ||
              Date.now() - last.current < 1800000
            )
              return;
            const { hotel, deal, area } = match;
            last.current = Date.now();
            seen.current.add(hotel.propertyId);
            show({ id: hotel.propertyId, area, offer: deal.id });
            if (
              device &&
              typeof Notification !== "undefined" &&
              Notification.permission === "granted"
            ) {
              const title = hotel.name,
                options = {
                  body: deal.title,
                  tag: "stay-nearby",
                  data: { hotel: hotel.propertyId, group: hotel.companyId },
                };
              if (
                registration?.active &&
                new URL(registration.active.scriptURL).pathname === "/hotel-push-sw.js"
              ) {
                void registration.showNotification(title, options).catch(() => {
                  if (current === version) set("fallback");
                });
              } else
                try {
                  const n = new Notification(title, options);
                  n.onclick = () => {
                    window.focus();
                    location.assign("/book?" + new URLSearchParams(options.data).toString());
                    n.close();
                  };
                } catch {
                  set("fallback");
                }
            }
          },
          (err) => {
            if (current !== version) return;
            set(err.code === 1 ? "denied" : "unavailable");
            if (err.code === 1) {
              stop();
              toggle(false);
            }
          },
          { enableHighAccuracy: false, maximumAge: 60000, timeout: 20000 },
        );
      } catch {
        if (current === version) {
          set("verify");
          toggle(false);
        }
      }
    }
    void start();
    document.addEventListener("visibilitychange", start);
    window.addEventListener("pagehide", stop);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", start);
      window.removeEventListener("pagehide", stop);
    };
  }, [on, available, hotels, saved, device, verify]);
  if (!visible && !on) return null;
  const messages: Record<string, string> = {
    checking: t("جارٍ التحقق من الإذن والموقع…", "Checking permission and location…"),
    denied: t(
      "إذن الموقع مرفوض. غيّره من إعدادات المتصفح ثم أعد المحاولة.",
      "Location denied. Change browser permissions and retry.",
    ),
    unavailable: t(
      "الموقع غير متاح حاليًا. تحقق من إعدادات الجهاز.",
      "Location unavailable. Check your device settings.",
    ),
    verify: t(
      "تعذر تأكيد اشتراك العروض. أعد فتح التنبيهات.",
      "Could not confirm offer consent. Reopen alerts.",
    ),
    coarse: t("دقة الموقع غير كافية لتحديد النطاق.", "Location too imprecise to match an area."),
    watching: t("تنبيهات القرب مفعّلة لهذه الجلسة", "Nearby alerts active this session"),
    fallback: t(
      "تعذّر إشعار الجهاز. التنبيه متاح هنا.",
      "Device notification unavailable. Alert shown here.",
    ),
  };
  return (
    <section className="rounded-2xl border border-teal-700/40 bg-card p-4 space-y-3">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <strong className="flex items-center gap-2">
          <MapPin className="text-teal-600" size={20} />
          {t("عروض قريبة منك", "Deals near you")}
        </strong>
        {(available || on) && (
          <Button
            type="button"
            variant={on ? "outline" : "default"}
            aria-pressed={on}
            onClick={() => {
              if (on) {
                toggle(false);
                notify(false);
                set("");
                show(undefined);
              } else if (!navigator.geolocation) set("unavailable");
              else toggle(true);
            }}
          >
            {on ? t("إيقاف الموقع", "Stop location") : t("فعّل لهذه الجلسة", "Enable this session")}
          </Button>
        )}
      </div>
      {visible && (
        <p className="text-sm leading-6">
          {t(
            "بإذنك، يقارن جهازك موقعك بنطاقات العروض أثناء ظهور البوابة فقط. لا نرسل إحداثياتك ولا نحفظها. تنبيه واحد لكل فندق في الجلسة، وبفاصل ٣٠ دقيقة على الأقل.",
            "With your permission, your device compares your position with deal areas while the portal is visible. We never send or store your coordinates. Once per hotel per session, at least 30 minutes apart.",
          )}
        </p>
      )}
      <p role="status" className="text-sm">
        {!available
          ? t("لا توجد عروض بنطاق وصول حاليًا.", "No location-enabled offers right now.")
          : messages[status]}
      </p>
      {on && visible && (
        <Button
          variant="outline"
          type="button"
          onClick={async () => {
            if (device) {
              notify(false);
              return;
            }
            try {
              if ((await Notification.requestPermission()) === "granted") notify(true);
              else set("fallback");
            } catch {
              set("fallback");
            }
          }}
        >
          {device
            ? t("إيقاف إشعار الجهاز للقرب", "Disable nearby device alerts")
            : t("تنبيه على الجهاز أيضًا", "Also alert on device")}
        </Button>
      )}
      {on && active && deal && (
        <div role="status" className="rounded-xl bg-teal-50 p-4 text-teal-950 space-y-2">
          <strong>
            {t("أهلًا بك في نطاق", "Welcome to the area of")} {hit?.area}
          </strong>
          <p>
            {active.name} · {deal.title}
          </p>
          <a
            className="inline-flex gap-2 items-center font-bold underline"
            href={href}
            onClick={(e) => {
              e.preventDefault();
              history.pushState(history.state, "", href);
              window.dispatchEvent(new PopStateEvent("popstate"));
              window.dispatchEvent(new Event("hashchange"));
              window.scrollTo({ top: 0 });
            }}
          >
            <Navigation size={16} />
            {t("عرض الفندق والحجز", "View hotel and book")}
          </a>
        </div>
      )}
    </section>
  );
}
