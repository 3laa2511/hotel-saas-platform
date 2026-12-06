import { useEffect, useState } from 'react';
import {
  Building2,
  ClipboardCheck,
  FileText,
  Globe,
  Hotel,
  LayoutDashboard,
  Menu,
  Moon,
  QrCode,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { ROLE_LABELS, UI } from './i18n/translations';
import { api } from './lib/api';
import type { Locale, PlatformSnapshot, WorkspaceRole } from './types/domain';
import { AuditLogView, PlatformControlView } from './components/AuditAndPlatformView';
import { FolioCashierView } from './components/FolioCashierView';
import { FrontDeskView } from './components/FrontDeskView';
import { GroupOverview } from './components/GroupOverview';
import { GuestPortalView } from './components/GuestPortalView';
import { RoomsEngineeringView } from './components/RoomsEngineeringView';

type NavKey =
  | 'overview'
  | 'front_desk'
  | 'folios'
  | 'rooms_ops'
  | 'guest_portal'
  | 'audit'
  | 'platform';

const ROLE_DEFAULT_VIEW: Record<WorkspaceRole, NavKey> = {
  group_owner: 'overview',
  property_manager: 'front_desk',
  front_desk: 'front_desk',
  housekeeping_maintenance: 'rooms_ops',
  guest_portal: 'guest_portal',
  platform_admin: 'platform',
};

const ROLE_ALLOWED_VIEWS: Record<WorkspaceRole, NavKey[]> = {
  group_owner: ['overview', 'front_desk', 'folios', 'rooms_ops', 'guest_portal', 'audit'],
  property_manager: ['front_desk', 'folios', 'rooms_ops', 'guest_portal', 'audit'],
  front_desk: ['front_desk', 'folios', 'rooms_ops', 'guest_portal'],
  housekeeping_maintenance: ['rooms_ops', 'guest_portal'],
  guest_portal: ['guest_portal'],
  platform_admin: ['platform', 'overview', 'audit'],
};

export function App() {
  const [locale, setLocale] = useState<Locale>('en');
  const [darkMode, setDarkMode] = useState(false);
  const [role, setRole] = useState<WorkspaceRole>('group_owner');
  const [propertyId, setPropertyId] = useState<string>('prop-riyadh');
  const [activeView, setActiveView] = useState<NavKey>('overview');
  const [selectedFolioId, setSelectedFolioId] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [snapshot, setSnapshot] = useState<PlatformSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const t = UI[locale];

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
  }, [locale]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  async function loadInitial() {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await api.getSnapshot();
      setSnapshot(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load platform state');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadInitial();
  }, []);

  function handleRoleChange(nextRole: WorkspaceRole) {
    setRole(nextRole);
    const allowed = ROLE_ALLOWED_VIEWS[nextRole];
    if (!allowed.includes(activeView)) {
      setActiveView(ROLE_DEFAULT_VIEW[nextRole]);
    }
  }

  const navItems: { key: NavKey; label: string; icon: typeof LayoutDashboard }[] = [
    { key: 'overview', label: t.navOverview, icon: Building2 },
    { key: 'front_desk', label: t.navFrontDesk, icon: Hotel },
    { key: 'folios', label: t.navFolios, icon: FileText },
    { key: 'rooms_ops', label: t.navRoomsOps, icon: ClipboardCheck },
    { key: 'guest_portal', label: t.navGuestPortal, icon: QrCode },
    { key: 'audit', label: t.navAudit, icon: ShieldCheck },
    { key: 'platform', label: t.navPlatform, icon: LayoutDashboard },
  ];

  const allowedNav = navItems.filter((n) => ROLE_ALLOWED_VIEWS[role].includes(n.key));
  const activeProperty = snapshot?.properties.find((p) => p.id === propertyId) ?? snapshot?.properties[0];

  return (
    <div className="min-h-screen flex bg-[#FAF9F6] text-[#141619] dark:bg-[#0E1114] dark:text-[#F4F3EF]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col border-e border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#13161A] shrink-0">
        <div className="h-16 px-5 flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800">
          <span className="font-display font-bold text-lg tracking-tight whitespace-nowrap">
            {t.brandName}
          </span>
        </div>

        {/* Workspace Role & Property Context */}
        <div className="p-4 space-y-3 border-b border-neutral-200 dark:border-neutral-800">
          <label className="block">
            <span className="text-[11px] font-medium text-neutral-500">{t.roleSwitcher}</span>
            <select
              value={role}
              onChange={(e) => handleRoleChange(e.target.value as WorkspaceRole)}
              className="mt-1 w-full rounded-md border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 px-2.5 py-1.5 text-xs font-medium"
            >
              {(Object.keys(ROLE_LABELS) as WorkspaceRole[]).map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r][locale]}
                </option>
              ))}
            </select>
          </label>

          {snapshot && (
            <label className="block">
              <span className="text-[11px] font-medium text-neutral-500">{t.propertySwitcher}</span>
              <select
                value={propertyId}
                onChange={(e) => setPropertyId(e.target.value)}
                className="mt-1 w-full rounded-md border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 px-2.5 py-1.5 text-xs font-medium"
              >
                {snapshot.properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {locale === 'ar' ? p.nameAr : p.nameEn}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {allowedNav.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveView(item.key)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#F3EFE8] text-[#7A5D33] dark:bg-[#231F18] dark:text-[#E2C697]'
                    : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-neutral-200 dark:border-neutral-800 text-xs text-neutral-500">
          {locale === 'ar' ? snapshot?.tenantControl.companyNameAr : snapshot?.tenantControl.companyNameEn ?? t.companyName}
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden bg-black/50 flex">
          <div className="w-72 bg-white dark:bg-[#13161A] h-full p-4 flex flex-col space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-3">
              <span className="font-display font-bold text-base">{t.brandName}</span>
              <button type="button" onClick={() => setMobileNavOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3">
              <select
                value={role}
                onChange={(e) => handleRoleChange(e.target.value as WorkspaceRole)}
                className="w-full rounded-md border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 px-2.5 py-2 text-xs"
              >
                {(Object.keys(ROLE_LABELS) as WorkspaceRole[]).map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r][locale]}
                  </option>
                ))}
              </select>
              {snapshot && (
                <select
                  value={propertyId}
                  onChange={(e) => setPropertyId(e.target.value)}
                  className="w-full rounded-md border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 px-2.5 py-2 text-xs"
                >
                  {snapshot.properties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {locale === 'ar' ? p.nameAr : p.nameEn}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <nav className="space-y-1 flex-1">
              {allowedNav.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setActiveView(item.key);
                      setMobileNavOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                      activeView === item.key
                        ? 'bg-[#F3EFE8] text-[#7A5D33] dark:bg-[#231F18] dark:text-[#E2C697]'
                        : 'text-neutral-700 dark:text-neutral-300'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean 3-zone Top Header */}
        <header className="h-16 px-4 sm:px-6 border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#13161A] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 rounded-md border border-neutral-200 dark:border-neutral-800"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="text-sm font-medium text-neutral-700 dark:text-neutral-200 truncate">
              {activeProperty ? (locale === 'ar' ? activeProperty.nameAr : activeProperty.nameEn) : t.companyName}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setLocale((l) => (l === 'en' ? 'ar' : 'en'))}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{t.languageToggle}</span>
            </button>
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              className="p-2 rounded-md border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              aria-label={t.darkMode}
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Error toast/banner */}
        {errorMsg && (
          <div className="mx-4 sm:mx-6 mt-4 p-3.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 flex items-center justify-between gap-3 text-sm text-rose-800 dark:text-rose-200">
            <span>{errorMsg}</span>
            <button type="button" onClick={() => setErrorMsg(null)} className="text-xs font-medium underline">
              {t.close}
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {loading || !snapshot ? (
            <div className="space-y-4 py-12 text-center text-sm text-neutral-500">
              {t.loading}
            </div>
          ) : (
            <>
              {activeView === 'overview' && (
                <GroupOverview
                  snapshot={snapshot}
                  locale={locale}
                  onSelectProperty={(id) => {
                    setPropertyId(id);
                    setActiveView('front_desk');
                  }}
                />
              )}
              {activeView === 'front_desk' && (
                <FrontDeskView
                  snapshot={snapshot}
                  propertyId={propertyId}
                  locale={locale}
                  onSnapshot={(s) => {
                    setErrorMsg(null);
                    setSnapshot(s);
                  }}
                  onOpenFolio={(fId) => {
                    setSelectedFolioId(fId);
                    setActiveView('folios');
                  }}
                  onError={setErrorMsg}
                />
              )}
              {activeView === 'folios' && (
                <FolioCashierView
                  snapshot={snapshot}
                  propertyId={propertyId}
                  selectedFolioId={selectedFolioId}
                  onSelectFolio={setSelectedFolioId}
                  locale={locale}
                  onSnapshot={(s) => {
                    setErrorMsg(null);
                    setSnapshot(s);
                  }}
                  onError={setErrorMsg}
                />
              )}
              {activeView === 'rooms_ops' && (
                <RoomsEngineeringView
                  snapshot={snapshot}
                  propertyId={propertyId}
                  locale={locale}
                  onSnapshot={(s) => {
                    setErrorMsg(null);
                    setSnapshot(s);
                  }}
                  onError={setErrorMsg}
                />
              )}
              {activeView === 'guest_portal' && (
                <GuestPortalView
                  snapshot={snapshot}
                  propertyId={propertyId}
                  onSelectProperty={setPropertyId}
                  locale={locale}
                  onSnapshot={(s) => {
                    setErrorMsg(null);
                    setSnapshot(s);
                  }}
                  onError={setErrorMsg}
                />
              )}
              {activeView === 'audit' && <AuditLogView snapshot={snapshot} locale={locale} />}
              {activeView === 'platform' && (
                <PlatformControlView
                  snapshot={snapshot}
                  locale={locale}
                  onSnapshot={(s) => {
                    setErrorMsg(null);
                    setSnapshot(s);
                  }}
                  onError={setErrorMsg}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
