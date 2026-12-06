import { useState } from 'react';
import { Plus, Wrench } from 'lucide-react';
import { UI } from '../i18n/translations';
import { api } from '../lib/api';
import type {
  HousekeepingTaskStatus,
  InventoryStatus,
  Locale,
  PlatformSnapshot,
  WorkOrderSeverity,
  WorkOrderStatus,
} from '../types/domain';
import { StatusText } from './StatusText';

interface RoomsEngineeringViewProps {
  snapshot: PlatformSnapshot;
  propertyId: string;
  locale: Locale;
  onSnapshot: (s: PlatformSnapshot) => void;
  onError: (msg: string) => void;
}

export function RoomsEngineeringView({
  snapshot,
  propertyId,
  locale,
  onSnapshot,
  onError,
}: RoomsEngineeringViewProps) {
  const t = UI[locale];
  const [tab, setTab] = useState<'matrix' | 'housekeeping' | 'maintenance'>('matrix');
  const [busyId, setBusyId] = useState<string | null>(null);

  // New work order form
  const [showNewWo, setShowNewWo] = useState(false);
  const [woRoomId, setWoRoomId] = useState<string>('');
  const [woTitle, setWoTitle] = useState('');
  const [woSeverity, setWoSeverity] = useState<WorkOrderSeverity>('medium');

  const rooms = snapshot.rooms.filter((r) => r.propertyId === propertyId);
  const hkTasks = snapshot.housekeepingTasks.filter((k) => k.propertyId === propertyId);
  const workOrders = snapshot.maintenanceOrders.filter((w) => w.propertyId === propertyId);

  async function handleInventoryChange(roomId: string, nextStatus: InventoryStatus) {
    setBusyId(roomId);
    try {
      const { snapshot: next } = await api.updateRoomInventory(roomId, {
        inventoryStatus: nextStatus,
        reason: `Inventory toggled to ${nextStatus}`,
      });
      onSnapshot(next);
    } catch (e) {
      onError(e instanceof Error ? e.message : 'Inventory update failed');
    } finally {
      setBusyId(null);
    }
  }

  async function handleHkTransition(taskId: string, status: HousekeepingTaskStatus) {
    setBusyId(taskId);
    try {
      const { snapshot: next } = await api.updateHousekeepingTask(taskId, { status });
      onSnapshot(next);
    } catch (e) {
      onError(e instanceof Error ? e.message : 'Task update failed');
    } finally {
      setBusyId(null);
    }
  }

  async function handleReportDefectFromHk(taskId: string, roomId: string, roomNumber: string) {
    const title = window.prompt(
      locale === 'ar'
        ? `وصف العطل في الوحدة ${roomNumber}:`
        : `Describe defect found in Unit ${roomNumber}:`
    );
    if (!title?.trim()) return;
    setBusyId(taskId);
    try {
      const { snapshot: next } = await api.createMaintenanceOrder({
        propertyId,
        roomId,
        titleEn: title,
        severity: 'high',
        originTaskId: taskId,
      });
      onSnapshot(next);
    } catch (e) {
      onError(e instanceof Error ? e.message : 'Defect report failed');
    } finally {
      setBusyId(null);
    }
  }

  async function handleWoTransition(woId: string, status: WorkOrderStatus) {
    setBusyId(woId);
    try {
      const { snapshot: next } = await api.updateMaintenanceOrder(woId, { status });
      onSnapshot(next);
    } catch (e) {
      onError(e instanceof Error ? e.message : 'Work order update failed');
    } finally {
      setBusyId(null);
    }
  }

  async function handleCreateWo(e: React.FormEvent) {
    e.preventDefault();
    setBusyId('new-wo');
    try {
      const { snapshot: next } = await api.createMaintenanceOrder({
        propertyId,
        roomId: woRoomId || null,
        titleEn: woTitle,
        severity: woSeverity,
      });
      onSnapshot(next);
      setShowNewWo(false);
      setWoTitle('');
    } catch (e) {
      onError(e instanceof Error ? e.message : 'Work order creation failed');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-200 dark:border-neutral-800 pb-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
            {t.roomBoardTitle}
          </h1>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            {t.roomDimensionsNote}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setWoRoomId(rooms[0]?.id ?? '');
            setShowNewWo(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-[#141619] text-white dark:bg-[#D1B07C] dark:text-[#141619] whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{t.newWorkOrderBtn}</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 bg-neutral-100 dark:bg-neutral-900 rounded-lg w-fit">
        {[
          { key: 'matrix', label: `${t.roomMatrixTab} (${rooms.length})` },
          { key: 'housekeeping', label: `${t.housekeepingTab} (${hkTasks.length})` },
          { key: 'maintenance', label: `${t.maintenanceTab} (${workOrders.length})` },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key as typeof tab)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === item.key
                ? 'bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 shadow-xs'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'matrix' && (
        <div className="bg-white dark:bg-[#15181C] border border-neutral-200 dark:border-neutral-800 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-neutral-200 dark:border-neutral-800 text-xs font-medium text-neutral-500 dark:text-neutral-400 bg-neutral-50/70 dark:bg-neutral-900/40">
                  <th className="text-start py-3 px-4">{locale === 'ar' ? 'الوحدة' : 'Unit'}</th>
                  <th className="text-start py-3 px-4">{locale === 'ar' ? 'الفئة' : 'Category'}</th>
                  <th className="text-start py-3 px-4">{locale === 'ar' ? 'الإشغال' : 'Occupancy'}</th>
                  <th className="text-start py-3 px-4">{locale === 'ar' ? 'التدبير الفندقي' : 'Housekeeping'}</th>
                  <th className="text-start py-3 px-4">{locale === 'ar' ? 'الصيانة' : 'Maintenance'}</th>
                  <th className="text-start py-3 px-4">{locale === 'ar' ? 'المخزون (البيع)' : 'Sellable Inventory'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                {rooms.map((rm) => {
                  const rt = snapshot.roomTypes.find((r) => r.id === rm.roomTypeId);
                  return (
                    <tr key={rm.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-900/40">
                      <td className="py-3 px-4 font-mono font-semibold text-neutral-900 dark:text-neutral-100">
                        {rm.roomNumber}
                        <div className="text-xs font-sans font-normal text-neutral-500">
                          {locale === 'ar' ? rm.buildingAr : rm.buildingEn} · Fl {rm.floor}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-neutral-700 dark:text-neutral-300">
                        {rt ? (locale === 'ar' ? rt.nameAr : rt.nameEn) : ''}
                      </td>
                      <td className="py-3 px-4">
                        <StatusText status={rm.occupancyStatus} locale={locale} />
                      </td>
                      <td className="py-3 px-4">
                        <StatusText status={rm.housekeepingStatus} locale={locale} />
                      </td>
                      <td className="py-3 px-4">
                        <StatusText status={rm.maintenanceStatus} locale={locale} />
                      </td>
                      <td className="py-3 px-4">
                        <select
                          disabled={busyId === rm.id}
                          value={rm.inventoryStatus}
                          onChange={(e) => handleInventoryChange(rm.id, e.target.value as InventoryStatus)}
                          className="rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-2.5 py-1 text-xs"
                        >
                          <option value="active">{locale === 'ar' ? 'متاح للبيع' : 'Sellable'}</option>
                          <option value="closed">{locale === 'ar' ? 'مغلق يدوياً' : 'Closed'}</option>
                          <option value="out_of_service">{locale === 'ar' ? 'خارج الخدمة' : 'Out of Service'}</option>
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'housekeeping' && (
        <div className="bg-white dark:bg-[#15181C] border border-neutral-200 dark:border-neutral-800 rounded-lg divide-y divide-neutral-200 dark:divide-neutral-800">
          {hkTasks.length === 0 ? (
            <div className="p-8 text-center text-sm text-neutral-500">
              {locale === 'ar' ? 'لا توجد مهام تدبير فندقي حالياً.' : 'No active housekeeping tasks in this property.'}
            </div>
          ) : (
            hkTasks.map((task) => (
              <div key={task.id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-semibold text-neutral-900 dark:text-neutral-100">
                      {locale === 'ar' ? `وحدة ${task.roomNumber}` : `Unit ${task.roomNumber}`}
                    </span>
                    <StatusText status={task.status} locale={locale} />
                    <span className="text-xs text-neutral-500 uppercase">{task.priority}</span>
                  </div>
                  <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">{task.notes}</p>
                  <div className="mt-1 text-xs text-neutral-500">
                    {task.assigneeName} · {task.taskType}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {task.status !== 'in_progress' && task.status !== 'clean' && (
                    <button
                      type="button"
                      disabled={busyId === task.id}
                      onClick={() => handleHkTransition(task.id, 'in_progress')}
                      className="px-3 py-1.5 text-xs font-medium rounded-md border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                    >
                      {locale === 'ar' ? 'بدء التنظيف' : 'Start'}
                    </button>
                  )}
                  {(task.status === 'pending' || task.status === 'in_progress' || task.status === 'reclean_required') && (
                    <button
                      type="button"
                      disabled={busyId === task.id}
                      onClick={() => handleHkTransition(task.id, 'inspection')}
                      className="px-3 py-1.5 text-xs font-medium rounded-md bg-amber-700 text-white hover:bg-amber-800"
                    >
                      {locale === 'ar' ? 'إرسال للفحص' : 'To Inspection'}
                    </button>
                  )}
                  {task.status === 'inspection' && (
                    <>
                      <button
                        type="button"
                        disabled={busyId === task.id}
                        onClick={() => handleHkTransition(task.id, 'clean')}
                        className="px-3 py-1.5 text-xs font-medium rounded-md bg-emerald-700 text-white hover:bg-emerald-800"
                      >
                        {locale === 'ar' ? 'اعتماد النظافة' : 'Pass Inspection'}
                      </button>
                      <button
                        type="button"
                        disabled={busyId === task.id}
                        onClick={() => handleHkTransition(task.id, 'reclean_required')}
                        className="px-3 py-1.5 text-xs font-medium rounded-md border border-rose-300 text-rose-700 hover:bg-rose-50"
                      >
                        {locale === 'ar' ? 'إعادة تنظيف' : 'Fail / Re-clean'}
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    disabled={busyId === task.id}
                    onClick={() => handleReportDefectFromHk(task.id, task.roomId, task.roomNumber)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-md border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                  >
                    <Wrench className="w-3.5 h-3.5" />
                    <span>{t.reportDefectBtn}</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'maintenance' && (
        <div className="bg-white dark:bg-[#15181C] border border-neutral-200 dark:border-neutral-800 rounded-lg divide-y divide-neutral-200 dark:divide-neutral-800">
          {workOrders.length === 0 ? (
            <div className="p-8 text-center text-sm text-neutral-500">
              {locale === 'ar' ? 'لا توجد أوامر صيانة مسجلة.' : 'No maintenance work orders in this property.'}
            </div>
          ) : (
            workOrders.map((wo) => (
              <div key={wo.id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs text-neutral-500">{wo.id}</span>
                    <span className="font-medium text-neutral-900 dark:text-neutral-100">{wo.locationLabel}</span>
                    <StatusText status={wo.status} locale={locale} />
                  </div>
                  <div className="mt-1 text-sm text-neutral-800 dark:text-neutral-200">
                    {locale === 'ar' ? wo.titleAr : wo.titleEn}
                  </div>
                  <div className="mt-1 text-xs text-neutral-500">
                    {wo.assigneeName} · Severity: {wo.severity}
                    {wo.originTaskId ? ` · Origin HK: ${wo.originTaskId}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {wo.status === 'reported' && (
                    <button
                      type="button"
                      disabled={busyId === wo.id}
                      onClick={() => handleWoTransition(wo.id, 'in_progress')}
                      className="px-3 py-1.5 text-xs font-medium rounded-md border border-neutral-300 dark:border-neutral-700"
                    >
                      {locale === 'ar' ? 'بدء العمل' : 'Start Work'}
                    </button>
                  )}
                  {(wo.status === 'reported' || wo.status === 'in_progress') && (
                    <button
                      type="button"
                      disabled={busyId === wo.id}
                      onClick={() => handleWoTransition(wo.id, 'resolved')}
                      className="px-3 py-1.5 text-xs font-medium rounded-md bg-emerald-700 text-white hover:bg-emerald-800"
                    >
                      {locale === 'ar' ? 'إغلاق وتم الإصلاح' : 'Mark Resolved'}
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* New Work Order Modal */}
      {showNewWo && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateWo}
            className="bg-white dark:bg-[#15181C] border border-neutral-200 dark:border-neutral-800 rounded-lg max-w-md w-full p-6 space-y-4"
          >
            <h2 className="text-base font-semibold">{t.newWorkOrderBtn}</h2>
            <label className="block text-sm">
              <span className="text-xs text-neutral-500">{locale === 'ar' ? 'الوحدة / الموقع' : 'Target Unit (optional)'}</span>
              <select
                value={woRoomId}
                onChange={(e) => setWoRoomId(e.target.value)}
                className="mt-1 w-full rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2"
              >
                <option value="">{locale === 'ar' ? 'منطقة عامة / مرافق' : 'Common Area / MEP'}</option>
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    Unit {r.roomNumber} (Fl {r.floor})
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              <span className="text-xs text-neutral-500">{locale === 'ar' ? 'وصف العطل' : 'Issue Description'}</span>
              <input
                type="text"
                required
                value={woTitle}
                onChange={(e) => setWoTitle(e.target.value)}
                placeholder="e.g. Bathroom mixer valve leak"
                className="mt-1 w-full rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2"
              />
            </label>
            <label className="block text-sm">
              <span className="text-xs text-neutral-500">{locale === 'ar' ? 'الأولوية' : 'Severity'}</span>
              <select
                value={woSeverity}
                onChange={(e) => setWoSeverity(e.target.value as WorkOrderSeverity)}
                className="mt-1 w-full rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowNewWo(false)} className="px-4 py-2 text-sm rounded-md border border-neutral-300 dark:border-neutral-700">
                {t.cancel}
              </button>
              <button type="submit" disabled={busyId === 'new-wo'} className="px-4 py-2 text-sm font-medium rounded-md bg-[#141619] text-white dark:bg-[#D1B07C] dark:text-[#141619]">
                {t.save}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
