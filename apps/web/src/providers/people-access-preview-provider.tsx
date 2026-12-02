/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useMemo, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { createPeopleAccessFixture, type EmployeeRecord, type LoginAccount, type RoleAssignment, type PeopleEvent } from "@/services/people-access";

interface PeopleAccessPreviewValue {
  employees: EmployeeRecord[];
  setEmployees: Dispatch<SetStateAction<EmployeeRecord[]>>;
  accounts: LoginAccount[];
  setAccounts: Dispatch<SetStateAction<LoginAccount[]>>;
  assignments: RoleAssignment[];
  setAssignments: Dispatch<SetStateAction<RoleAssignment[]>>;
  events: PeopleEvent[];
  setEvents: Dispatch<SetStateAction<PeopleEvent[]>>;
}
const Context = createContext<PeopleAccessPreviewValue | null>(null);
/** Shared employee/account preview registry. It is volatile UI state, not identity or authorization. */
export function PeopleAccessPreviewProvider({ children }: { children: ReactNode }) {
  const [seed] = useState(createPeopleAccessFixture);
  const [employees, setEmployees] = useState(seed.employees);
  const [accounts, setAccounts] = useState(seed.accounts);
  const [assignments, setAssignments] = useState(seed.assignments);
  const [events, setEvents] = useState(seed.events);
  const value = useMemo(() => ({ employees, setEmployees, accounts, setAccounts, assignments, setAssignments, events, setEvents }), [employees, accounts, assignments, events]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function usePeopleAccessPreview() {
  const value = useContext(Context);
  if (!value) throw new Error("usePeopleAccessPreview must be used inside PeopleAccessPreviewProvider");
  return value;
}
