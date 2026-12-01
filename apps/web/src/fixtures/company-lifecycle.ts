export type CompanyLifecycleStatus =
  | "draft" | "provisioning" | "onboarding" | "rollout" | "active" | "paused" | "archived";
export type PropertyLifecycleStatus =
  | "draft" | "configuring" | "ready" | "active" | "temporarilyClosed" | "decommissioned";

export interface CompanyReadiness {
  companyIdentity: boolean; adminContact: boolean; accessReviewed: boolean;
  initialPropertyCreated: boolean; pilotReadiness: boolean; pilotPropertyActive: boolean;
  rolloutApproved: boolean; pauseReasonRecorded: boolean; resumeApproved: boolean;
  propertiesDecommissioned: boolean; dataRetentionApproved: boolean;
}
export interface PropertyReadiness {
  profileCreated: boolean; accommodationCategory: boolean; roomInventory: boolean;
  departmentsConfigured: boolean; managerAssigned: boolean; financePolicies: boolean;
  safetyReview: boolean; operationalSignoff: boolean; userAccessReviewed: boolean;
  frontDeskReady: boolean; reopeningChecklist: boolean; activeStaysClosed: boolean;
  foliosSettled: boolean; recordsRetentionApproved: boolean;
}
export const COMPANY_TRANSITIONS: Record<CompanyLifecycleStatus, readonly CompanyLifecycleStatus[]> = {
  draft: ["provisioning"], provisioning: ["onboarding"], onboarding: ["rollout"],
  rollout: ["active"], active: ["paused"], paused: ["active", "archived"], archived: [],
};
export const PROPERTY_TRANSITIONS: Record<PropertyLifecycleStatus, readonly PropertyLifecycleStatus[]> = {
  draft: ["configuring"], configuring: ["ready"], ready: ["active"],
  active: ["temporarilyClosed"], temporarilyClosed: ["active", "decommissioned"], decommissioned: [],
};
const COMPANY_GATES: Partial<Record<CompanyLifecycleStatus, readonly (keyof CompanyReadiness)[]>> = {
  provisioning: ["companyIdentity", "adminContact"],
  onboarding: ["accessReviewed", "initialPropertyCreated"],
  rollout: ["pilotReadiness"],
  active: ["pilotPropertyActive", "rolloutApproved"],
  paused: ["pauseReasonRecorded"],
  archived: ["propertiesDecommissioned", "dataRetentionApproved"],
};
const PROPERTY_GATES: Partial<Record<PropertyLifecycleStatus, readonly (keyof PropertyReadiness)[]>> = {
  configuring: ["profileCreated"],
  ready: ["accommodationCategory", "roomInventory", "departmentsConfigured", "managerAssigned", "financePolicies", "safetyReview"],
  active: ["operationalSignoff", "userAccessReviewed", "frontDeskReady"],
  decommissioned: ["activeStaysClosed", "foliosSettled", "recordsRetentionApproved"],
};
export function canTransitionCompany(from: CompanyLifecycleStatus, to: CompanyLifecycleStatus, readiness: CompanyReadiness): boolean {
  if (!COMPANY_TRANSITIONS[from].includes(to)) return false;
  return (COMPANY_GATES[to] ?? []).every((gate) => readiness[gate]);
}
export function canTransitionProperty(from: PropertyLifecycleStatus, to: PropertyLifecycleStatus, readiness: PropertyReadiness): boolean {
  if (!PROPERTY_TRANSITIONS[from].includes(to)) return false;
  return (PROPERTY_GATES[to] ?? []).every((gate) => readiness[gate]);
}
export const SAMPLE_COMPANY_READINESS: CompanyReadiness = {
  companyIdentity: true, adminContact: true, accessReviewed: true, initialPropertyCreated: true,
  pilotReadiness: true, pilotPropertyActive: false, rolloutApproved: true,
  pauseReasonRecorded: false, resumeApproved: false, propertiesDecommissioned: false, dataRetentionApproved: false,
};
export const SAMPLE_PROPERTY_READINESS: PropertyReadiness = {
  profileCreated: true, accommodationCategory: true, roomInventory: false, departmentsConfigured: false,
  managerAssigned: true, financePolicies: true, safetyReview: false, operationalSignoff: false,
  userAccessReviewed: true, frontDeskReady: false, reopeningChecklist: false, activeStaysClosed: false,
  foliosSettled: false, recordsRetentionApproved: false,
};
export const COMPANY_LIFECYCLE_LABELS: Record<CompanyLifecycleStatus, { ar: string; en: string }> = {
  draft: { ar: "مسودة", en: "Draft" },
  provisioning: { ar: "تجهيز المنصة", en: "Provisioning" },
  onboarding: { ar: "تهيئة الشركة", en: "Onboarding" },
  rollout: { ar: "الإطلاق التدريجي", en: "Rollout" },
  active: { ar: "نشطة", en: "Active" },
  paused: { ar: "موقوفة إداريًا", en: "Administrative hold" },
  archived: { ar: "مؤرشفة", en: "Archived" },
};
export const PROPERTY_LIFECYCLE_LABELS: Record<PropertyLifecycleStatus, { ar: string; en: string }> = {
  draft: { ar: "مسودة", en: "Draft" },
  configuring: { ar: "قيد الإعداد", en: "Configuring" },
  ready: { ar: "جاهزة للتفعيل", en: "Ready for activation" },
  active: { ar: "تعمل", en: "Active" },
  temporarilyClosed: { ar: "مغلقة مؤقتًا", en: "Temporarily closed" },
  decommissioned: { ar: "خارج التشغيل", en: "Decommissioned" },
};
