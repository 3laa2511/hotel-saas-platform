import { createSamplePortfolio } from "@/fixtures/property-portfolio";
import { DEMO_PILOT_PROPERTY_ID } from "@/fixtures/properties";

export type DepartmentScope = "central" | "property";
export type DepartmentDeliveryModel = "central" | "shared" | "local" | "external";
export interface DepartmentTemplate { id: string; scope: DepartmentScope; name: { ar: string; en: string }; }
export interface OrganizationDepartment {
  id: string; code: string; templateId: string; scope: DepartmentScope;
  name: { ar: string; en: string }; propertyId?: string; groupName?: string;
  status: "active" | "inactive"; deliveryModel: DepartmentDeliveryModel;
  manager: string; administrativeReportsTo?: string; functionalReportsTo?: string;
}
export interface SharedService {
  id: string; name: { ar: string; en: string }; owner: string;
  deliveryModel: DepartmentDeliveryModel; eligiblePropertyIds: string[];
  status: "active" | "inactive"; serviceHours: string; sla: string;
}
export const DEPARTMENT_TEMPLATES: DepartmentTemplate[] = [
  { id: "finance", scope: "central", name: { ar: "المالية والمحاسبة", en: "Finance & Accounting" } },
  { id: "hr", scope: "central", name: { ar: "الموارد البشرية", en: "Human Resources" } },
  { id: "operations", scope: "central", name: { ar: "العمليات والجودة والمعايير", en: "Operations, Quality & Standards" } },
  { id: "revenue", scope: "central", name: { ar: "الحجوزات والإيرادات والتوزيع", en: "Reservations, Revenue & Distribution" } },
  { id: "procurement", scope: "central", name: { ar: "المشتريات وسلاسل الإمداد", en: "Procurement & Supply Chain" } },
  { id: "it", scope: "central", name: { ar: "تقنية المعلومات والأنظمة", en: "IT & Systems" } },
  { id: "sales", scope: "central", name: { ar: "المبيعات والتسويق وعلاقات الضيوف", en: "Sales, Marketing & Guest Relations" } },
  { id: "audit", scope: "central", name: { ar: "المراجعة الداخلية والامتثال", en: "Internal Audit & Compliance" } },
  { id: "frontOffice", scope: "property", name: { ar: "الاستقبال والمكتب الأمامي", en: "Front Office / Reception" } },
  { id: "localReservations", scope: "property", name: { ar: "الحجوزات المحلية", en: "Local Reservations" } },
  { id: "housekeeping", scope: "property", name: { ar: "التدبير الفندقي", en: "Housekeeping" } },
  { id: "engineering", scope: "property", name: { ar: "الصيانة والهندسة", en: "Maintenance & Engineering" } },
  { id: "foodBeverage", scope: "property", name: { ar: "الأغذية والمشروبات", en: "Food & Beverage" } },
  { id: "stores", scope: "property", name: { ar: "المخازن والمخزون", en: "Stores & Inventory" } },
  { id: "security", scope: "property", name: { ar: "الأمن", en: "Security" } },
  { id: "guestServices", scope: "property", name: { ar: "خدمات الضيوف", en: "Guest Services" } },
  { id: "localFinance", scope: "property", name: { ar: "المالية / أمين الصندوق", en: "Local Finance / Cashier" } },
  { id: "localHR", scope: "property", name: { ar: "شؤون العاملين", en: "Local HR / Personnel" } },
];
export function createOrganizationFixture() {
  const properties = createSamplePortfolio();
  const central = (id: string, templateId: string, code: string, manager: string): OrganizationDepartment => {
    const template = DEPARTMENT_TEMPLATES.find((item) => item.id === templateId)!;
    return { id, code, templateId, scope: "central", name: template.name, status: "active", deliveryModel: "central", manager };
  };
  const local = (id: string, propertyId: string, templateId: string, code: string, manager: string, functionalReportsTo?: string): OrganizationDepartment => {
    const template = DEPARTMENT_TEMPLATES.find((item) => item.id === templateId)!;
    const property = properties.find((item) => item.id === propertyId)!;
    return { id, code, templateId, scope: "property", name: template.name, propertyId, ...(property.groupName ? { groupName: property.groupName } : {}), status: "active", deliveryModel: "local", manager, administrativeReportsTo: "Property General Manager", ...(functionalReportsTo ? { functionalReportsTo } : {}) };
  };
  const departments = [
    central("HQ-FIN", "finance", "HQ-FIN", "Finance Director"),
    central("HQ-HR", "hr", "HQ-HR", "HR Director"),
    central("HQ-OPS", "operations", "HQ-OPS", "Operations Director"),
    central("HQ-REV", "revenue", "HQ-REV", "Revenue Director"),
    central("HQ-PROC", "procurement", "HQ-PROC", "Procurement Director"),
    central("HQ-IT", "it", "HQ-IT", "IT Manager"),
    central("HQ-AUDIT", "audit", "HQ-AUDIT", "Internal Audit Lead"),
    local("PILOT-FRONT", DEMO_PILOT_PROPERTY_ID, "frontOffice", "PILOT-FRONT", "Front Office Manager", "HQ-OPS"),
    local("PILOT-HK", DEMO_PILOT_PROPERTY_ID, "housekeeping", "PILOT-HK", "Housekeeping Manager", "HQ-OPS"),
    local("PILOT-ENG", DEMO_PILOT_PROPERTY_ID, "engineering", "PILOT-ENG", "Engineering Manager", "HQ-OPS"),
    local("PILOT-FNB", DEMO_PILOT_PROPERTY_ID, "foodBeverage", "PILOT-FNB", "F&B Manager"),
    local("PILOT-GUEST", DEMO_PILOT_PROPERTY_ID, "guestServices", "PILOT-GUEST", "Guest Services Lead"),
    local("APT-GUEST", "PROP-002", "guestServices", "APT-GUEST", "Guest Operations Lead", "HQ-OPS"),
    local("APT-HK", "PROP-002", "housekeeping", "APT-HK", "Housekeeping Lead", "HQ-OPS"),
    local("TOUR-HK", "PROP-003", "housekeeping", "TOUR-HK", "Property Services Lead", "HQ-OPS"),
  ];
  const services: SharedService[] = [
    { id: "SVC-IT", name: { ar: "الدعم التقني المركزي", en: "Central IT Support" }, owner: "HQ-IT", deliveryModel: "central", eligiblePropertyIds: properties.map((item) => item.id), status: "active", serviceHours: "Not configured", sla: "Not configured" },
    { id: "SVC-HR", name: { ar: "خدمات الموارد البشرية المشتركة", en: "Shared HR Services" }, owner: "HQ-HR", deliveryModel: "shared", eligiblePropertyIds: [DEMO_PILOT_PROPERTY_ID, "PROP-002"], status: "active", serviceHours: "Not configured", sla: "Not configured" },
    { id: "SVC-PROC", name: { ar: "دعم المشتريات والتوريد", en: "Procurement Support" }, owner: "HQ-PROC", deliveryModel: "central", eligiblePropertyIds: properties.map((item) => item.id), status: "active", serviceHours: "Not configured", sla: "Not configured" },
    { id: "SVC-ENG", name: { ar: "فريق الهندسة المشترك", en: "Shared Engineering Team" }, owner: "HQ-OPS", deliveryModel: "shared", eligiblePropertyIds: [DEMO_PILOT_PROPERTY_ID, "PROP-003"], status: "active", serviceHours: "Not configured", sla: "Not configured" },
  ];
  return { properties, departments, services };
}
