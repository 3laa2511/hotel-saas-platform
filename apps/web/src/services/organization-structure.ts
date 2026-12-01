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
