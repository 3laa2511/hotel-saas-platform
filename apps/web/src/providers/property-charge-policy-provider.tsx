/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useMemo, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import type { QuoteChargeRule } from "@/fixtures/revenue-management";

export interface PropertyChargePolicy {
  propertyId: string;
  currency: string;
  taxes: QuoteChargeRule[] | null;
  fees: QuoteChargeRule[] | null;
  updatedAt: string;
}

interface ChargePolicyContextValue {
  policies: PropertyChargePolicy[];
  setPolicies: Dispatch<SetStateAction<PropertyChargePolicy[]>>;
  getPolicy: (propertyId: string) => PropertyChargePolicy | undefined;
  savePolicy: (policy: PropertyChargePolicy) => void;
}

const Context = createContext<ChargePolicyContextValue | null>(null);

/** Shared local preview state. Empty state is deliberately unconfigured, never zero-tax by default. */
export function PropertyChargePolicyProvider({ children }: { children: ReactNode }) {
  const [policies, setPolicies] = useState<PropertyChargePolicy[]>([]);
  const value = useMemo<ChargePolicyContextValue>(() => ({
    policies,
    setPolicies,
    getPolicy: (propertyId) => policies.find((policy) => policy.propertyId === propertyId),
    savePolicy: (policy) => setPolicies((current) => current.some((item) => item.propertyId === policy.propertyId)
      ? current.map((item) => item.propertyId === policy.propertyId ? policy : item)
      : [...current, policy]),
  }), [policies]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function usePropertyChargePolicies() {
  const context = useContext(Context);
  if (!context) throw new Error("usePropertyChargePolicies must be used inside PropertyChargePolicyProvider");
  return context;
}
