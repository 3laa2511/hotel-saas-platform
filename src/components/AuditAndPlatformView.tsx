import { useState } from 'react';
import { UI } from '../i18n/translations';
import { api } from '../lib/api';
import { formatDateTime } from '../lib/format';
import type { Locale, PlatformSnapshot, PlatformTenantControl } from '../types/domain';
import { StatusText } from './StatusText';

interface AuditViewProps {
  snapshot: PlatformSnapshot;
  locale: Locale;
}

export function AuditLogView({ snapshot, locale }: AuditViewProps) {
  const t = UI[locale];
  const [actionFilter, setActionFilter] = useState('all');

  const actions = Array.from(new Set(snapshot.auditLog.map((a) => a.action)));
  const items = snapshot.auditLog.filter((a) => actionFilter === 'all' || a.action === actionFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-200 dark:border-neutral-800 pb-4">
        <h1 className="text-2xl font-semibold tracking-tight">{t.auditTitle}</h1>
        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#15181C] px-3 py-1.5 text-xs font-mono"
        >
          <option value="all">{t.all} ({snapshot.auditLog.length})</option>
          {actions.map((act) => (
            <option key={act} value={act}>{act}</option>
          ))}
        </select>
      </div>

      <div className="bg-white dark:bg-[#15181C] border border-neutral-200 dark:border-neutral-800 rounded-lg divide-y divide-neutral-200 dark:divide-neutral-800">
        {items.map((evt) => (
          <div key={evt.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
            <div>
              <div className="font-medium text-neutral-900 dark:text-neutral-100">
                {locale === 'ar' ? evt.summaryAr : evt.summaryEn}
              </div>
              <div className="mt-1 text-xs text-neutral-500 font-mono">
                {evt.actor} ({evt.role}) · {evt.action} · {evt.target}
              </div>
            </div>
            <div className="text-xs font-mono tabular-nums text-neutral-500 shrink-0">
              {formatDateTime(evt.timestamp, locale)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

interface PlatformControlViewProps {
  snapshot: PlatformSnapshot;
  locale: Locale;
  onSnapshot: (s: PlatformSnapshot) => void;
  onError: (msg: string) => void;
}

export function PlatformControlView({ snapshot, locale, onSnapshot, onError }: PlatformControlViewProps) {
  const t = UI[locale];
  const tc = snapshot.tenantControl;

  const [trialStatus, setTrialStatus] = useState<PlatformTenantControl['trialStatus']>(tc.trialStatus);
  const [maxProperties, setMaxProperties] = useState(tc.maxProperties);
  const [maxRooms, setMaxRooms] = useState(tc.maxRooms);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const { snapshot: next } = await api.updatePlatformControl({
        trialStatus,
        maxProperties,
        maxRooms,
        overrideReason: reason,
      });
      onSnapshot(next);
      setReason('');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Platform update failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-neutral-200 dark:border-neutral-800 pb-4">
        <h1 className="text-2xl font-semibold tracking-tight">{t.platformTitle}</h1>
        <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">{t.platformSub}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white dark:bg-[#15181C] border border-neutral-200 dark:border-neutral-800 rounded-lg p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">
              {locale === 'ar' ? tc.companyNameAr : tc.companyNameEn}
            </h2>
            <StatusText status={tc.trialStatus} locale={locale} />
          </div>

          <dl className="grid grid-cols-2 gap-4 text-sm border-t border-neutral-200 dark:border-neutral-800 pt-4">
            <div>
              <dt className="text-xs text-neutral-500">{locale === 'ar' ? 'المدة التجريبية / السماح' : 'Default Trial / Grace'}</dt>
              <dd className="font-mono mt-0.5">{tc.trialDays}d + {tc.graceDays}d</dd>
            </div>
            <div>
              <dt className="text-xs text-neutral-500">{locale === 'ar' ? 'الحد الأقصى للمنشآت' : 'Entitlement Caps'}</dt>
              <dd className="font-mono mt-0.5">{tc.maxProperties} properties · {tc.maxRooms} units</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-xs text-neutral-500">{locale === 'ar' ? 'آخر سبب تجاوز موثق' : 'Active Override Reason'}</dt>
              <dd className="mt-0.5 text-neutral-700 dark:text-neutral-300">{tc.overrideReason}</dd>
            </div>
          </dl>
        </div>

        <form onSubmit={handleSave} className="lg:col-span-6 bg-white dark:bg-[#15181C] border border-neutral-200 dark:border-neutral-800 rounded-lg p-6 space-y-4">
          <h2 className="text-base font-semibold">
            {locale === 'ar' ? 'تعديل صلاحيات العميل (مسجل بالتدقيق)' : 'Audited Entitlement & Rollout Override'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <label className="block sm:col-span-2">
              <span className="text-xs text-neutral-500">{locale === 'ar' ? 'حالة الإطلاق' : 'Rollout / Trial Status'}</span>
              <select
                value={trialStatus}
                onChange={(e) => setTrialStatus(e.target.value as PlatformTenantControl['trialStatus'])}
                className="mt-1 w-full rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2"
              >
                <option value="waived_rollout">Waived for Rollout Continuity</option>
                <option value="active_trial">14-Day Trial</option>
                <option value="grace_period">7-Day Grace Period</option>
                <option value="active_contract">Active Enterprise Agreement</option>
              </select>
            </label>
            <label className="block">
              <span className="text-xs text-neutral-500">{locale === 'ar' ? 'حد المنشآت' : 'Max Properties'}</span>
              <input type="number" min={1} max={500} value={maxProperties} onChange={(e) => setMaxProperties(Number(e.target.value))} className="mt-1 w-full rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2 font-mono" />
            </label>
            <label className="block">
              <span className="text-xs text-neutral-500">{locale === 'ar' ? 'حد الغرف' : 'Max Units'}</span>
              <input type="number" min={10} max={50000} value={maxRooms} onChange={(e) => setMaxRooms(Number(e.target.value))} className="mt-1 w-full rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2 font-mono" />
            </label>
            <label className="block sm:col-span-2">
              <span className="text-xs text-neutral-500">{locale === 'ar' ? 'سبب التعديل (إلزامي)' : 'Override Reason (Required for Audit Log)'}</span>
              <input type="text" required value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Extending pilot evaluation for AlUla opening" className="mt-1 w-full rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2" />
            </label>
          </div>
          <button
            type="submit"
            disabled={busy}
            className="px-4 py-2 text-sm font-medium rounded-lg bg-[#141619] text-white dark:bg-[#D1B07C] dark:text-[#141619]"
          >
            {t.save}
          </button>
        </form>
      </div>
    </div>
  );
}
