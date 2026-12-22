// Build-time switch only. Database grants still authorize every operation.
// Enable only after migration 124 and reconciliation of opening balances.
export const extendedFinance = import.meta.env["VITE_HOTEL_FINANCE_ACCOUNTS"] === "true";
