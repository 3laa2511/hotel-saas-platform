import type {CostAllocation} from "@/services/cost-center-preview";
import type {BudgetVersion} from "@/services/budget-preview";
import type {PayableMapping} from "@/services/payable-gl-mapping";
import type {CollectionMapping} from "@/services/collection-gl-mapping";
import type {RevenueMapping} from "@/services/revenue-gl-mapping";
import type {SettlementMapping} from "@/services/settlement-gl-mapping";
/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, type ReactNode } from "react";
import { useWorkspace } from "@/providers/workspace-provider";
import type { ChartAccountPreview, JournalEntry } from "@/services/accounting-ledger";
import type { LocalPeriod } from "@/services/local-finance-ledger";
function useFinanceState() {
 const [accounts,setAccounts] = useState<ChartAccountPreview[]>([]);
 const [entries,setEntries] = useState<JournalEntry[]>([]);
 const [periods,setPeriods] = useState<LocalPeriod[]>([]);
 const [mappings,setMappings]=useState<SettlementMapping[]>([]);
 const [revenueMappings,setRevenueMappings]=useState<RevenueMapping[]>([]);
 const [collectionMappings,setCollectionMappings]=useState<CollectionMapping[]>([]);
 const [payableMappings,setPayableMappings]=useState<PayableMapping[]>([]);
 const [budgets,setBudgets]=useState<BudgetVersion[]>([]);
 const [costAllocations,setCostAllocations]=useState<CostAllocation[]>([]);
 return { costAllocations,setCostAllocations,accounts,setAccounts,entries,setEntries,periods,setPeriods,mappings,setMappings,revenueMappings,setRevenueMappings,collectionMappings,setCollectionMappings,payableMappings,setPayableMappings,budgets,setBudgets };
}
const Context = createContext<ReturnType<typeof useFinanceState> | null>(null);
function Scope({children}:{children:ReactNode}) {
 const value = useFinanceState();
 return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function LocalFinanceLedgerProvider({children}:{children:ReactNode}) {
 const {propertyId,property}=useWorkspace();
 return <Scope key={JSON.stringify([propertyId,property?.currency])}>{children}</Scope>;
}
export function useLocalFinanceLedger() { const value=useContext(Context); if(!value) throw Error("Missing LocalFinanceLedgerProvider"); return value; }
