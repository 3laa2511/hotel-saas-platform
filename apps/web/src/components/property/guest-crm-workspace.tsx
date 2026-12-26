import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  AlertCircle, Archive, ArrowLeftRight, Building2, CheckCircle2,
  History, Link2, Mail, Phone, Plus, RefreshCw, Search, ShieldCheck,
  UserRound, UserRoundPlus, Users, X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  GuestCrmError,
  guestCrmRequest,
  type GuestCrmCommand,
  type GuestCrmDetail,
  type GuestCrmProfile,
  type GuestCrmScope,
  type GuestCrmWriteResult,
} from "@/services/guest-crm";

const panel = "rounded-2xl border border-border/80 bg-card shadow-sm";
const field = "h-10 w-full min-w-0 rounded-lg border border-input bg-background px-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15";
const label = "grid min-w-0 gap-1.5 text-xs font-medium text-muted-foreground";

type Props = {
  token: string | null;
  scope: GuestCrmScope;
  ar: boolean;
  onExpired: () => void;
};
type PotentialMatch = Extract<GuestCrmWriteResult, { status: "review_required" }>["potentialMatches"][number];
type GuestRelationshipRole = "reservationHolder" | "leadGuest" | "occupant" | "payer" | "invoiceRecipient" | "authorizedRepresentative";

