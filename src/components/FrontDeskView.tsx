import { useState } from 'react';
import { ArrowRightLeft, FileText, LogIn, LogOut, Plus, Search, X } from 'lucide-react';
import { UI } from '../i18n/translations';
import { api } from '../lib/api';
import { formatDate, formatMoney } from '../lib/format';
import type { Locale, PlatformSnapshot, Reservation } from '../types/domain';
import { StatusText } from './StatusText';

interface FrontDeskViewProps {
  snapshot: PlatformSnapshot;
  propertyId: string;
  locale: Locale;
  onSnapshot: (s: PlatformSnapshot) => void;
  onOpenFolio: (folioId: string) => void;
  onError: (msg: string) => void;
}

export function FrontDeskView({
  snapshot,
  propertyId,
  locale,
  onSnapshot,
  onOpenFolio,
  onError,
}: FrontDeskViewProps) {
  const t = UI[locale];
  const [filter, setFilter] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  // Walk-in modal state
  const [showWalkIn, setShowWalkIn] = useState(false);
  const propRoomTypes = snapshot.roomTypes.filter((rt) => rt.propertyId === propertyId);
  const todayStr = new Date().toISOString().slice(0, 10);
  const tomorrowStr = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

  const [wiRoomTypeId, setWiRoomTypeId] = useState(propRoomTypes[0]?.id ?? '');
  const [wiCheckIn, setWiCheckIn] = useState(todayStr);
  const [wiCheckOut, setWiCheckOut] = useState(tomorrowStr);
  const [wiName, setWiName] = useState('');
  const [wiPhone, setWiPhone] = useState('+966 50 ');
  const [wiEmail, setWiEmail] = useState('');
  const [wiIdLast4, setWiIdLast4] = useState('4421');
  const [wiImmediate, setWiImmediate] = useState(true);

  // Override / Room Move modal state
  const [overrideModal, setOverrideModal] = useState<{
    kind: 'check_in' | 'check_out';
    res: Reservation;
    message: string;
  } | null>(null);
  const [overrideReason, setOverrideReason] = useState('');

  const [moveModal, setMoveModal] = useState<Reservation | null>(null);
  const [moveTargetRoomId, setMoveTargetRoomId] = useState('');
  const [moveReason, setMoveReason] = useState('');

  const propertyReservations = snapshot.reservations.filter((r) => r.propertyId === propertyId);
  const filtered = propertyReservations.filter((r) => {
    if (filter !== 'all' && r.status !== filter) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      const room = snapshot.rooms.find((rm) => rm.id === r.roomId);
      return (
        r.reference.toLowerCase().includes(q) ||
        r.guestNameEn.toLowerCase().includes(q) ||
        r.guestNameAr.includes(query) ||
        (room?.roomNumber.toLowerCase().includes(q) ?? false)
      );
    }
    return true;
  });

  const readyRooms = snapshot.rooms.filter(
    (rm) =>
      rm.propertyId === propertyId &&
      rm.inventoryStatus === 'active' &&
      rm.occupancyStatus === 'vacant' &&
      rm.housekeepingStatus === 'clean' &&
      rm.maintenanceStatus === 'clear'
  );

  async function handleConfirmHold(id: string) {
    setBusyId(id);
    try {
      const { snapshot: next } = await api.confirmReservation(id, 'Front Desk');
      onSnapshot(next);
    } catch (e) {
      onError(e instanceof Error ? e.message : 'Action failed');
    } finally {
      setBusyId(null);
    }
  }

  async function handleCancel(id: string) {
    setBusyId(id);
    try {
      const { snapshot: next } = await api.cancelReservation(id, 'Front Desk');
      onSnapshot(next);
    } catch (e) {
      onError(e instanceof Error ? e.message : 'Action failed');
    } finally {
      setBusyId(null);
    }
  }

  async function handleCheckIn(res: Reservation) {
    setBusyId(res.id);
    try {
      const { snapshot: next } = await api.checkIn(res.id, { actor: 'Front Desk' });
      onSnapshot(next);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Check-in blocked';
      if (msg.toLowerCase().includes('override')) {
        setOverrideReason('');
        setOverrideModal({ kind: 'check_in', res, message: msg });
      } else {
        onError(msg);
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleCheckOut(res: Reservation) {
    setBusyId(res.id);
    try {
      const { snapshot: next } = await api.checkOut(res.id, { actor: 'Front Desk' });
      onSnapshot(next);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Check-out blocked';
      if (msg.toLowerCase().includes('override')) {
        setOverrideReason('');
        setOverrideModal({ kind: 'check_out', res, message: msg });
      } else {
        onError(msg);
      }
    } finally {
      setBusyId(null);
    }
  }

  async function submitOverride() {
    if (!overrideModal || !overrideReason.trim()) return;
    setBusyId(overrideModal.res.id);
    try {
      const payload = { managerOverride: true, overrideReason, actor: 'Duty Manager' };
      const { snapshot: next } =
        overrideModal.kind === 'check_in'
          ? await api.checkIn(overrideModal.res.id, payload)
          : await api.checkOut(overrideModal.res.id, payload);
      onSnapshot(next);
      setOverrideModal(null);
    } catch (e) {
      onError(e instanceof Error ? e.message : 'Override failed');
    } finally {
      setBusyId(null);
    }
  }

  async function submitRoomMove() {
    if (!moveModal || !moveTargetRoomId || !moveReason.trim()) return;
    setBusyId(moveModal.id);
    try {
      const { snapshot: next } = await api.moveRoom(moveModal.id, {
        targetRoomId: moveTargetRoomId,
        reason: moveReason,
        actor: 'Front Desk',
      });
      onSnapshot(next);
      setMoveModal(null);
    } catch (e) {
      onError(e instanceof Error ? e.message : 'Room move failed');
    } finally {
      setBusyId(null);
    }
  }

  async function submitWalkIn(e: React.FormEvent) {
    e.preventDefault();
    const effectiveRoomType = wiRoomTypeId || propRoomTypes[0]?.id;
    if (!effectiveRoomType) return;
    setBusyId('walk-in');
    try {
      const { snapshot: next } = await api.createWalkIn({
        propertyId,
        roomTypeId: effectiveRoomType,
        checkInDate: wiCheckIn,
        checkOutDate: wiCheckOut,
        adults: 2,
        children: 0,
        guestNameEn: wiName,
        guestPhone: wiPhone,
        guestEmail: wiEmail || 'walkin@guest.sa',
        guestIdLast4: wiIdLast4,
        checkInImmediately: wiImmediate,
      });
      onSnapshot(next);
      setShowWalkIn(false);
      setWiName('');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Walk-in creation failed');
    } finally {
      setBusyId(null);
    }
  }

  const filterTabs = [
    { key: 'all', label: t.all },
    { key: 'checked_in', label: locale === 'ar' ? 'مقيم' : 'In-House' },
    { key: 'confirmed', label: locale === 'ar' ? 'مؤكد' : 'Confirmed' },
    { key: 'hold', label: locale === 'ar' ? 'حجز مبدئي' : 'Holds' },
    { key: 'checked_out', label: locale === 'ar' ? 'مغادر' : 'Checked Out' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-200 dark:border-neutral-800 pb-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
            {t.arrivalsDepartures}
          </h1>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            {locale === 'ar'
              ? 'إدارة الحجوزات، تخصيص الوحدات الفعلي، تسجيل الدخول والمغادرة، ونقل الغرف.'
              : 'Manage confirmed arrivals, transactional holds, physical room check-in/out, and audited room moves.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setWiRoomTypeId(propRoomTypes[0]?.id ?? '');
            setShowWalkIn(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-[#141619] text-white dark:bg-[#D1B07C] dark:text-[#141619] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{t.walkInBtn}</span>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-neutral-100 dark:bg-neutral-900 rounded-lg overflow-x-auto">
          {filterTabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                filter === tab.key
                  ? 'bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-neutral-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full ps-9 pe-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#15181C] text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-[#9A7B4F]/40"
          />
        </div>
      </div>

      {/* Reservations Table */}
      <div className="bg-white dark:bg-[#15181C] border border-neutral-200 dark:border-neutral-800 rounded-lg overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-neutral-500 dark:text-neutral-400">
            {locale === 'ar' ? 'لا توجد حجوزات مطابقة في هذه المنشأة.' : 'No reservations match this filter for the active property.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-neutral-200 dark:border-neutral-800 text-xs font-medium text-neutral-500 dark:text-neutral-400 bg-neutral-50/70 dark:bg-neutral-900/40">
                  <th className="text-start py-3 px-4">{locale === 'ar' ? 'المرجع والضيف' : 'Ref & Guest'}</th>
                  <th className="text-start py-3 px-4">{locale === 'ar' ? 'الوحدة والفئة' : 'Unit & Category'}</th>
                  <th className="text-start py-3 px-4">{locale === 'ar' ? 'التواريخ' : 'Stay Dates'}</th>
                  <th className="text-end py-3 px-4">{locale === 'ar' ? 'الإجمالي' : 'Total'}</th>
                  <th className="text-start py-3 px-4">{locale === 'ar' ? 'الحالة' : 'Status'}</th>
                  <th className="text-end py-3 px-4">{locale === 'ar' ? 'الإجراءات' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                {filtered.map((res) => {
                  const room = snapshot.rooms.find((r) => r.id === res.roomId);
                  const rt = snapshot.roomTypes.find((tItem) => tItem.id === res.roomTypeId);
                  return (
                    <tr key={res.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-900/50 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-neutral-900 dark:text-neutral-100">
                          {locale === 'ar' ? res.guestNameAr : res.guestNameEn}
                        </div>
                        <div className="text-xs text-neutral-500 dark:text-neutral-400 font-mono">
                          {res.reference} · {res.source}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-mono font-medium text-neutral-900 dark:text-neutral-100">
                          {room ? `${locale === 'ar' ? 'وحدة' : 'Unit'} ${room.roomNumber}` : 'Unassigned'}
                        </div>
                        <div className="text-xs text-neutral-500 dark:text-neutral-400">
                          {rt ? (locale === 'ar' ? rt.nameAr : rt.nameEn) : ''}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-neutral-700 dark:text-neutral-300">
                        <div>{formatDate(res.checkInDate, locale)} → {formatDate(res.checkOutDate, locale)}</div>
                        <div className="text-neutral-500">{res.nights} {locale === 'ar' ? 'ليالٍ' : 'nights'}</div>
                      </td>
                      <td className="py-3.5 px-4 text-end font-mono tabular-nums text-neutral-900 dark:text-neutral-100">
                        {formatMoney(res.totalMinor, res.currency, locale)}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusText status={res.status} locale={locale} />
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-2">
                          {res.status === 'hold' && (
                            <>
                              <button
                                type="button"
                                disabled={busyId === res.id}
                                onClick={() => handleConfirmHold(res.id)}
                                className="px-2.5 py-1.5 text-xs font-medium rounded-md bg-emerald-700 text-white hover:bg-emerald-800 whitespace-nowrap"
                              >
                                {t.confirmHoldBtn}
                              </button>
                              <button
                                type="button"
                                disabled={busyId === res.id}
                                onClick={() => handleCancel(res.id)}
                                className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 whitespace-nowrap"
                              >
                                {t.cancelResBtn}
                              </button>
                            </>
                          )}
                          {res.status === 'confirmed' && (
                            <>
                              <button
                                type="button"
                                disabled={busyId === res.id}
                                onClick={() => handleCheckIn(res)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md bg-[#141619] text-white dark:bg-[#D1B07C] dark:text-[#141619] hover:opacity-90 whitespace-nowrap"
                              >
                                <LogIn className="w-3.5 h-3.5" />
                                <span>{t.checkInBtn}</span>
                              </button>
                              <button
                                type="button"
                                disabled={busyId === res.id}
                                onClick={() => handleCancel(res.id)}
                                className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 whitespace-nowrap"
                              >
                                {t.cancelResBtn}
                              </button>
                            </>
                          )}
                          {res.status === 'checked_in' && (
                            <>
                              <button
                                type="button"
                                disabled={busyId === res.id || readyRooms.length === 0}
                                onClick={() => {
                                  setMoveTargetRoomId(readyRooms[0]?.id ?? '');
                                  setMoveReason('');
                                  setMoveModal(res);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 whitespace-nowrap"
                              >
                                <ArrowRightLeft className="w-3.5 h-3.5" />
                                <span>{t.roomMoveBtn}</span>
                              </button>
                              <button
                                type="button"
                                disabled={busyId === res.id}
                                onClick={() => handleCheckOut(res)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md bg-amber-700 text-white hover:bg-amber-800 whitespace-nowrap"
                              >
                                <LogOut className="w-3.5 h-3.5" />
                                <span>{t.checkOutBtn}</span>
                              </button>
                            </>
                          )}
                          {res.folioId && (
                            <button
                              type="button"
                              onClick={() => onOpenFolio(res.folioId!)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-neutral-200 dark:border-neutral-700 text-[#8B6B3E] dark:text-[#D1B07C] hover:bg-neutral-100 dark:hover:bg-neutral-800 whitespace-nowrap"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>{t.openFolioBtn}</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Walk-In Modal */}
      {showWalkIn && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={submitWalkIn}
            className="bg-white dark:bg-[#15181C] border border-neutral-200 dark:border-neutral-800 rounded-lg max-w-lg w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-3">
              <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">{t.walkInBtn}</h2>
              <button type="button" onClick={() => setShowWalkIn(false)} className="text-neutral-500 hover:text-neutral-900">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <label className="block sm:col-span-2">
                <span className="text-xs text-neutral-500">{locale === 'ar' ? 'فئة الغرفة' : 'Room Category'}</span>
                <select
                  value={wiRoomTypeId}
                  onChange={(e) => setWiRoomTypeId(e.target.value)}
                  className="mt-1 w-full rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2"
                >
                  {propRoomTypes.map((rt) => (
                    <option key={rt.id} value={rt.id}>
                      {locale === 'ar' ? rt.nameAr : rt.nameEn} ({formatMoney(rt.baseRateMinor, 'SAR', locale)})
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-xs text-neutral-500">{locale === 'ar' ? 'تاريخ الدخول' : 'Check-In'}</span>
                <input type="date" required value={wiCheckIn} onChange={(e) => setWiCheckIn(e.target.value)} className="mt-1 w-full rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2 font-mono" />
              </label>
              <label className="block">
                <span className="text-xs text-neutral-500">{locale === 'ar' ? 'تاريخ المغادرة' : 'Check-Out'}</span>
                <input type="date" required value={wiCheckOut} onChange={(e) => setWiCheckOut(e.target.value)} className="mt-1 w-full rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2 font-mono" />
              </label>
              <label className="block sm:col-span-2">
                <span className="text-xs text-neutral-500">{locale === 'ar' ? 'اسم الضيف' : 'Guest Full Name'}</span>
                <input type="text" required value={wiName} onChange={(e) => setWiName(e.target.value)} placeholder="e.g. Khalid Al-Mansour" className="mt-1 w-full rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2" />
              </label>
              <label className="block">
                <span className="text-xs text-neutral-500">{locale === 'ar' ? 'رقم الجوال' : 'Phone'}</span>
                <input type="text" required value={wiPhone} onChange={(e) => setWiPhone(e.target.value)} className="mt-1 w-full rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2 font-mono" />
              </label>
              <label className="block">
                <span className="text-xs text-neutral-500">{locale === 'ar' ? 'آخر ٤ أرقام للهوية' : 'ID Last 4 Digits'}</span>
                <input type="text" required maxLength={4} minLength={4} value={wiIdLast4} onChange={(e) => setWiIdLast4(e.target.value)} className="mt-1 w-full rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2 font-mono" />
              </label>
              <label className="block sm:col-span-2">
                <span className="text-xs text-neutral-500">{locale === 'ar' ? 'البريد الإلكتروني' : 'Email'}</span>
                <input type="email" required value={wiEmail} onChange={(e) => setWiEmail(e.target.value)} placeholder="guest@example.sa" className="mt-1 w-full rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2" />
              </label>
              <label className="sm:col-span-2 flex items-center gap-2 pt-1">
                <input type="checkbox" checked={wiImmediate} onChange={(e) => setWiImmediate(e.target.checked)} />
                <span className="text-xs text-neutral-700 dark:text-neutral-300">
                  {locale === 'ar' ? 'تسجيل الدخول فوراً إذا كانت الوحدة جاهزة' : 'Check in immediately if assigned unit is clean & clear'}
                </span>
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-neutral-200 dark:border-neutral-800">
              <button type="button" onClick={() => setShowWalkIn(false)} className="px-4 py-2 text-sm rounded-md border border-neutral-300 dark:border-neutral-700">
                {t.cancel}
              </button>
              <button type="submit" disabled={busyId === 'walk-in'} className="px-4 py-2 text-sm font-medium rounded-md bg-[#141619] text-white dark:bg-[#D1B07C] dark:text-[#141619]">
                {t.confirm}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Manager Override Modal */}
      {overrideModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#15181C] border border-neutral-200 dark:border-neutral-800 rounded-lg max-w-md w-full p-6 space-y-4">
            <h3 className="text-base font-semibold text-amber-800 dark:text-amber-300">{t.overrideRequired}</h3>
            <p className="text-sm text-neutral-700 dark:text-neutral-300">{overrideModal.message}</p>
            <textarea
              rows={3}
              value={overrideReason}
              onChange={(e) => setOverrideReason(e.target.value)}
              placeholder={t.overrideReasonPlaceholder}
              className="w-full rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 p-3 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setOverrideModal(null)} className="px-4 py-2 text-sm rounded-md border border-neutral-300 dark:border-neutral-700">
                {t.cancel}
              </button>
              <button
                type="button"
                disabled={!overrideReason.trim() || busyId === overrideModal.res.id}
                onClick={submitOverride}
                className="px-4 py-2 text-sm font-medium rounded-md bg-amber-700 text-white disabled:opacity-50"
              >
                {t.confirm}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Room Move Modal */}
      {moveModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#15181C] border border-neutral-200 dark:border-neutral-800 rounded-lg max-w-md w-full p-6 space-y-4">
            <h3 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
              {t.roomMoveBtn} — {moveModal.reference}
            </h3>
            <label className="block text-sm">
              <span className="text-xs text-neutral-500">{locale === 'ar' ? 'الوحدة البديلة الجاهزة' : 'Ready Replacement Unit'}</span>
              <select
                value={moveTargetRoomId}
                onChange={(e) => setMoveTargetRoomId(e.target.value)}
                className="mt-1 w-full rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2 font-mono"
              >
                {readyRooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    Unit {r.roomNumber} (Floor {r.floor})
                  </option>
                ))}
              </select>
            </label>
            <input
              type="text"
              value={moveReason}
              onChange={(e) => setMoveReason(e.target.value)}
              placeholder={locale === 'ar' ? 'سبب النقل (مثل: طلب الضيف / صيانة)' : 'Move reason (e.g. Guest preference / AC noise)'}
              className="w-full rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setMoveModal(null)} className="px-4 py-2 text-sm rounded-md border border-neutral-300 dark:border-neutral-700">
                {t.cancel}
              </button>
              <button
                type="button"
                disabled={!moveReason.trim() || !moveTargetRoomId || busyId === moveModal.id}
                onClick={submitRoomMove}
                className="px-4 py-2 text-sm font-medium rounded-md bg-[#141619] text-white dark:bg-[#D1B07C] dark:text-[#141619] disabled:opacity-50"
              >
                {t.confirm}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
