export type AccommodationType = "hotel" | "servicedApartments" | "resort" | "touristUnits" | "guesthouse" | "other";
export type PropertyStatus = "draft" | "configuring" | "ready" | "active" | "temporarilyClosed" | "decommissioned";
export type PropertySetupKey = "profile" | "accommodationType" | "location" | "buildings" | "inventory" | "departments" | "manager" | "finance" | "safety" | "access" | "operations";
export interface PortfolioProperty {
  id: string; code: string; name: { ar: string; en: string }; city: { ar: string; en: string };
  groupName?: string; accommodationType: AccommodationType; status: PropertyStatus;
  currency: string; timeZone: string; buildings: number; units: number; rooms: number; beds: number;
  setup: Record<PropertySetupKey, boolean>;
}
export const ACCOMMODATION_TYPES: { value: AccommodationType; ar: string; en: string }[] = [
  { value: "hotel", ar: "فندق", en: "Hotel" },
  { value: "servicedApartments", ar: "شقق فندقية", en: "Serviced apartments" },
  { value: "resort", ar: "منتجع", en: "Resort" },
  { value: "touristUnits", ar: "وحدات / شاليهات سياحية", en: "Tourist units / chalets" },
  { value: "guesthouse", ar: "بيت ضيافة / نُزل", en: "Guesthouse" },
  { value: "other", ar: "نوع إقامة آخر", en: "Other accommodation" },
];
export const PROPERTY_STATUS_LABELS: Record<PropertyStatus, { ar: string; en: string }> = {
  draft: { ar: "مسودة", en: "Draft" },
  configuring: { ar: "قيد التجهيز", en: "Configuring" },
  ready: { ar: "جاهز للتفعيل", en: "Ready" },
  active: { ar: "يعمل", en: "Active" },
  temporarilyClosed: { ar: "مغلق مؤقتًا", en: "Temporarily closed" },
  decommissioned: { ar: "خارج التشغيل", en: "Decommissioned" },
};
export const PROPERTY_SETUP_ITEMS: { key: PropertySetupKey; ar: string; en: string }[] = [
  { key: "profile", ar: "الاسم والرمز والملف الأساسي", en: "Name, code and core profile" },
  { key: "accommodationType", ar: "فئة الإقامة وتصنيف العقار", en: "Accommodation type and category" },
  { key: "location", ar: "العنوان والمنطقة الزمنية والعملة", en: "Address, time zone and currency" },
  { key: "buildings", ar: "المباني والأدوار والهيكل المادي", en: "Buildings, floors and physical structure" },
  { key: "inventory", ar: "الوحدات والغرف والأسِرّة والسعة", en: "Units, rooms, beds and capacity" },
  { key: "departments", ar: "الأقسام وقوالب التشغيل المناسبة", en: "Applicable departments and operating templates" },
  { key: "manager", ar: "تعيين مدير العقار والمسؤولين", en: "Property manager and accountable leads assigned" },
  { key: "finance", ar: "العملة والسياسات المالية واليوم التشغيلي", en: "Currency, finance policies and business day" },
  { key: "safety", ar: "مراجعة السلامة والمتطلبات المحلية", en: "Safety and local requirements reviewed" },
  { key: "access", ar: "حسابات المستخدمين ونطاقات الوصول", en: "User accounts and access scopes reviewed" },
  { key: "operations", ar: "اعتماد جاهزية التشغيل والاستقبال", en: "Operations and front desk readiness approved" },
];
const emptySetup = (): Record<PropertySetupKey, boolean> => ({
  profile: true, accommodationType: true, location: true, buildings: false, inventory: false,
  departments: false, manager: false, finance: false, safety: false, access: false, operations: false,
});
export function createSamplePortfolio(): PortfolioProperty[] {
  const complete = { ...emptySetup(), buildings: true, inventory: true, departments: true, manager: true, finance: true, safety: true, access: true, operations: true };
  const pilotSetup = { ...emptySetup(), buildings: true, inventory: true, departments: true, manager: true, finance: true, safety: true, access: true };
  return [
    { id: "demo-pilot-property", code: "PILOT-01", name: { ar: "الفندق التجريبي", en: "Pilot Property" }, city: { ar: "موقع تجريبي", en: "Sample location" }, groupName: "Pilot", accommodationType: "hotel", status: "active", currency: "EGP", timeZone: "Africa/Cairo", buildings: 2, units: 0, rooms: 120, beds: 180, setup: complete },
    { id: "PROP-002", code: "PROP-002", name: { ar: "الشقق الفندقية التجريبية", en: "Sample Serviced Apartments" }, city: { ar: "منطقة تجريبية أخرى", en: "Another sample region" }, groupName: "Urban portfolio", accommodationType: "servicedApartments", status: "configuring", currency: "EGP", timeZone: "Africa/Cairo", buildings: 1, units: 24, rooms: 48, beds: 72, setup: pilotSetup },
    { id: "PROP-003", code: "PROP-003", name: { ar: "الوحدات السياحية التجريبية", en: "Sample Tourist Units" }, city: { ar: "منطقة ساحلية تجريبية", en: "Sample coastal region" }, accommodationType: "touristUnits", status: "draft", currency: "EGP", timeZone: "Africa/Cairo", buildings: 0, units: 12, rooms: 24, beds: 36, setup: emptySetup() },
  ];
}