function messageFor(error: unknown, ar: boolean) {
  if (error instanceof GuestCrmError) {
    if (error.code === "expired") return ar ? "انتهت الجلسة. سجّل الدخول مرة أخرى." : "Your session expired. Sign in again.";
    if (error.code === "denied") return ar ? "هذا الحساب لا يملك صلاحية إدارة ملفات النزلاء في هذا الفندق." : "This account cannot manage guest profiles for this property.";
    if (error.code === "conflict") return ar ? "تعارضت العملية مع تغيير آخر. حدّث البيانات وحاول مجددًا." : "The operation conflicted with another change. Refresh and retry.";
    if (error.code === "invalid") return ar ? "راجع البيانات المدخلة." : "Check the information you entered.";
  }
  return ar ? "تعذر الاتصال بسجل النزلاء. حاول مرة أخرى." : "Guest records are unavailable. Please retry.";
}
function dateLabel(value: string, ar: boolean) {
  try { return new Intl.DateTimeFormat(ar ? "ar-EG" : "en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value)); }
  catch { return value; }
}
function newRequestId() { return crypto.randomUUID(); }
function ActionNote({ children, danger = false }: { children: ReactNode; danger?: boolean }) {
  return <p role="status" className={"rounded-xl border p-3 text-xs leading-5 " + (danger ? "border-destructive/30 bg-destructive/5 text-destructive" : "border-primary/20 bg-primary/5 text-muted-foreground")}>{children}</p>;
}

export function GuestCrmWorkspace({ token, scope, ar, onExpired }: Props) {
  const [profiles, setProfiles] = useState<GuestCrmProfile[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const pageSize = 50;
  const [selectedId, setSelectedId] = useState("");
  const [detail, setDetail] = useState<GuestCrmDetail | null>(null);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [createName, setCreateName] = useState("");
  const [createEmail, setCreateEmail] = useState("");
  const [createPhone, setCreatePhone] = useState("");
  const [createLanguage, setCreateLanguage] = useState<"ar" | "en" | "fr">("ar");
  const [potentialMatches, setPotentialMatches] = useState<PotentialMatch[]>([]);
  const [matchReviewReason, setMatchReviewReason] = useState("");
  const [editName, setEditName] = useState("");
  const [editLanguage, setEditLanguage] = useState<"ar" | "en" | "fr">("ar");
  const [contactKind, setContactKind] = useState<"email" | "phone">("phone");
  const [contactValue, setContactValue] = useState("");
  const [reservationId, setReservationId] = useState("");
  const [relationshipRole, setRelationshipRole] = useState<GuestRelationshipRole>("leadGuest");
  const [consentContact, setConsentContact] = useState("");
  const [consentChannel, setConsentChannel] = useState<"email" | "sms" | "whatsapp">("email");
  const [consentSource, setConsentSource] = useState("");
  const [consentReference, setConsentReference] = useState("");
  const [mergeTarget, setMergeTarget] = useState("");
  const [mergeReason, setMergeReason] = useState("");
  const [archiveReason, setArchiveReason] = useState("");
  const [retireContactId, setRetireContactId] = useState("");

  const run = useCallback(async (command: GuestCrmCommand) => {
    try {
      if (!token) throw new GuestCrmError("expired");
      return await guestCrmRequest(token, scope, command);
    } catch (e) {
      const msg = messageFor(e, ar);
      setError(msg);
      if (e instanceof GuestCrmError && e.code === "expired") onExpired();
      throw e;
    }
  }, [token, scope.companyId, scope.propertyId, ar, onExpired]);

  const loadProfiles = useCallback(async (nextOffset = 0, append = false) => {
    setLoading(true);
    setError("");
    try {
      const result = await run({ action: "search", query, limit: pageSize, offset: nextOffset });
      if (!("items" in result)) throw new Error("invalid_guest_list");
      setProfiles(current => append ? [...current, ...result.items] : result.items);
      setTotal(result.total);
      setOffset(nextOffset);
      if (!result.items.length && !append) setSelectedId("");
      else if (!append && (!selectedId || !result.items.some(row => row.id === selectedId))) setSelectedId(result.items[0]!.id);
    } catch {
      // The request boundary already supplies the user-facing error.
    } finally {
      setLoading(false);
    }
  }, [run, query, selectedId]);

  useEffect(() => {
    if (!token) { setLoading(false); return; }
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void (async () => {
        setLoading(true);
        try {
          const result = await guestCrmRequest(token, scope, { action: "search", query, limit: pageSize, offset: 0 }, controller.signal);
          if (controller.signal.aborted || !("items" in result)) return;
          setProfiles(result.items);
          setTotal(result.total);
          setOffset(0);
          if (!result.items.length) setSelectedId("");
          else if (!selectedId || !result.items.some(row => row.id === selectedId)) setSelectedId(result.items[0]!.id);
          setError("");
        } catch (e) {
          if (!controller.signal.aborted) {
            setError(messageFor(e, ar));
            if (e instanceof GuestCrmError && e.code === "expired") onExpired();
          }
        } finally {
          if (!controller.signal.aborted) setLoading(false);
        }
      })();
    }, 220);
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [token, scope.companyId, scope.propertyId, query, ar, onExpired]);

  useEffect(() => {
    if (!token || !selectedId) { setDetail(null); setDetailLoading(false); return; }
    const controller = new AbortController();
    setDetailLoading(true);
    void guestCrmRequest(token, scope, { action: "get", profileId: selectedId }, controller.signal)
      .then(result => { if (!controller.signal.aborted && !("items" in result) && !("status" in result)) setDetail(result); })
      .catch(e => {
        if (controller.signal.aborted) return;
        setError(messageFor(e, ar));
        if (e instanceof GuestCrmError && e.code === "expired") onExpired();
      })
      .finally(() => { if (!controller.signal.aborted) setDetailLoading(false); });
    return () => controller.abort();
  }, [token, scope.companyId, scope.propertyId, selectedId, ar, onExpired]);

  useEffect(() => {
    if (!detail) return;
    setEditName(detail.displayName);
    setEditLanguage(detail.preferredLanguage);
    const preferred = detail.contacts.find(c => c.isPrimary) ?? detail.contacts[0];
    setConsentContact(preferred?.id ?? "");
    setConsentChannel(preferred?.kind === "email" ? "email" : "sms");
  }, [detail]);

  const reservationCount = useMemo(() => profiles.reduce((sum, row) => sum + row.reservationCount, 0), [profiles]);
  const contactForChannel = detail?.contacts.find(c => c.id === consentContact);
  const canSubmitConsent = !!contactForChannel &&
    ((consentChannel === "email" && contactForChannel.kind === "email") ||
     (consentChannel !== "email" && contactForChannel.kind === "phone")) && consentSource.trim().length >= 3;

  async function refreshSelected() {
    await loadProfiles(offset, false);
  }
  async function mutate(command: GuestCrmCommand, success: string) {
    if (busy) return false;
    setBusy(true); setNotice(""); setError("");
    try {
      await run(command);
      setNotice(success);
      await loadProfiles(offset, false);
      if (command.action === "merge") {
        setSelectedId(command.targetProfileId);
      } else if (command.action === "archive") {
        setSelectedId("");
        setDetail(null);
      } else if (selectedId) {
        try {
          const fresh = await run({ action: "get", profileId: selectedId });
          if (!("items" in fresh) && !("status" in fresh)) setDetail(fresh);
        } catch {
          // A list refresh may have made the selected profile unavailable; keep the write receipt.
        }
      }
      return true;
    } catch {
      return false;
    } finally { setBusy(false); }
  }

  async function createProfile(confirmDistinct = false) {
    if (!createName.trim() || (!createEmail.trim() && !createPhone.trim())) {
      setError(ar ? "أدخل اسم النزيل وبريدًا أو رقم هاتف واحدًا على الأقل." : "Enter a name and at least one email address or phone number.");
      return;
    }
    if (confirmDistinct && matchReviewReason.trim().length < 8) {
      setError(ar ? "اكتب سبب تأكيد أن الملف يعود لشخص مختلف." : "Explain why this is a different person.");
      return;
    }
    setBusy(true); setError(""); setNotice("");
    try {
      const result = await run({
        action: "create", requestId: newRequestId(), displayName: createName.trim(), preferredLanguage: createLanguage,
        ...(createEmail.trim() ? { email: createEmail.trim() } : {}),
        ...(createPhone.trim() ? { phone: createPhone.trim() } : {}),
        ...(confirmDistinct ? { confirmDistinct: true, matchReviewReason: matchReviewReason.trim() } : {}),
      });
      if (!("status" in result)) throw new Error("invalid_create_receipt");
      if (result.status === "review_required") {
        setPotentialMatches(result.potentialMatches);
        setNotice(ar ? "وجدنا ملفات قد تتطابق. راجعها قبل إنشاء ملف مستقل." : "Potential matches found. Review them before creating a separate profile.");
        return;
      }
      if (result.status !== "created") throw new Error("invalid_create_receipt");
      setPotentialMatches([]);
      setCreateName(""); setCreateEmail(""); setCreatePhone(""); setMatchReviewReason("");
      setCreateOpen(false);
      setNotice(ar ? "تم إنشاء ملف النزيل وحفظه." : "Guest profile created and saved.");
      setQuery("");
      setSelectedId(result.profileId);
      await loadProfiles(0, false);
      setSelectedId(result.profileId);
    } catch {
      // User-facing error is set by run().
    } finally { setBusy(false); }
  }

  if (!token) return <div className={panel + " p-6"}><ActionNote danger>{ar ? "يلزم تسجيل الدخول إلى بوابة الإدارة لاستخدام سجل النزلاء." : "Sign in to the management portal to use the guest register."}</ActionNote></div>;

  return (
    <div className="min-w-0 space-y-5" data-testid="guest-crm-workspace">
      <section className="relative overflow-hidden rounded-3xl border border-[#172f66]/15 bg-gradient-to-br from-[#172f66] via-[#244740] to-[#31574f] p-5 text-white shadow-sm sm:p-7">
        <div className="pointer-events-none absolute -end-12 -top-20 size-64 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -end-2 -top-10 size-40 rounded-full border border-white/10" />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold text-[#f0d9b5]">
              <ShieldCheck size={14} /> Customer 360 · Guest CRM
            </div>
            <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">{ar ? "ملف موحّد لكل نزيل" : "One trusted profile for every guest"}</h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-white/75">
              {ar ? "اجمع بيانات التواصل والحجوزات والموافقات في مكان واحد، مع الحفاظ على الفصل بين النزيل وصاحب الحجز والدافع." : "Bring contacts, reservations and consent history together while keeping the guest, booking holder and payer distinct."}
            </p>
          </div>
          <div className="relative flex flex-wrap gap-2">
            <Button onClick={() => { setCreateOpen(value => !value); setPotentialMatches([]); setError(""); }} className="bg-[#a6e8f5] text-[#172f66] hover:bg-[#f3dfbf]">
              <UserRoundPlus size={16} /> {ar ? "إضافة نزيل" : "Add guest"}
            </Button>
            <Button variant="outline" onClick={() => void refreshSelected()} disabled={loading || busy} className="border-white/30 bg-white/10 text-white hover:bg-white/15">
              <RefreshCw size={15} /> {ar ? "تحديث" : "Refresh"}
            </Button>
          </div>
        </div>
        <div className="relative mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-white/10 p-3 backdrop-blur">
            <p className="text-[11px] text-white/65">{ar ? "ملفات النزلاء" : "Guest profiles"}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{total.toLocaleString(ar ? "ar-EG" : "en")}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/10 p-3 backdrop-blur">
            <p className="text-[11px] text-white/65">{ar ? "روابط الحجوزات" : "Reservation links"}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{reservationCount.toLocaleString(ar ? "ar-EG" : "en")}</p>
          </div>
          <div className="col-span-2 rounded-2xl border border-white/10 bg-white/10 p-3 backdrop-blur sm:col-span-1">
            <p className="text-[11px] text-white/65">{ar ? "نطاق البيانات" : "Data scope"}</p>
            <p className="mt-1 flex items-center gap-2 text-sm font-semibold"><Building2 size={15} /> {ar ? "الشركة والفندق المحدد" : "Company · selected property"}</p>
          </div>
        </div>
      </section>

      {error && <ActionNote danger>{error}</ActionNote>}
      {notice && <ActionNote>{notice}</ActionNote>}

      {createOpen && (
        <section className={panel + " space-y-4 p-4 sm:p-5"}>
          <div className="flex items-center justify-between gap-3">
            <div><h3 className="font-semibold">{ar ? "إنشاء ملف نزيل" : "Create guest profile"}</h3><p className="mt-1 text-xs text-muted-foreground">{ar ? "لن تُنشأ حسابات دخول تلقائيًا، ولا تُسجّل موافقة تسويقية ضمنيًا." : "No login account is created and no marketing consent is implied."}</p></div>
            <button type="button" onClick={() => setCreateOpen(false)} aria-label={ar ? "إغلاق" : "Close"} className="rounded-lg p-2 text-muted-foreground hover:bg-muted"><X size={17}/></button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className={label + " sm:col-span-2"}>{ar ? "اسم النزيل *" : "Guest name *"}<Input value={createName} onChange={e => setCreateName(e.target.value)} maxLength={200} placeholder={ar ? "الاسم كما يفضّل ظهوره" : "Preferred display name"}/></label>
            <label className={label}>{ar ? "البريد الإلكتروني" : "Email"}<Input type="email" value={createEmail} onChange={e => setCreateEmail(e.target.value)} maxLength={320} placeholder="name@example.com"/></label>
            <label className={label}>{ar ? "رقم الهاتف" : "Phone"}<Input type="tel" value={createPhone} onChange={e => setCreatePhone(e.target.value)} maxLength={80} placeholder="+966…"/></label>
            <label className={label}>{ar ? "اللغة المفضلة" : "Preferred language"}<select className={field} value={createLanguage} onChange={e => setCreateLanguage(e.target.value as "ar" | "en" | "fr")}><option value="ar">العربية / Arabic</option><option value="en">English</option><option value="fr">Français</option></select></label>
          </div>
          {potentialMatches.length > 0 && (
            <div className="rounded-xl border border-amber-500/35 bg-amber-500/5 p-3">
              <div className="flex items-center gap-2 text-sm font-semibold"><AlertCircle size={16} className="text-amber-600"/>{ar ? "ملفات قد تخص النزيل نفسه" : "Potentially matching profiles"}</div>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">{ar ? "التطابق ليس إثباتًا للهوية. اختر ملفًا موجودًا أو أكد أنه شخص مختلف مع توضيح السبب." : "A match is not proof of identity. Reuse an existing profile or confirm this is a different person with a reason."}</p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {potentialMatches.map(match => <div key={match.profileId} className="rounded-lg border bg-background p-3 text-xs"><p className="font-semibold">{match.displayName}</p><p className="mt-1 break-all text-muted-foreground">{match.profileId}</p><p className="mt-1 text-muted-foreground">{match.matchedOn.join(" · ")}</p><Button size="sm" variant="outline" className="mt-2 h-8" onClick={() => { setSelectedId(match.profileId); setCreateOpen(false); setPotentialMatches([]); }}>{ar ? "فتح الملف الموجود" : "Open existing profile"}</Button></div>)}
              </div>
              <label className={label + " mt-3"}>{ar ? "سبب تأكيد أنه شخص مختلف (8 أحرف على الأقل)" : "Why this is a different person (at least 8 characters)"}<Input value={matchReviewReason} onChange={e => setMatchReviewReason(e.target.value)} maxLength={500}/></label>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <Button disabled={busy} onClick={() => void createProfile(potentialMatches.length > 0)}>{busy ? (ar ? "جارٍ الحفظ…" : "Saving…") : potentialMatches.length ? (ar ? "تأكيد إنشاء ملف مستقل" : "Confirm separate profile") : (ar ? "حفظ ملف النزيل" : "Save guest profile")}</Button>
            <Button variant="ghost" onClick={() => { setCreateOpen(false); setPotentialMatches([]); setError(""); }}>{ar ? "إلغاء" : "Cancel"}</Button>
          </div>
        </section>
      )}

      <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(300px,0.82fr)_minmax(0,1.5fr)]">
        <section className={panel + " min-w-0 overflow-hidden"}>
          <div className="border-b p-4">
            <div className="flex items-center justify-between gap-3"><div><h3 className="font-semibold">{ar ? "دليل النزلاء" : "Guest directory"}</h3><p className="mt-1 text-xs text-muted-foreground">{ar ? "بحث بالاسم أو البريد أو الهاتف" : "Search by name, email or phone"}</p></div><Badge variant="outline">{profiles.length} / {total}</Badge></div>
            <label className="relative mt-3 block"><Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-muted-foreground"/><input className={field + " ps-9"} value={query} onChange={e => setQuery(e.target.value)} placeholder={ar ? "ابحث عن نزيل…" : "Search guests…"} aria-label={ar ? "بحث النزلاء" : "Search guests"}/></label>
          </div>
          <div className="max-h-[680px] space-y-1 overflow-y-auto p-2">
            {loading && !profiles.length ? <p className="p-8 text-center text-sm text-muted-foreground">{ar ? "جارٍ تحميل الملفات…" : "Loading profiles…"}</p> :
              profiles.length ? profiles.map(profile => (
                <button type="button" key={profile.id} aria-pressed={selectedId === profile.id} onClick={() => { setSelectedId(profile.id); setError(""); if (window.matchMedia("(max-width: 1279px)").matches) document.getElementById("guest-crm-detail")?.scrollIntoView({block:"start"}); }}
                  className={"w-full rounded-xl border p-3 text-start transition " + (selectedId === profile.id ? "border-primary/40 bg-primary/5 shadow-sm" : "border-transparent hover:border-border hover:bg-muted/50")}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#172f66]/10 text-[#172f66] dark:text-[#a6e8f5]"><UserRound size={18}/></span>
                      <span className="min-w-0"><span className="block truncate text-sm font-semibold">{profile.displayName}</span><span className="mt-1 block text-[11px] text-muted-foreground">{profile.reservationCount} {ar ? "حجوزات مرتبطة" : "linked reservations"}</span></span>
                    </div>
                    <Badge variant="outline" className="shrink-0 text-[10px]">{profile.preferredLanguage.toUpperCase()}</Badge>
                  </div>
                  <div className="mt-3 flex min-w-0 flex-wrap gap-x-3 gap-y-1 ps-[52px] text-[11px] text-muted-foreground">
                    {profile.contacts.slice(0,2).map(item => <span key={item.id} className="inline-flex min-w-0 items-center gap-1"><span>{item.kind === "email" ? <Mail size={11}/> : <Phone size={11}/>}</span><span className="max-w-[180px] truncate">{item.value}</span></span>)}
                    {!profile.contacts.length && <span>{ar ? "لا توجد وسيلة تواصل" : "No contact details"}</span>}
                  </div>
                </button>
              )) : <div className="px-4 py-12 text-center"><Users className="mx-auto size-8 text-muted-foreground"/><p className="mt-2 text-sm font-semibold">{ar ? "لا توجد ملفات مطابقة" : "No matching profiles"}</p><p className="mt-1 text-xs text-muted-foreground">{ar ? "ابدأ بإنشاء ملف نزيل جديد." : "Create a new guest profile to get started."}</p></div>}
          </div>
          {profiles.length < total && <div className="border-t p-3"><Button variant="outline" className="w-full" disabled={loading} onClick={() => void loadProfiles(offset + pageSize, true)}>{ar ? "تحميل المزيد" : "Load more"}</Button></div>}
        </section>

        <section id="guest-crm-detail" className={panel + " min-w-0 overflow-hidden scroll-mt-6"}>
          {!selectedId ? (
            <div className="flex min-h-[420px] flex-col items-center justify-center p-6 text-center"><Users className="size-10 text-muted-foreground"/><h3 className="mt-3 font-semibold">{ar ? "اختر ملف نزيل" : "Select a guest profile"}</h3><p className="mt-1 max-w-sm text-sm text-muted-foreground">{ar ? "ستظهر هنا بيانات التواصل والحجوزات وسجل الموافقات والتغييرات." : "Contacts, reservations, consent history and profile activity appear here."}</p></div>
          ) : detailLoading && !detail ? <p className="p-10 text-center text-sm text-muted-foreground">{ar ? "جارٍ تحميل الملف…" : "Loading profile…"}</p> :
          detail ? (
            <div className="min-w-0">
              <div className="border-b p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#172f66] text-[#a6e8f5]"><UserRound size={23}/></span>
                    <div className="min-w-0"><h3 className="break-words text-lg font-bold">{detail.displayName}</h3><p className="mt-1 break-all text-[11px] text-muted-foreground">{detail.id}</p><p className="mt-1 text-[11px] text-muted-foreground">{ar ? "آخر تحديث" : "Updated"} · {dateLabel(detail.updatedAt, ar)}</p></div>
                  </div>
                  <Badge className="bg-emerald-600/10 text-emerald-700 hover:bg-emerald-600/10 dark:text-emerald-300"><CheckCircle2 size={12} className="me-1"/>{ar ? "ملف محفوظ" : "Persisted profile"}</Badge>
                </div>
                <div className="mt-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_160px_auto]">
                  <label className={label}>{ar ? "اسم العرض" : "Display name"}<Input value={editName} onChange={e => setEditName(e.target.value)} maxLength={200}/></label>
                  <label className={label}>{ar ? "اللغة" : "Language"}<select className={field} value={editLanguage} onChange={e => setEditLanguage(e.target.value as "ar" | "en" | "fr")}><option value="ar">العربية</option><option value="en">English</option><option value="fr">Français</option></select></label>
                  <div className="flex items-end"><Button size="sm" disabled={busy || editName.trim() === detail.displayName && editLanguage === detail.preferredLanguage} onClick={() => void mutate({action:"update",requestId:newRequestId(),profileId:detail.id,displayName:editName.trim(),preferredLanguage:editLanguage},ar?"تم تحديث الملف.":"Profile updated.")}>{ar ? "حفظ التعديل" : "Save changes"}</Button></div>
                </div>
              </div>

              <div className="grid gap-4 p-4 sm:p-5">
                <section className="space-y-3">
                  <div className="flex items-center justify-between gap-2"><div><h4 className="text-sm font-semibold">{ar ? "وسائل التواصل" : "Contact methods"}</h4><p className="mt-1 text-xs text-muted-foreground">{ar ? "كل وسيلة محفوظة بصورة مستقلة ويمكن أرشفتها دون حذف سجلها." : "Each contact is independently stored and retired without deleting its history."}</p></div><Badge variant="outline">{detail.contacts.length}</Badge></div>
                  {detail.contacts.length ? <div className="grid gap-2 sm:grid-cols-2">{detail.contacts.map(item => <div key={item.id} className="flex min-w-0 items-center gap-2 rounded-xl border p-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted">{item.kind==="email"?<Mail size={16}/>:<Phone size={16}/>}</span>
                    <div className="min-w-0 flex-1"><p className="break-all text-xs font-semibold">{item.value}</p><p className="mt-1 text-[10px] text-muted-foreground">{item.isPrimary ? (ar?"أساسي":"Primary") : (ar?"إضافي":"Additional")} · {item.verifiedAt ? (ar?"موثّق":"Verified") : (ar?"غير موثّق":"Unverified")}</p></div>
                    {retireContactId===item.id ? <div className="flex gap-1"><Button size="sm" variant="destructive" className="h-8 px-2" disabled={busy} onClick={() => { void mutate({action:"contact_retire",requestId:newRequestId(),profileId:detail.id,contactId:item.id},ar?"تم إيقاف وسيلة التواصل.":"Contact retired."); setRetireContactId(""); }}>{ar?"تأكيد":"Confirm"}</Button><Button size="sm" variant="ghost" className="h-8 px-2" onClick={() => setRetireContactId("")}>{ar?"إلغاء":"Cancel"}</Button></div> : <button className="rounded-lg p-2 text-muted-foreground hover:bg-muted" title={ar?"إيقاف وسيلة التواصل":"Retire contact"} onClick={() => setRetireContactId(item.id)}><Archive size={14}/></button>}
                  </div>)}</div> : <p className="rounded-xl border border-dashed p-4 text-xs text-muted-foreground">{ar?"لا توجد وسائل تواصل مسجلة.":"No contact methods recorded."}</p>}
                  <div className="grid gap-2 sm:grid-cols-[120px_minmax(0,1fr)_auto]">
                    <select className={field} value={contactKind} onChange={e => setContactKind(e.target.value as "email"|"phone")}><option value="phone">{ar?"هاتف":"Phone"}</option><option value="email">Email</option></select>
                    <Input value={contactValue} onChange={e=>setContactValue(e.target.value)} placeholder={contactKind==="email"?"name@example.com":"+966…"} maxLength={320}/>
                    <Button size="sm" disabled={busy||contactValue.trim().length<3} onClick={async()=>{const ok=await mutate({action:"contact_add",requestId:newRequestId(),profileId:detail.id,kind:contactKind,value:contactValue.trim()},ar?"تم حفظ وسيلة التواصل.":"Contact saved.");if(ok)setContactValue("");}}><Plus size={14}/>{ar?"إضافة":"Add"}</Button>
                  </div>
                </section>

                <section className="space-y-3 border-t pt-4">
                  <div className="flex items-center justify-between gap-2"><div><h4 className="text-sm font-semibold">{ar ? "الحجوزات المرتبطة" : "Linked reservations"}</h4><p className="mt-1 text-xs text-muted-foreground">{ar ? "صاحب الحجز والنزيل والدافع أدوار مستقلة." : "Booking holder, guest and payer remain separate roles."}</p></div><Badge variant="outline">{detail.reservations.length}</Badge></div>
                  {detail.reservations.length ? <div className="space-y-2">{detail.reservations.map(row=><div key={row.reservationId+row.role} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3"><div><p className="text-xs font-semibold">{ar?"رقم الحجز":"Reservation"} · <bdi>{row.reservationId}</bdi></p><p className="mt-1 text-[11px] text-muted-foreground">{ar ? "الصفة" : "Role"}: {row.role} · {row.status}</p></div><p className="text-[10px] text-muted-foreground">{dateLabel(row.linkedAt,ar)}</p></div>)}</div> : <p className="rounded-xl border border-dashed p-4 text-xs text-muted-foreground">{ar?"لم يتم ربط حجوزات بهذا الملف بعد.":"No reservations are linked to this profile yet."}</p>}
                  <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_180px_auto]">
                    <Input value={reservationId} onChange={e=>setReservationId(e.target.value)} placeholder={ar?"معرّف الحجز UUID":"Reservation UUID"}/>
                    <select className={field} value={relationshipRole} onChange={e=>setRelationshipRole(e.target.value as typeof relationshipRole)}>
                      <option value="leadGuest">{ar?"النزيل الرئيسي":"Lead guest"}</option><option value="reservationHolder">{ar?"صاحب الحجز":"Reservation holder"}</option><option value="occupant">{ar?"شاغل الوحدة":"Occupant"}</option><option value="payer">{ar?"الدافع":"Payer"}</option><option value="invoiceRecipient">{ar?"مستلم الفاتورة":"Invoice recipient"}</option><option value="authorizedRepresentative">{ar?"ممثل مفوض":"Authorized representative"}</option>
                    </select>
                    <Button size="sm" disabled={busy||!/^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.test(reservationId.trim())} onClick={async()=>{const ok=await mutate({action:"link_reservation",requestId:newRequestId(),profileId:detail.id,reservationId:reservationId.trim(),relationshipRole},ar?"تم ربط الحجز بالملف.":"Reservation linked.");if(ok)setReservationId("");}}><Link2 size={14}/>{ar?"ربط":"Link"}</Button>
                  </div>
                </section>

                <section className="space-y-3 border-t pt-4">
                  <div><h4 className="text-sm font-semibold">{ar ? "موافقات التواصل" : "Communication consent"}</h4><p className="mt-1 text-xs text-muted-foreground">{ar ? "لا توجد موافقة افتراضية. كل قرار يُسجل بتاريخ ومصدر ومستخدم." : "No consent is assumed. Each decision records its time, source and actor."}</p></div>
                  {detail.consents.length > 0 && <div className="space-y-2">{detail.consents.map(item=><div key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3"><div><div className="flex items-center gap-2"><Badge variant={item.granted?"default":"secondary"}>{item.granted?(ar?"موافق":"Opted in"):(ar?"مسحوب":"Opted out")}</Badge><span className="text-xs font-semibold uppercase">{item.channel}</span></div><p className="mt-1 text-[11px] text-muted-foreground">{item.source}</p></div><p className="text-[10px] text-muted-foreground">{dateLabel(item.recordedAt,ar)}</p></div>)}</div>}
                  <div className="grid gap-2 sm:grid-cols-2">
                    <label className={label}>{ar?"وسيلة التواصل":"Contact"}<select className={field} value={consentContact} onChange={e=>setConsentContact(e.target.value)}><option value="">{ar?"اختر وسيلة":"Select contact"}</option>{detail.contacts.map(c=><option key={c.id} value={c.id}>{c.kind} · {c.value}</option>)}</select></label>
                    <label className={label}>{ar?"القناة":"Channel"}<select className={field} value={consentChannel} onChange={e=>setConsentChannel(e.target.value as "email"|"sms"|"whatsapp")}><option value="email">Email</option><option value="sms">SMS</option><option value="whatsapp">WhatsApp</option></select></label>
                    <label className={label}>{ar?"مصدر الموافقة أو السحب":"Consent source"}<Input value={consentSource} onChange={e=>setConsentSource(e.target.value)} placeholder={ar?"نموذج موقع، توقيع، مكتب استقبال…":"Web form, signature, front desk…"} maxLength={200}/></label>
                    <label className={label}>{ar?"مرجع إثبات اختياري":"Optional evidence reference"}<Input value={consentReference} onChange={e=>setConsentReference(e.target.value)} maxLength={200}/></label>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2"><div className="flex gap-2"><Button size="sm" disabled={busy||!canSubmitConsent} onClick={async()=>{const ok=await mutate({action:"consent",requestId:newRequestId(),profileId:detail.id,contactId:consentContact,channel:consentChannel,granted:true,source:consentSource.trim(),...(consentReference.trim()?{sourceReference:consentReference.trim()}:{})},ar?"تم تسجيل الموافقة.":"Consent recorded.");if(ok){setConsentSource("");setConsentReference("");}}}><ShieldCheck size={14}/>{ar?"تسجيل موافقة":"Record opt-in"}</Button><Button size="sm" variant="outline" disabled={busy||!canSubmitConsent} onClick={async()=>{const ok=await mutate({action:"consent",requestId:newRequestId(),profileId:detail.id,contactId:consentContact,channel:consentChannel,granted:false,source:consentSource.trim(),...(consentReference.trim()?{sourceReference:consentReference.trim()}:{})},ar?"تم تسجيل سحب الموافقة.":"Opt-out recorded.");if(ok){setConsentSource("");setConsentReference("");}}}>{ar?"سحب الموافقة":"Record opt-out"}</Button></div></div>
                </section>

                <section className="space-y-3 border-t pt-4">
                  <div className="flex items-center gap-2"><History size={16}/><h4 className="text-sm font-semibold">{ar?"سجل دمج الملفات":"Merge history"}</h4></div>
                  {detail.mergeHistory.length ? detail.mergeHistory.map((row,i)=><div key={row.sourceProfileId+i} className="rounded-xl border p-3 text-xs"><p className="font-semibold">{row.sourceProfileId} → {row.targetProfileId}</p><p className="mt-1 text-muted-foreground">{row.reason}</p><p className="mt-1 text-[10px] text-muted-foreground">{dateLabel(row.mergedAt,ar)} · {row.mergedBy}</p></div>) : <p className="text-xs text-muted-foreground">{ar?"لا توجد عمليات دمج سابقة.":"No previous merge operations."}</p>}
                  <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
                    <select className={field} value={mergeTarget} onChange={e=>setMergeTarget(e.target.value)}><option value="">{ar?"الملف الرئيسي المستهدف":"Target profile"}</option>{profiles.filter(p=>p.id!==detail.id).map(p=><option key={p.id} value={p.id}>{p.displayName} · {p.id.slice(0,8)}</option>)}</select>
                    <Input value={mergeReason} onChange={e=>setMergeReason(e.target.value)} placeholder={ar?"سبب الدمج (8 أحرف على الأقل)":"Merge reason (8+ characters)"} maxLength={500}/>
                    <Button size="sm" variant="outline" disabled={busy||!mergeTarget||mergeReason.trim().length<8} onClick={async()=>{const ok=await mutate({action:"merge",requestId:newRequestId(),sourceProfileId:detail.id,targetProfileId:mergeTarget,reason:mergeReason.trim()},ar?"تم دمج الملفين مع حفظ سجل التدقيق.":"Profiles merged with audit history preserved.");if(ok){setMergeTarget("");setMergeReason("");setSelectedId(mergeTarget);}}}><ArrowLeftRight size={14}/>{ar?"دمج":"Merge"}</Button>
                  </div>
                </section>

                <section className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                  <p className="max-w-lg text-[11px] leading-5 text-muted-foreground">{ar ? "الأرشفة تخفي الملف من البحث ولا تحذف سجل الحجوزات أو الموافقات أو التدقيق." : "Archiving removes this profile from search without deleting reservation, consent or audit history."}</p>
                  <div className="flex flex-wrap gap-2">
                    <Input className="h-9 w-48" value={archiveReason} onChange={e=>setArchiveReason(e.target.value)} maxLength={300} placeholder={ar?"سبب الأرشفة":"Archive reason"}/>
                    <Button size="sm" variant="destructive" disabled={busy||archiveReason.trim().length<8} onClick={async()=>{const ok=await mutate({action:"archive",requestId:newRequestId(),profileId:detail.id,reason:archiveReason.trim()},ar?"تمت أرشفة ملف النزيل.":"Guest profile archived.");if(ok){setArchiveReason("");setSelectedId("");}}}><Archive size={14}/>{ar?"أرشفة الملف":"Archive profile"}</Button>
                  </div>
                </section>
              </div>
            </div>
          ) : <div className="p-6"><ActionNote danger>{ar ? "تعذر تحميل تفاصيل النزيل." : "Could not load guest details."}</ActionNote></div>}
        </section>
      </div>
      <p className="flex items-start gap-2 rounded-xl border border-border/70 bg-muted/25 p-3 text-[11px] leading-5 text-muted-foreground"><ShieldCheck size={14} className="mt-0.5 shrink-0"/>{ar ? "بيانات النزيل منفصلة عن حساب الدخول والدافع. لا تدخل أرقام هوية أو جوازات سفر أو بيانات بطاقات الدفع أو معلومات طبية في هذا السجل." : "Guest identity is separate from login accounts and payers. Do not enter identity/passport numbers, payment-card data or medical information here."}</p>
    </div>
  );
}
