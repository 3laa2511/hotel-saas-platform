import { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Clock, QrCode, Users } from 'lucide-react';
import { UI, labelFor } from '../i18n/translations';
import { api, type AvailabilityResult } from '../lib/api';
import { formatMoney } from '../lib/format';
import { resolveImage } from '../lib/images';
import type { GuestServiceStatus, Locale, PlatformSnapshot, Reservation } from '../types/domain';
import { StatusText } from './StatusText';

interface GuestPortalViewProps {
  snapshot: PlatformSnapshot;
  propertyId: string;
  onSelectProperty: (id: string) => void;
  locale: Locale;
  onSnapshot: (s: PlatformSnapshot) => void;
  onError: (msg: string) => void;
  defaultTab?: 'booking' | 'qr';
}

export function GuestPortalView({
  snapshot,
  propertyId,
  onSelectProperty,
  locale,
  onSnapshot,
  onError,
  defaultTab = 'booking',
}: GuestPortalViewProps) {
  const t = UI[locale];
  const [tab, setTab] = useState<'booking' | 'qr'>(defaultTab);
  const property = snapshot.properties.find((p) => p.id === propertyId) ?? snapshot.properties[0];

  // Booking engine state
  const todayStr = new Date().toISOString().slice(0, 10);
  const twoDaysStr = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
  const [checkIn, setCheckIn] = useState(todayStr);
  const [checkOut, setCheckOut] = useState(twoDaysStr);
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [availability, setAvailability] = useState<AvailabilityResult[] | null>(null);
  const [selectedRoomTypeId, setSelectedRoomTypeId] = useState<string | null>(null);

  // Guest details for hold
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('+966 50 ');
  const [guestEmail, setGuestEmail] = useState('');
  const [specialReq, setSpecialReq] = useState('');
  const [activeHold, setActiveHold] = useState<Reservation | null>(null);
  const [confirmedRes, setConfirmedRes] = useState<Reservation | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);

  // QR Concierge state
  const inHouseStays = snapshot.reservations.filter(
    (r) => r.propertyId === propertyId && r.status === 'checked_in'
  );
  const [selectedStayId, setSelectedStayId] = useState<string>(inHouseStays[0]?.id ?? '');
  const [svcNotes, setSvcNotes] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setAvailability(null);
    setSelectedRoomTypeId(null);
  }, [propertyId]);

  useEffect(() => {
    if (!inHouseStays.some((s) => s.id === selectedStayId)) {
      setSelectedStayId(inHouseStays[0]?.id ?? '');
    }
  }, [inHouseStays, selectedStayId]);

  // Live 10-minute hold countdown
  useEffect(() => {
    if (!activeHold?.holdExpiresAt) {
      setSecondsLeft(0);
      return;
    }
    const update = () => {
      const diff = Math.max(0, Math.floor((new Date(activeHold.holdExpiresAt!).getTime() - Date.now()) / 1000));
      setSecondsLeft(diff);
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [activeHold]);

  async function runAvailabilitySearch(e?: React.FormEvent) {
    e?.preventDefault();
    setBusy(true);
    setConfirmedRes(null);
    try {
      const { results } = await api.checkAvailability({
        propertyId,
        checkInDate: checkIn,
        checkOutDate: checkOut,
        adults,
        children,
      });
      setAvailability(results);
      const firstAvail = results.find((r) => r.capacityOk && r.availableCount > 0);
      setSelectedRoomTypeId(firstAvail?.roomType.id ?? null);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Availability check failed');
    } finally {
      setBusy(false);
    }
  }

  async function handlePlaceHold(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedRoomTypeId) return;
    setBusy(true);
    try {
      const { reservation, snapshot: next } = await api.createHold({
        propertyId,
        roomTypeId: selectedRoomTypeId,
        checkInDate: checkIn,
        checkOutDate: checkOut,
        adults,
        children,
        guestNameEn: guestName,
        guestPhone,
        guestEmail,
        specialRequests: specialReq,
      });
      onSnapshot(next);
      setActiveHold(reservation);
      setConfirmedRes(null);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Could not place inventory hold');
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirmHold() {
    if (!activeHold) return;
    setBusy(true);
    try {
      const { snapshot: next } = await api.confirmReservation(activeHold.id, 'Direct Guest Portal');
      onSnapshot(next);
      const updated = next.reservations.find((r) => r.id === activeHold.id) ?? null;
      setConfirmedRes(updated);
      setActiveHold(null);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Hold confirmation failed');
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmitQrService(serviceItemId: string) {
    if (!selectedStayId) {
      onError('Select an active in-house stay first.');
      return;
    }
    setBusy(true);
    try {
      const { snapshot: next } = await api.createGuestServiceRequest({
        reservationId: selectedStayId,
        serviceItemId,
        notes: svcNotes,
      });
      onSnapshot(next);
      setSvcNotes('');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Service request failed');
    } finally {
      setBusy(false);
    }
  }

  async function handleStaffServiceAction(reqId: string, status: GuestServiceStatus, postToFolio = false) {
    setBusy(true);
    try {
      const { snapshot: next } = await api.updateGuestServiceRequest(reqId, { status, postToFolio });
      onSnapshot(next);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to update request');
    } finally {
      setBusy(false);
    }
  }

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const propCatalog = snapshot.serviceCatalog.filter((s) => s.propertyId === propertyId);
  const propRequests = snapshot.guestRequests.filter((g) => g.propertyId === propertyId);

  return (
    <div className="space-y-8">
      {/* Sub-mode switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-200 dark:border-neutral-800 pb-4">
        <div className="flex items-center gap-1 p-1 bg-neutral-100 dark:bg-neutral-900 rounded-lg w-fit">
          <button
            type="button"
            onClick={() => setTab('booking')}
            className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === 'booking'
                ? 'bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 shadow-xs'
                : 'text-neutral-600 dark:text-neutral-400'
            }`}
          >
            {t.guestBookingTab}
          </button>
          <button
            type="button"
            onClick={() => setTab('qr')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === 'qr'
                ? 'bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 shadow-xs'
                : 'text-neutral-600 dark:text-neutral-400'
            }`}
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>{t.qrServiceTab}</span>
          </button>
        </div>

        {/* Property microsite selector */}
        <div className="flex items-center gap-2 overflow-x-auto">
          {snapshot.properties.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onSelectProperty(p.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap transition-colors ${
                p.id === propertyId
                  ? 'border-[#9A7B4F] bg-[#F5F0E7] dark:bg-[#2A2319] text-[#785B32] dark:text-[#E2C697]'
                  : 'border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-900'
              }`}
            >
              {locale === 'ar' ? p.cityAr : p.cityEn}
            </button>
          ))}
        </div>
      </div>

      {tab === 'booking' && property && (
        <div className="space-y-8">
          {/* Editorial Property Hero */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch bg-white dark:bg-[#15181C] border border-neutral-200 dark:border-neutral-800 rounded-lg overflow-hidden">
            <div className="lg:col-span-7 relative min-h-[260px] bg-neutral-200 dark:bg-neutral-900">
              <img
                src={resolveImage(property.heroImage)}
                alt={locale === 'ar' ? property.nameAr : property.nameEn}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent flex flex-col justify-end p-6 text-white">
                <div className="text-xs tracking-wide opacity-90">
                  {locale === 'ar' ? property.cityAr : property.cityEn} · {labelFor(property.category, locale)}
                </div>
                <h1 className="mt-1 text-2xl sm:text-3xl font-semibold">
                  {locale === 'ar' ? property.nameAr : property.nameEn}
                </h1>
                <p className="mt-2 text-sm text-white/90 max-w-xl">
                  {locale === 'ar' ? property.descriptionAr : property.descriptionEn}
                </p>
              </div>
            </div>

            {/* Availability Search Form */}
            <form onSubmit={runAvailabilitySearch} className="lg:col-span-5 p-6 flex flex-col justify-between space-y-5">
              <div className="space-y-4">
                <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
                  {locale === 'ar' ? 'ابحث عن الإتاحة المباشرة' : 'Direct Stay Availability'}
                </h2>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <label className="block">
                    <span className="text-xs text-neutral-500 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {locale === 'ar' ? 'تسجيل الدخول' : 'Check-in'}
                    </span>
                    <input
                      type="date"
                      required
                      value={checkIn}
                      onChange={(e) => setCheckIn(e.target.value)}
                      className="mt-1 w-full rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2 font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-neutral-500 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {locale === 'ar' ? 'تسجيل المغادرة' : 'Check-out'}
                    </span>
                    <input
                      type="date"
                      required
                      value={checkOut}
                      onChange={(e) => setCheckOut(e.target.value)}
                      className="mt-1 w-full rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2 font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-neutral-500 flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" />
                      {locale === 'ar' ? 'البالغون' : 'Adults'}
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={6}
                      value={adults}
                      onChange={(e) => setAdults(Number(e.target.value))}
                      className="mt-1 w-full rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2 font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-neutral-500">{locale === 'ar' ? 'الأطفال' : 'Children'}</span>
                    <input
                      type="number"
                      min={0}
                      max={6}
                      value={children}
                      onChange={(e) => setChildren(Number(e.target.value))}
                      className="mt-1 w-full rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2 font-mono"
                    />
                  </label>
                </div>
                <div className="text-xs text-neutral-500 dark:text-neutral-400">
                  {locale === 'ar'
                    ? `وقت الدخول ${property.checkInTime} · المغادرة ${property.checkOutTime} · حجز مبدئي ${property.holdMinutes} دقائق · الدفع عند الوصول`
                    : `Check-in ${property.checkInTime} · Check-out ${property.checkOutTime} · ${property.holdMinutes}-min transactional hold · Pay at property`}
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 px-4 text-sm font-medium rounded-lg bg-[#141619] text-white dark:bg-[#D1B07C] dark:text-[#141619] hover:opacity-90"
              >
                {t.checkAvailability}
              </button>
            </form>
          </div>

          {/* Active Hold / Confirmation Banner */}
          {activeHold && (
            <div className="bg-[#FAF6EE] dark:bg-[#241E15] border border-[#D4B88C] dark:border-[#6A5536] rounded-lg p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-medium text-[#8B6B3E] dark:text-[#E2C697]">
                    {secondsLeft > 0 ? t.holdTimerLabel : t.holdExpiredMsg}
                  </div>
                  <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
                    {secondsLeft > 0 ? `${mm}:${ss}` : '00:00'} · {activeHold.reference}
                  </div>
                  <div className="mt-1 text-sm text-neutral-700 dark:text-neutral-300">
                    {locale === 'ar' ? activeHold.guestNameAr : activeHold.guestNameEn} · {formatMoney(activeHold.totalMinor, activeHold.currency, locale)}
                  </div>
                </div>
                {secondsLeft > 0 && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleConfirmHold}
                    className="px-5 py-2.5 text-sm font-medium rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 whitespace-nowrap"
                  >
                    {t.confirmBookingBtn}
                  </button>
                )}
              </div>
            </div>
          )}

          {confirmedRes && (
            <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-800 rounded-lg p-6 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-emerald-900 dark:text-emerald-200">
                  {locale === 'ar' ? `تم تأكيد الحجز المرجعي ${confirmedRes.reference}` : `Reservation Confirmed — ${confirmedRes.reference}`}
                </h3>
                <p className="mt-1 text-sm text-emerald-800 dark:text-emerald-300">
                  {locale === 'ar'
                    ? `تم تأكيد التوفر عبر الخادم وإنشاء الفاتورة المرتبطة (${confirmedRes.folioId}). الدفع يتم حضورياً في المنشأة.`
                    : `Server inventory allocated and linked guest folio (${confirmedRes.folioId}) initialized. Settlement is collected at the property.`}
                </p>
              </div>
            </div>
          )}

          {/* Availability Results */}
          {availability && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 space-y-4">
                {availability.map((item) => {
                  const isSelected = selectedRoomTypeId === item.roomType.id;
                  const bookable = item.capacityOk && item.availableCount > 0;
                  return (
                    <div
                      key={item.roomType.id}
                      className={`bg-white dark:bg-[#15181C] border rounded-lg overflow-hidden grid grid-cols-1 sm:grid-cols-12 transition-colors ${
                        isSelected
                          ? 'border-[#9A7B4F]'
                          : 'border-neutral-200 dark:border-neutral-800'
                      }`}
                    >
                      <div className="sm:col-span-4 min-h-[160px] bg-neutral-200">
                        <img
                          src={resolveImage(item.roomType.image)}
                          alt={locale === 'ar' ? item.roomType.nameAr : item.roomType.nameEn}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="sm:col-span-8 p-4 flex flex-col justify-between gap-3">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-semibold text-neutral-900 dark:text-neutral-100">
                              {locale === 'ar' ? item.roomType.nameAr : item.roomType.nameEn}
                            </h3>
                            <span className="text-xs font-mono text-neutral-500">
                              {item.roomType.sizeSqm} m²
                            </span>
                          </div>
                          <div className="mt-1 text-xs text-neutral-500">
                            {locale === 'ar' ? item.roomType.bedConfigAr : item.roomType.bedConfigEn} · Max {item.roomType.maxAdults}A / {item.roomType.maxChildren}C
                          </div>
                          <div className="mt-2 text-xs text-neutral-600 dark:text-neutral-400">
                            {(locale === 'ar' ? item.roomType.amenitiesAr : item.roomType.amenitiesEn).join(' · ')}
                          </div>
                        </div>

                        <div className="flex items-end justify-between border-t border-neutral-100 dark:border-neutral-800 pt-3">
                          <div>
                            <div className="text-xs text-neutral-500">
                              {item.availableCount > 0
                                ? `${item.availableCount} ${locale === 'ar' ? 'وحدات متاحة' : 'units available'}`
                                : locale === 'ar'
                                  ? 'غير متاح للتواريخ المختارة'
                                  : 'Sold out for dates'}
                            </div>
                            <div className="text-base font-mono font-semibold tabular-nums">
                              {formatMoney(item.totalMinor, item.currency, locale)}
                            </div>
                            <div className="text-[11px] text-neutral-500 font-mono tabular-nums">
                              {item.nights}n · {formatMoney(item.roomSubtotalMinor, item.currency, locale)} + {formatMoney(item.taxMinor, item.currency, locale)} VAT/Fee
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={!bookable}
                            onClick={() => setSelectedRoomTypeId(item.roomType.id)}
                            className={`px-3.5 py-2 text-xs font-medium rounded-md whitespace-nowrap ${
                              isSelected
                                ? 'bg-[#9A7B4F] text-white'
                                : 'bg-[#141619] text-white dark:bg-neutral-800 disabled:opacity-40'
                            }`}
                          >
                            {isSelected
                              ? locale === 'ar'
                                ? 'مختار'
                                : 'Selected'
                              : locale === 'ar'
                                ? 'اختيار الفئة'
                                : 'Select'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Guest Hold Form */}
              <form
                onSubmit={handlePlaceHold}
                className="lg:col-span-5 bg-white dark:bg-[#15181C] border border-neutral-200 dark:border-neutral-800 rounded-lg p-5 space-y-4"
              >
                <h3 className="text-base font-semibold">
                  {locale === 'ar' ? 'بيانات الضيف والحجز المبدئي' : 'Guest Details & 10-Min Hold'}
                </h3>
                <div className="space-y-3 text-sm">
                  <input
                    type="text"
                    required
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder={locale === 'ar' ? 'الاسم الكامل للضيف' : 'Full Guest Name'}
                    className="w-full rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2"
                  />
                  <input
                    type="text"
                    required
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                    placeholder="+966 5X XXX XXXX"
                    className="w-full rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2 font-mono"
                  />
                  <input
                    type="email"
                    required
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    placeholder="guest@example.sa"
                    className="w-full rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2"
                  />
                  <textarea
                    rows={2}
                    value={specialReq}
                    onChange={(e) => setSpecialReq(e.target.value)}
                    placeholder={locale === 'ar' ? 'تفضيلات خاصة (اختياري)' : 'Special preferences (optional)'}
                    className="w-full rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2"
                  />
                </div>
                <button
                  type="submit"
                  disabled={!selectedRoomTypeId || busy}
                  className="w-full py-2.5 px-4 text-sm font-medium rounded-lg bg-[#141619] text-white dark:bg-[#D1B07C] dark:text-[#141619] disabled:opacity-40"
                >
                  {t.placeHoldBtn}
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      {tab === 'qr' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* QR Guest Request Composer */}
          <div className="lg:col-span-6 bg-white dark:bg-[#15181C] border border-neutral-200 dark:border-neutral-800 rounded-lg p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-3">
              <div>
                <h2 className="text-base font-semibold">{t.qrServiceTab}</h2>
                <p className="text-xs text-neutral-500">
                  {locale === 'ar'
                    ? 'ترتبط الطلبات تلقائياً برمز الغرفة والإقامة النشطة بدون تحميل تطبيق.'
                    : 'QR requests bind directly to an active in-house stay without app installation.'}
                </p>
              </div>
              <QrCode className="w-6 h-6 text-[#9A7B4F]" />
            </div>

            {inHouseStays.length === 0 ? (
              <div className="p-4 text-sm text-neutral-500">
                {locale === 'ar' ? 'لا توجد إقامات نشطة حالياً في هذه المنشأة.' : 'No active in-house stays in this property right now.'}
              </div>
            ) : (
              <>
                <label className="block text-sm">
                  <span className="text-xs text-neutral-500">{locale === 'ar' ? 'رمز الغرفة / الإقامة (QR Context)' : 'Scanned Room QR / Active Stay'}</span>
                  <select
                    value={selectedStayId}
                    onChange={(e) => setSelectedStayId(e.target.value)}
                    className="mt-1 w-full rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2"
                  >
                    {inHouseStays.map((s) => {
                      const rm = snapshot.rooms.find((r) => r.id === s.roomId);
                      return (
                        <option key={s.id} value={s.id}>
                          Unit {rm?.roomNumber} · {locale === 'ar' ? s.guestNameAr : s.guestNameEn} ({s.reference})
                        </option>
                      );
                    })}
                  </select>
                </label>

                <input
                  type="text"
                  value={svcNotes}
                  onChange={(e) => setSvcNotes(e.target.value)}
                  placeholder={locale === 'ar' ? 'ملاحظات إضافية للخدمة...' : 'Optional delivery notes or timing...'}
                  className="w-full rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2 text-sm"
                />

                <div className="divide-y divide-neutral-200 dark:divide-neutral-800 border border-neutral-200 dark:border-neutral-800 rounded-md">
                  {propCatalog.map((svc) => (
                    <div key={svc.id} className="p-3.5 flex items-center justify-between gap-3">
                      <div>
                        <div className="font-medium text-sm text-neutral-900 dark:text-neutral-100">
                          {locale === 'ar' ? svc.nameAr : svc.nameEn}
                        </div>
                        <div className="mt-0.5 text-xs text-neutral-500 flex items-center gap-2 font-mono">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" /> {svc.slaMinutes}m
                          </span>
                          <span>·</span>
                          <span>
                            {svc.billingType === 'complimentary'
                              ? locale === 'ar'
                                ? 'مجاني'
                                : 'Complimentary'
                              : formatMoney(svc.priceMinor, 'SAR', locale)}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={busy || !selectedStayId}
                        onClick={() => handleSubmitQrService(svc.id)}
                        className="px-3 py-1.5 text-xs font-medium rounded-md bg-[#141619] text-white dark:bg-[#D1B07C] dark:text-[#141619] whitespace-nowrap"
                      >
                        {locale === 'ar' ? 'طلب' : 'Request'}
                      </button>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Live Service Fulfillment Queue & Folio Posting */}
          <div className="lg:col-span-6 bg-white dark:bg-[#15181C] border border-neutral-200 dark:border-neutral-800 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-neutral-200 dark:border-neutral-800">
              <h2 className="text-base font-semibold">
                {locale === 'ar' ? 'تتبع الطلبات وتوجيه الأقسام' : 'Live Service Queue & Folio Linkage'}
              </h2>
            </div>
            <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
              {propRequests.length === 0 ? (
                <div className="p-6 text-sm text-neutral-500">
                  {locale === 'ar' ? 'لا توجد طلبات ضيوف حالياً.' : 'No guest service requests yet.'}
                </div>
              ) : (
                propRequests.map((req) => (
                  <div key={req.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-medium text-sm text-neutral-900 dark:text-neutral-100">
                          Unit {req.roomNumber} · {locale === 'ar' ? req.serviceNameAr : req.serviceNameEn}
                        </div>
                        <div className="text-xs text-neutral-500 font-mono">
                          {req.id} · {req.assignedDepartment} ·{' '}
                          {req.billingType === 'complimentary'
                            ? 'Complimentary'
                            : `${formatMoney(req.priceMinor, 'SAR', locale)}${req.postedToFolio ? ' (Posted to Folio)' : ''}`}
                        </div>
                        {req.notes && <div className="mt-1 text-xs text-neutral-600 dark:text-neutral-300">“{req.notes}”</div>}
                      </div>
                      <StatusText status={req.status} locale={locale} />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {req.status === 'new' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleStaffServiceAction(req.id, 'accepted')}
                          className="px-2.5 py-1 text-xs rounded border border-neutral-300 dark:border-neutral-700"
                        >
                          {locale === 'ar' ? 'قبول' : 'Accept'}
                        </button>
                      )}
                      {(req.status === 'accepted' || req.status === 'new') && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleStaffServiceAction(req.id, 'in_progress')}
                          className="px-2.5 py-1 text-xs rounded border border-neutral-300 dark:border-neutral-700"
                        >
                          {locale === 'ar' ? 'قيد التنفيذ' : 'In Progress'}
                        </button>
                      )}
                      {req.status !== 'completed' && req.status !== 'rejected' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleStaffServiceAction(req.id, 'completed', req.billingType === 'paid')}
                          className="px-2.5 py-1 text-xs font-medium rounded bg-emerald-700 text-white"
                        >
                          {req.billingType === 'paid'
                            ? locale === 'ar'
                              ? 'إتمام وترحيل للفاتورة'
                              : 'Complete & Post to Folio'
                            : locale === 'ar'
                              ? 'إتمام'
                              : 'Mark Completed'}
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
