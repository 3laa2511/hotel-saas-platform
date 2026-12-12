import {canConsolidatePreview,captureFinancialSnapshot,replaceFinancialSnapshot,type FinancialSnapshot} from "@/services/portfolio-finance-preview";
import type {CostAllocation} from "@/services/cost-center-preview";
import type {BudgetVersion} from "@/services/budget-preview";
import type {PayableMapping} from "@/services/payable-gl-mapping";
import type {CollectionMapping} from "@/services/collection-gl-mapping";
import type {RevenueMapping} from "@/services/revenue-gl-mapping";
import type {SettlementMapping} from "@/services/settlement-gl-mapping";
/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, type ReactNode, type Dispatch, type SetStateAction } from "react";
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
const PortfolioContext=createContext<{snapshots:readonly FinancialSnapshot[];capture:(month:string)=>boolean}|null>(null);
function Scope({children,snapshots,setSnapshots}:{children:ReactNode;snapshots:FinancialSnapshot[];setSnapshots:Dispatch<SetStateAction<FinancialSnapshot[]>>}) {
 const value = useFinanceState();
 const {propertyId,property,previewRole,workspace,scope,canAccess}=useWorkspace();
 const authorized=canConsolidatePreview(previewRole,workspace,scope)&&canAccess("folios");
 const capture=(month:string)=>{
  if(!authorized||!property?.currency||property.id!==propertyId)return false;
  const next=captureFinancialSnapshot({propertyId,currency:property.currency,month,accounts:value.accounts,entries:value.entries,budgets:value.budgets,allocations:value.costAllocations,cashAccountIds:[]},new Date().toISOString());
  if(!next)return false;
  setSnapshots(old=>replaceFinancialSnapshot(old,next));return true;
 };
 return <Context.Provider value={value}><PortfolioContext.Provider value={{snapshots:authorized?snapshots:[],capture}}>{children}</PortfolioContext.Provider></Context.Provider>;
}
export function LocalFinanceLedgerProvider({children}:{children:ReactNode}) {
 const {propertyId,property}=useWorkspace();
 const [snapshots,setSnapshots]=useState<FinancialSnapshot[]>([]);
 return <Scope key={JSON.stringify([propertyId,property?.currency])} snapshots={snapshots} setSnapshots={setSnapshots}>{children}</Scope>;
}
export function useLocalFinanceLedger() { const value=useContext(Context); if(!value) throw Error("Missing LocalFinanceLedgerProvider"); return value; }

export function usePortfolioFinancePreview(){const value=useContext(PortfolioContext);if(!value)throw Error("Missing LocalFinanceLedgerProvider");return value;}
