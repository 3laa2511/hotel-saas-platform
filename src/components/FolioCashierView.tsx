import { useState } from 'react';
import { CheckCircle2, RotateCcw } from 'lucide-react';
import { UI } from '../i18n/translations';
import { api } from '../lib/api';
import { formatDateTime, formatMoney } from '../lib/format';
import type { Locale, PaymentMethod, PlatformSnapshot } from '../types/domain';
import { StatusText } from './StatusText';

interface FolioCashierViewProps {
  snapshot: PlatformSnapshot;
  propertyId: string;
  selectedFolioId: string | null;
  onSelectFolio: (id: string) => void;
  locale: Locale;
  onSnapshot: (s: PlatformSnapshot) => void;
  onError: (msg: string) => void;
}

export function FolioCashierView({
  snapshot,
  propertyId,
  selectedFolioId,
  onSelectFolio,
  locale,
  onSnapshot,
  onError,
}: FolioCashierViewProps) {
  const t = UI[locale];
  const propertyFolios = snapshot.folios.filter((f) => f.propertyId === propertyId);
  const activeFolio =
    propertyFolios.find((f) => f.id === selectedFolioId) ?? propertyFolios[0] ?? null;

  const openShift = snapshot.cashierShifts.find(
    (s) => s.propertyId === propertyId && s.status === 'open'
  );

  // Charge form
  const [chgDesc, setChgDesc] = useState('');
  const [chgAmountSar, setChgAmountSar] = useState('');
  // Payment form
  const [payMethod, setPayMethod] = useState<PaymentMethod>('pos_card');
  const [payAmountSar, setPayAmountSar] = useState('');
  const [payPayer, setPayPayer] = useState('');
  const [payRef, setPayRef] = useState('');
  // Cashier closeout
  const [countedSar, setCountedSar] = useState('');
  const [varianceNote, setVarianceNote] = useState('');
  const [newCashierName, setNewCashierName] = useState('Khalid Al-Otaibi');
  const [openingFloatSar, setOpeningFloatSar] = useState('2000');

  const [busy, setBusy] = useState(false);

  const chargesTotal = activeFolio
    ? activeFolio.charges.reduce((s, c) => s + c.amountMinor, 0)
    : 0;
  const collectedTotal = activeFolio
    ? activeFolio.payments
        .filter((p) => p.status === 'collected')
        .reduce((s, p) => s + p.amountMinor, 0)
    : 0;
  const pendingTotal = activeFolio
    ? activeFolio.payments
        .filter((p) => p.status === 'pending_verification')
        .reduce((s, p) => s + p.amountMinor, 0)
    : 0;
  const netBalance = chargesTotal - collectedTotal;

  async function handleAddCharge(e: React.FormEvent) {
    e.preventDefault();
    if (!activeFolio) return;
    const minor = Math.round(Number(chgAmountSar) * 100);
    if (!Number.isInteger(minor) || minor <= 0) {
      onError('Enter a valid positive amount.');
      return;
    }
    setBusy(true);
    try {
      const { snapshot: next } = await api.addFolioCharge(activeFolio.id, {
        descriptionEn: chgDesc,
        amountMinor: minor,
        type: 'adjustment',
      });
      onSnapshot(next);
      setChgDesc('');
      setChgAmountSar('');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to post charge');
    } finally {
      setBusy(false);
    }
  }

  async function handleReverse(chargeId: string) {
    if (!activeFolio) return;
    const reason = window.prompt(
      locale === 'ar' ? 'سبب عكس القيد:' : 'Reason for immutable reversal entry:'
    );
    if (!reason) return;
    setBusy(true);
    try {
      const { snapshot: next } = await api.reverseFolioCharge(activeFolio.id, chargeId, { reason });
      onSnapshot(next);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Reversal failed');
    } finally {
      setBusy(false);
    }
  }

  async function handleRecordPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!activeFolio) return;
    const minor = Math.round(Number(payAmountSar) * 100);
    if (!Number.isInteger(minor) || minor <= 0) {
      onError('Enter a valid positive payment amount.');
      return;
    }
    setBusy(true);
    try {
      const { snapshot: next } = await api.recordPayment(activeFolio.id, {
        method: payMethod,
        amountMinor: minor,
        payerName: payPayer || 'Guest',
        referenceNumber: payRef,
      });
      onSnapshot(next);
      setPayAmountSar('');
      setPayRef('');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Payment recording failed');
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyTransfer(paymentId: string) {
    if (!activeFolio) return;
    setBusy(true);
    try {
      const { snapshot: next } = await api.verifyTransfer(activeFolio.id, paymentId);
      onSnapshot(next);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Transfer verification failed');
    } finally {
      setBusy(false);
    }
  }

  async function handleCloseShift(e: React.FormEvent) {
    e.preventDefault();
    if (!openShift) return;
    const minor = Math.round(Number(countedSar) * 100);
    if (Number.isNaN(minor) || minor < 0) {
      onError('Enter counted cash amount.');
      return;
    }
    setBusy(true);
    try {
      const { snapshot: next } = await api.closeCashierShift(openShift.id, {
        countedCashMinor: minor,
        varianceNote,
      });
      onSnapshot(next);
      setCountedSar('');
      setVarianceNote('');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Shift closeout failed');
    } finally {
      setBusy(false);
    }
  }

  async function handleOpenShift(e: React.FormEvent) {
    e.preventDefault();
    const minor = Math.round(Number(openingFloatSar) * 100);
    setBusy(true);
    try {
      const { snapshot: next } = await api.openCashierShift({
        propertyId,
        cashierName: newCashierName,
        openingFloatMinor: Number.isFinite(minor) ? minor : 0,
      });
      onSnapshot(next);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Open shift failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-neutral-200 dark:border-neutral-800 pb-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
            {t.folioLedgerTitle}
          </h1>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            {t.noOnlineGatewayNote}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Folio List */}
        <aside className="lg:col-span-4 bg-white dark:bg-[#15181C] border border-neutral-200 dark:border-neutral-800 rounded-lg divide-y divide-neutral-200 dark:divide-neutral-800">
          <div className="px-4 py-3 text-xs font-medium text-neutral-500 dark:text-neutral-400">
            {locale === 'ar' ? 'فواتير المنشأة' : 'Property Guest Folios'} ({propertyFolios.length})
          </div>
          {propertyFolios.length === 0 ? (
            <div className="p-6 text-sm text-neutral-500">{locale === 'ar' ? 'لا توجد فواتير.' : 'No folios in this property.'}</div>
          ) : (
            propertyFolios.map((f) => {
              const res = snapshot.reservations.find((r) => r.id === f.reservationId);
              const chg = f.charges.reduce((s, c) => s + c.amountMinor, 0);
              const col = f.payments.filter((p) => p.status === 'collected').reduce((s, p) => s + p.amountMinor, 0);
              const bal = chg - col;
              const isSelected = activeFolio?.id === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onSelectFolio(f.id)}
                  className={`w-full text-start px-4 py-3.5 transition-colors ${
                    isSelected
                      ? 'bg-[#F3EFE8] dark:bg-neutral-800/70'
                      : 'hover:bg-neutral-50 dark:hover:bg-neutral-900/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-sm text-neutral-900 dark:text-neutral-100">
                      {res ? (locale === 'ar' ? res.guestNameAr : res.guestNameEn) : f.reservationRef}
                    </span>
                    <span className="font-mono text-xs tabular-nums text-neutral-700 dark:text-neutral-300">
                      {formatMoney(bal, f.currency, locale)}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-xs text-neutral-500">
                    <span className="font-mono">{f.reservationRef} · {f.id}</span>
                    <StatusText status={f.status} locale={locale} />
                  </div>
                </button>
              );
            })
          )}
        </aside>

        {/* Active Folio Ledger */}
        <div className="lg:col-span-8 space-y-6">
          {!activeFolio ? (
            <div className="bg-white dark:bg-[#15181C] border border-neutral-200 dark:border-neutral-800 rounded-lg p-8 text-center text-sm text-neutral-500">
              {locale === 'ar' ? 'اختر فاتورة لعرض التفاصيل.' : 'Select a folio to inspect charges and record settlements.'}
            </div>
          ) : (
            <>
              {/* Folio Balance Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-white dark:bg-[#15181C] border border-neutral-200 dark:border-neutral-800 rounded-lg p-4">
                  <div className="text-xs text-neutral-500">{locale === 'ar' ? 'إجمالي الرسوم' : 'Gross Charges'}</div>
                  <div className="mt-1 text-lg font-semibold font-mono tabular-nums">{formatMoney(chargesTotal, activeFolio.currency, locale)}</div>
                </div>
                <div className="bg-white dark:bg-[#15181C] border border-neutral-200 dark:border-neutral-800 rounded-lg p-4">
                  <div className="text-xs text-neutral-500">{locale === 'ar' ? 'المحصل الفعلي' : 'Collected'}</div>
                  <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">{formatMoney(collectedTotal, activeFolio.currency, locale)}</div>
                </div>
                <div className="bg-white dark:bg-[#15181C] border border-neutral-200 dark:border-neutral-800 rounded-lg p-4">
                  <div className="text-xs text-neutral-500">{locale === 'ar' ? 'حوالات معلقة' : 'Pending Verification'}</div>
                  <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-amber-700 dark:text-amber-400">{formatMoney(pendingTotal, activeFolio.currency, locale)}</div>
                </div>
                <div className="bg-white dark:bg-[#15181C] border border-neutral-200 dark:border-neutral-800 rounded-lg p-4">
                  <div className="text-xs text-neutral-500">{locale === 'ar' ? 'الرصيد المتبقي' : 'Net Balance Due'}</div>
                  <div className="mt-1 text-lg font-semibold font-mono tabular-nums">{formatMoney(netBalance, activeFolio.currency, locale)}</div>
                </div>
              </div>

              {/* Charges Ledger */}
              <div className="bg-white dark:bg-[#15181C] border border-neutral-200 dark:border-neutral-800 rounded-lg overflow-hidden">
                <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
                  <h2 className="text-sm font-semibold">{t.chargesHeading}</h2>
                  <span className="text-xs font-mono text-neutral-500">{activeFolio.id}</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                      {activeFolio.charges.map((c) => {
                        const isReversed = activeFolio.charges.some((other) => other.reversedLineId === c.id);
                        return (
                          <tr key={c.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-900/40">
                            <td className="py-2.5 px-4">
                              <div className="font-medium text-neutral-900 dark:text-neutral-100">
                                {locale === 'ar' ? c.descriptionAr : c.descriptionEn}
                              </div>
                              <div className="text-xs text-neutral-500 font-mono">
                                {c.sourceReference} · {c.createdBy}
                              </div>
                            </td>
                            <td className={`py-2.5 px-4 text-end font-mono tabular-nums ${c.amountMinor < 0 ? 'text-rose-700 dark:text-rose-400' : ''}`}>
                              {formatMoney(c.amountMinor, activeFolio.currency, locale)}
                            </td>
                            <td className="py-2.5 px-4 text-end w-24">
                              {c.amountMinor > 0 && !isReversed && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleReverse(c.id)}
                                  className="inline-flex items-center gap-1 text-xs text-neutral-600 dark:text-neutral-400 hover:text-rose-700"
                                >
                                  <RotateCcw className="w-3 h-3" />
                                  <span>{t.reverseLineBtn}</span>
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Post Manual Charge */}
                <form onSubmit={handleAddCharge} className="p-4 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/30 flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    required
                    value={chgDesc}
                    onChange={(e) => setChgDesc(e.target.value)}
                    placeholder={locale === 'ar' ? 'وصف الرسم (مثل: رسوم مغادرة متأخرة)' : 'Charge description (e.g. Late check-out fee)'}
                    className="flex-1 rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-1.5 text-sm"
                  />
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    value={chgAmountSar}
                    onChange={(e) => setChgAmountSar(e.target.value)}
                    placeholder="SAR"
                    className="w-32 rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-1.5 text-sm font-mono"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="px-4 py-1.5 text-xs font-medium rounded-md bg-[#141619] text-white dark:bg-[#D1B07C] dark:text-[#141619] whitespace-nowrap"
                  >
                    {t.addChargeBtn}
                  </button>
                </form>
              </div>

              {/* Payments & Split Tender */}
              <div className="bg-white dark:bg-[#15181C] border border-neutral-200 dark:border-neutral-800 rounded-lg overflow-hidden">
                <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800">
                  <h2 className="text-sm font-semibold">{t.paymentsHeading}</h2>
                </div>
                <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
                  {activeFolio.payments.length === 0 ? (
                    <div className="p-4 text-xs text-neutral-500">
                      {locale === 'ar' ? 'لم تُسجل دفعات بعد.' : 'No payments recorded on this folio yet.'}
                    </div>
                  ) : (
                    activeFolio.payments.map((p) => (
                      <div key={p.id} className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
                        <div>
                          <div className="font-medium text-neutral-900 dark:text-neutral-100">
                            {p.payerName} · <span className="font-mono text-xs">{p.method.toUpperCase()}</span> ({p.referenceNumber})
                          </div>
                          <div className="text-xs text-neutral-500">
                            {formatDateTime(p.createdAt, locale)} · {p.createdBy}
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <StatusText status={p.status} locale={locale} />
                          <span className="font-mono tabular-nums font-medium">
                            {formatMoney(p.amountMinor, activeFolio.currency, locale)}
                          </span>
                          {p.status === 'pending_verification' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleVerifyTransfer(p.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md bg-emerald-700 text-white hover:bg-emerald-800 whitespace-nowrap"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>{t.verifyTransferBtn}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Record Offline Payment */}
                <form onSubmit={handleRecordPayment} className="p-4 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/30 grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <select
                    value={payMethod}
                    onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                    className="sm:col-span-3 rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-2.5 py-1.5 text-sm"
                  >
                    <option value="pos_card">{locale === 'ar' ? 'شبكة مدى / POS' : 'POS Card / Mada'}</option>
                    <option value="cash">{locale === 'ar' ? 'نقداً (صندوق)' : 'Cash Drawer'}</option>
                    <option value="bank_transfer">{locale === 'ar' ? 'حوالة بنكية' : 'Bank Transfer'}</option>
                    <option value="corporate_payer">{locale === 'ar' ? 'حساب شركة' : 'Corporate Payer'}</option>
                  </select>
                  <input
                    type="text"
                    required
                    value={payPayer}
                    onChange={(e) => setPayPayer(e.target.value)}
                    placeholder={locale === 'ar' ? 'اسم الدافع' : 'Payer name'}
                    className="sm:col-span-3 rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-2.5 py-1.5 text-sm"
                  />
                  <input
                    type="text"
                    value={payRef}
                    onChange={(e) => setPayRef(e.target.value)}
                    placeholder={locale === 'ar' ? 'رقم الإيصال' : 'Receipt / Ref #'}
                    className="sm:col-span-2 rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-2.5 py-1.5 text-sm font-mono"
                  />
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    value={payAmountSar}
                    onChange={(e) => setPayAmountSar(e.target.value)}
                    placeholder="SAR"
                    className="sm:col-span-2 rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-2.5 py-1.5 text-sm font-mono"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="sm:col-span-2 px-3 py-1.5 text-xs font-medium rounded-md bg-[#141619] text-white dark:bg-[#D1B07C] dark:text-[#141619] whitespace-nowrap"
                  >
                    {t.recordPaymentBtn}
                  </button>
                </form>
              </div>
            </>
          )}

          {/* Cashier Shift Reconciliation */}
          <div className="bg-white dark:bg-[#15181C] border border-neutral-200 dark:border-neutral-800 rounded-lg p-5 space-y-4">
            <h2 className="text-sm font-semibold">{t.cashierShiftHeading}</h2>
            {openShift ? (
              <form onSubmit={handleCloseShift} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                  <div>
                    <div className="text-xs text-neutral-500">{locale === 'ar' ? 'أمين الصندوق' : 'Cashier & Outlet'}</div>
                    <div className="font-medium mt-0.5">{openShift.cashierName} · {locale === 'ar' ? openShift.outletAr : openShift.outletEn}</div>
                  </div>
                  <div>
                    <div className="text-xs text-neutral-500">{t.expectedCash}</div>
                    <div className="font-mono tabular-nums font-semibold mt-0.5">{formatMoney(openShift.expectedCashMinor, 'SAR', locale)}</div>
                  </div>
                  <div>
                    <div className="text-xs text-neutral-500">{locale === 'ar' ? 'العهدة الافتتاحية' : 'Opening Float'}</div>
                    <div className="font-mono tabular-nums mt-0.5">{formatMoney(openShift.openingFloatMinor, 'SAR', locale)}</div>
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-2 pt-2">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={countedSar}
                    onChange={(e) => setCountedSar(e.target.value)}
                    placeholder={t.countedCash}
                    className="sm:w-44 rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-1.5 text-sm font-mono"
                  />
                  <input
                    type="text"
                    value={varianceNote}
                    onChange={(e) => setVarianceNote(e.target.value)}
                    placeholder={locale === 'ar' ? 'ملاحظة الفرق (مطلوبة عند وجود عجز أو زيادة)' : 'Variance note (required if counted ≠ expected)'}
                    className="flex-1 rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-1.5 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="px-4 py-1.5 text-xs font-medium rounded-md bg-amber-700 text-white hover:bg-amber-800 whitespace-nowrap"
                  >
                    {t.closeShiftBtn}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleOpenShift} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  required
                  value={newCashierName}
                  onChange={(e) => setNewCashierName(e.target.value)}
                  className="flex-1 rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-1.5 text-sm"
                />
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={openingFloatSar}
                  onChange={(e) => setOpeningFloatSar(e.target.value)}
                  className="w-36 rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-1.5 text-sm font-mono"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-1.5 text-xs font-medium rounded-md bg-[#141619] text-white dark:bg-[#D1B07C] dark:text-[#141619] whitespace-nowrap"
                >
                  {t.openShiftBtn}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
