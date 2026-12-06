import { ArrowUpRight } from 'lucide-react';
import { UI, labelFor } from '../i18n/translations';
import { formatDateTime, formatMoney, formatNumber } from '../lib/format';
import type { Locale, PlatformSnapshot } from '../types/domain';
import { StatusText } from './StatusText';

interface GroupOverviewProps {
  snapshot: PlatformSnapshot;
  locale: Locale;
  onSelectProperty: (propertyId: string) => void;
}

export function GroupOverview({ snapshot, locale, onSelectProperty }: GroupOverviewProps) {
  const t = UI[locale];
  const kpis = Object.values(snapshot.kpisByProperty);

  const totalRooms = kpis.reduce((s, k) => s + k.totalRooms, 0);
  const totalSellable = kpis.reduce((s, k) => s + k.sellableRooms, 0);
  const totalOccupied = kpis.reduce((s, k) => s + k.occupiedRooms, 0);
  const portfolioOcc = totalSellable > 0 ? Math.round((totalOccupied / totalSellable) * 100) : 0;
  const totalCollected = kpis.reduce((s, k) => s + k.collectedRevenueMinor, 0);
  const totalOutstanding = kpis.reduce((s, k) => s + k.outstandingBalanceMinor, 0);
  const totalOpenOps = kpis.reduce((s, k) => s + k.openHousekeepingCount + k.openMaintenanceCount, 0);

  return (
    <div className="space-y-8">
      <div className="border-b border-neutral-200 dark:border-neutral-800 pb-5">
        <h1 className="text-2xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
          {t.consolidatedTitle}
        </h1>
        <p className="mt-1.5 text-sm text-neutral-600 dark:text-neutral-400 max-w-3xl">
          {t.consolidatedSub}
        </p>
      </div>

      {/* Headline KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#15181C] border border-neutral-200 dark:border-neutral-800 rounded-lg p-5">
          <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400">{t.occupancyRate}</div>
          <div className="mt-2 text-2xl font-semibold tabular-nums font-mono text-neutral-900 dark:text-neutral-100">
            {formatNumber(portfolioOcc, locale)}%
          </div>
          <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
            {formatNumber(totalOccupied, locale)} / {formatNumber(totalSellable, locale)} {t.sellableRooms} ({formatNumber(totalRooms, locale)} {t.totalRooms})
          </div>
        </div>

        <div className="bg-white dark:bg-[#15181C] border border-neutral-200 dark:border-neutral-800 rounded-lg p-5">
          <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400">{t.collectedRevenue}</div>
          <div className="mt-2 text-2xl font-semibold tabular-nums font-mono text-neutral-900 dark:text-neutral-100">
            {formatMoney(totalCollected, 'SAR', locale)}
          </div>
          <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            {locale === 'ar' ? 'دفعات محصلة مؤكدة عبر الصناديق' : 'Verified in-person & card settlements'}
          </div>
        </div>

        <div className="bg-white dark:bg-[#15181C] border border-neutral-200 dark:border-neutral-800 rounded-lg p-5">
          <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400">{t.outstandingBalance}</div>
          <div className="mt-2 text-2xl font-semibold tabular-nums font-mono text-amber-700 dark:text-amber-400">
            {formatMoney(totalOutstanding, 'SAR', locale)}
          </div>
          <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            {locale === 'ar' ? 'يشمل الحوالات قيد المراجعة' : 'Includes pending bank transfers'}
          </div>
        </div>

        <div className="bg-white dark:bg-[#15181C] border border-neutral-200 dark:border-neutral-800 rounded-lg p-5">
          <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400">{t.openTasks}</div>
          <div className="mt-2 text-2xl font-semibold tabular-nums font-mono text-neutral-900 dark:text-neutral-100">
            {formatNumber(totalOpenOps, locale)}
          </div>
          <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            {locale === 'ar' ? 'تنظيف وأوامر صيانة نشطة' : 'Active housekeeping & MEP orders'}
          </div>
        </div>
      </div>

      {/* Property Portfolio Ledger */}
      <section className="bg-white dark:bg-[#15181C] border border-neutral-200 dark:border-neutral-800 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-4">
          <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
            {t.propertyComparison}
          </h2>
          <span className="text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
            {formatNumber(snapshot.properties.length, locale)} {locale === 'ar' ? 'منشآت نشطة' : 'Properties'}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-neutral-200 dark:border-neutral-800 text-xs font-medium text-neutral-500 dark:text-neutral-400 bg-neutral-50/70 dark:bg-neutral-900/40">
                <th className="text-start py-3 px-4">{t.propertyCol}</th>
                <th className="text-start py-3 px-4">{t.cityCol}</th>
                <th className="text-end py-3 px-4">{t.occCol}</th>
                <th className="text-end py-3 px-4">{t.adrCol}</th>
                <th className="text-end py-3 px-4">{t.revParCol}</th>
                <th className="text-end py-3 px-4">{t.collectedCol}</th>
                <th className="text-end py-3 px-4">{t.balanceCol}</th>
                <th className="text-start py-3 px-4">{t.statusCol}</th>
                <th className="py-3 px-4"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
              {snapshot.properties.map((prop) => {
                const k = snapshot.kpisByProperty[prop.id];
                return (
                  <tr
                    key={prop.id}
                    className="hover:bg-neutral-50 dark:hover:bg-neutral-900/50 transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-neutral-900 dark:text-neutral-100">
                        {locale === 'ar' ? prop.nameAr : prop.nameEn}
                      </div>
                      <div className="text-xs text-neutral-500 dark:text-neutral-400 font-mono">
                        {prop.code} · {prop.currency}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-neutral-600 dark:text-neutral-300">
                      {locale === 'ar' ? prop.cityAr : prop.cityEn} · {labelFor(prop.category, locale)}
                    </td>
                    <td className="py-3.5 px-4 text-end font-mono tabular-nums text-neutral-900 dark:text-neutral-100">
                      {k ? `${k.occupancyPct}% (${k.occupiedRooms}/${k.sellableRooms})` : '—'}
                    </td>
                    <td className="py-3.5 px-4 text-end font-mono tabular-nums text-neutral-900 dark:text-neutral-100">
                      {k ? formatMoney(k.adrMinor, prop.currency, locale) : '—'}
                    </td>
                    <td className="py-3.5 px-4 text-end font-mono tabular-nums text-neutral-900 dark:text-neutral-100">
                      {k ? formatMoney(k.revParMinor, prop.currency, locale) : '—'}
                    </td>
                    <td className="py-3.5 px-4 text-end font-mono tabular-nums text-emerald-700 dark:text-emerald-400 font-medium">
                      {k ? formatMoney(k.collectedRevenueMinor, prop.currency, locale) : '—'}
                    </td>
                    <td className="py-3.5 px-4 text-end font-mono tabular-nums text-neutral-800 dark:text-neutral-200">
                      {k ? formatMoney(k.outstandingBalanceMinor, prop.currency, locale) : '—'}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusText status={prop.status} locale={locale} />
                    </td>
                    <td className="py-3.5 px-4 text-end">
                      <button
                        type="button"
                        onClick={() => onSelectProperty(prop.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#8B6B3E] dark:text-[#D1B07C] hover:underline whitespace-nowrap"
                      >
                        <span>{locale === 'ar' ? 'إدارة' : 'Inspect'}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Recent Audit Events */}
      <section className="bg-white dark:bg-[#15181C] border border-neutral-200 dark:border-neutral-800 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-neutral-200 dark:border-neutral-800">
          <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
            {t.auditTitle}
          </h2>
        </div>
        <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
          {snapshot.auditLog.slice(0, 6).map((evt) => (
            <div key={evt.id} className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
              <div>
                <div className="text-neutral-900 dark:text-neutral-100">
                  {locale === 'ar' ? evt.summaryAr : evt.summaryEn}
                </div>
                <div className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                  {evt.actor} · <span className="font-mono">{evt.action}</span> · {evt.target}
                </div>
              </div>
              <div className="text-xs font-mono tabular-nums text-neutral-500 dark:text-neutral-400 shrink-0">
                {formatDateTime(evt.timestamp, locale)}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
