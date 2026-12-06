import { DEPARTMENT_TEMPLATES, type OrganizationDepartment, type SharedService } from "@/fixtures/organization-structure";

/**
 * Organization structure service boundary.
 *
 * The current implementation is fixture-backed and local-preview only.
 * Persisted department, reporting-line and shared-service changes must be
 * authorized and audited by the backend before they become operational.
 */
export {
  createOrganizationFixture,
  DEPARTMENT_TEMPLATES,
  type DepartmentScope,
  type DepartmentDeliveryModel,
  type DepartmentTemplate,
  type OrganizationDepartment,
  type SharedService,
} from "@/fixtures/organization-structure";


export type OrganizationValidationError =
  | "duplicate_department_code"
  | "unknown_department_template"
  | "department_template_scope_mismatch"
  | "property_required"
  | "unknown_property"
  | "central_department_cannot_be_property_bound"
  | "service_name_required"
  | "service_owner_must_be_active_central_department"
  | "service_property_required"
  | "duplicate_service_property"
  | "unknown_service_property";

export function validateOrganizationDepartment(
  candidate: OrganizationDepartment,
  departments: OrganizationDepartment[],
  propertyIds: string[],
): OrganizationValidationError | null {
  if (departments.some((item) => item.id !== candidate.id && item.code.trim().toLowerCase() === candidate.code.trim().toLowerCase())) {
    return "duplicate_department_code";
  }
  const template = DEPARTMENT_TEMPLATES.find((item) => item.id === candidate.templateId);
  if (!template) return "unknown_department_template";
  if (template.scope !== candidate.scope) return "department_template_scope_mismatch";
  if (candidate.scope === "central") {
    return candidate.propertyId ? "central_department_cannot_be_property_bound" : null;
  }
  if (!candidate.propertyId) return "property_required";
  if (!propertyIds.includes(candidate.propertyId)) return "unknown_property";
  return null;
}

export function validateSharedService(
  candidate: SharedService,
  departments: OrganizationDepartment[],
  propertyIds: string[],
): OrganizationValidationError | null {
  if (!candidate.name.ar.trim() || !candidate.name.en.trim()) return "service_name_required";
  const owner = departments.find((item) => item.id === candidate.owner);
  if (!owner || owner.scope !== "central" || owner.status !== "active") {
    return "service_owner_must_be_active_central_department";
  }
  if (candidate.eligiblePropertyIds.length === 0) return "service_property_required";
  if (new Set(candidate.eligiblePropertyIds).size !== candidate.eligiblePropertyIds.length) return "duplicate_service_property";
  if (candidate.eligiblePropertyIds.some((id) => !propertyIds.includes(id))) return "unknown_service_property";
  return null;
}
