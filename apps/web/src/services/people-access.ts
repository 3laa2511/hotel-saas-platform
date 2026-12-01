/**
 * People and access domain boundary.
 *
 * The current employee/account registry is preview data. Authorization must be
 * enforced by the backend when persistence and real sessions are introduced.
 */
export { createPeopleAccessFixture } from "@/fixtures/people-access";
export type {
  AccountStatus,
  AssignmentStatus,
  EmployeeRecord,
  EmploymentStatus,
  LoginAccount,
  PeopleEvent,
  RoleAssignment,
} from "@/fixtures/people-access";
