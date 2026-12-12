import {buildFinancialReport} from "@/services/financial-report-preview";
import {getCurrencyMetadata} from "@/services/money";

type ReportInput=Parameters<typeof buildFinancialReport>[0];
export type PortfolioProperty={id:string;currency?:string | undefined};
export type FinancialSnapshot={
 propertyId:string;currency:string;month:string;capturedAt:string;postedCount:number;
 revenue:number;expense:number;profit:number;assets:number;liabilities:number;equityIncludingResult:number;
};
const validMonth=(s:string)=>/^\d{4}-(0[1-9]|1[0-2])$/.test(s);
const safe=(n:number)=>Number.isSafeInteger(n);
const key=(s:Pick<FinancialSnapshot,"propertyId"|"currency"|"month">)=>JSON.stringify([s.propertyId,s.currency,s.month]);
export const canConsolidatePreview=(role:string,workspace:string,scope:string)=>role==="financeDirector"&&workspace==="company"&&scope==="company";

export function captureFinancialSnapshot(input:ReportInput,capturedAt:string):FinancialSnapshot|null{
 const report=buildFinancialReport(input);
 if(!report||!report.postedCount||!Number.isFinite(Date.parse(capturedAt)))return null;
 return {propertyId:input.propertyId,currency:input.currency,month:input.month,capturedAt,postedCount:report.postedCount,
 revenue:report.income.revenue,expense:report.income.expense,profit:report.income.profit,assets:report.position.assets,liabilities:report.position.liabilities,equityIncludingResult:report.position.equityIncludingResult};
}
export function replaceFinancialSnapshot(rows:readonly FinancialSnapshot[],next:FinancialSnapshot):FinancialSnapshot[]{
 return [...rows.filter(r=>key(r)!==key(next)),next];
}
function validSnapshot(s:FinancialSnapshot){
 return !!s.propertyId.trim()&&validMonth(s.month)&&!!getCurrencyMetadata(s.currency)&&Number.isFinite(Date.parse(s.capturedAt))&&
 [s.postedCount,s.revenue,s.expense,s.profit,s.assets,s.liabilities,s.equityIncludingResult].every(safe)&&s.postedCount>0&&
 safe(s.revenue-s.expense)&&s.revenue-s.expense===s.profit&&safe(s.liabilities+s.equityIncludingResult)&&s.liabilities+s.equityIncludingResult===s.assets;
}
/** Portfolio aggregation only: no FX translation, intercompany eliminations or verified opening balances. */
export function consolidateFinancialSnapshots(input:{properties:readonly PortfolioProperty[];snapshots:readonly FinancialSnapshot[];month:string}){
 if(!validMonth(input.month)||new Set(input.properties.map(p=>p.id)).size!==input.properties.length||input.properties.some(p=>!p.id.trim()))return null;
 const relevant=input.snapshots.filter(s=>s.month===input.month&&input.properties.some(p=>p.id===s.propertyId&&p.currency===s.currency&&!!getCurrencyMetadata(s.currency)));
 if(new Set(relevant.map(key)).size!==relevant.length||relevant.some(s=>!validSnapshot(s)))return null;
 const properties=input.properties.map(p=>({propertyId:p.id,currency:p.currency&&getCurrencyMetadata(p.currency)?p.currency:null,snapshot:relevant.find(s=>s.propertyId===p.id&&s.currency===p.currency)??null}));
 const groups=[...new Set(properties.flatMap(p=>p.currency?[p.currency]:[]))].sort().map(currency=>{
  const members=properties.filter(p=>p.currency===currency),included=members.flatMap(p=>p.snapshot?[p.snapshot]:[]);
  const amounts={postedCount:0,revenue:0,expense:0,profit:0,assets:0,liabilities:0,equityIncludingResult:0};
  for(const row of included)for(const k of Object.keys(amounts) as (keyof typeof amounts)[]){amounts[k]+=row[k];if(!safe(amounts[k]))return null;}
  if(!safe(amounts.revenue-amounts.expense)||amounts.revenue-amounts.expense!==amounts.profit||!safe(amounts.liabilities+amounts.equityIncludingResult)||amounts.liabilities+amounts.equityIncludingResult!==amounts.assets)return null;
  return {currency,expectedCount:members.length,includedCount:included.length,amounts:included.length?amounts:null};
 });
 if(groups.some(g=>g===null))return null;
 return {properties,groups:groups.flatMap(g=>g?[g]:[]),includedCount:relevant.length,expectedCount:properties.length};
}
