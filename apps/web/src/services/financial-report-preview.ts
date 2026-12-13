import {buildJournalEntryDraft,type ChartAccountPreview,type JournalEntry} from "@/services/accounting-ledger";
import {buildLocalTrialBalance} from "@/services/local-finance-ledger";
import {budgetVariance,type BudgetVersion} from "@/services/budget-preview";
import {costCenterReport,type CostAllocation} from "@/services/cost-center-preview";
import {getCurrencyMetadata} from "@/services/money";

type Input={propertyId:string;currency:string;month:string;accounts:readonly ChartAccountPreview[];entries:readonly JournalEntry[];budgets:readonly BudgetVersion[];allocations:readonly CostAllocation[];cashAccountIds:readonly string[]};
const validMonth=(s:string)=>/^\d{4}-(0[1-9]|1[0-2])$/.test(s);
const sum=(values:readonly number[])=>{let n=0;for(const v of values){n+=v;if(!Number.isSafeInteger(n))return null;}return n;};

/** Read-only reports over available posted preview movements, not statutory balances. */
export function buildFinancialReport(input:Input){
 if(!input.propertyId.trim()||!validMonth(input.month)||!getCurrencyMetadata(input.currency))return null;
 const accounts=input.accounts.filter(a=>a.scope==="company"||(a.scope==="property"&&a.propertyId===input.propertyId));
 const byId=new Map(accounts.map(a=>[a.id,a]));
 if(byId.size!==accounts.length||new Set(input.cashAccountIds).size!==input.cashAccountIds.length||input.cashAccountIds.some(id=>byId.get(id)?.type!=="asset"))return null;
 const posted=input.entries.filter(e=>e.propertyId===input.propertyId&&e.currency===input.currency&&e.status==="posted"&&e.entryDate.slice(0,7)<=input.month);
 if(new Set(posted.map(e=>e.id)).size!==posted.length||new Set(posted.map(e=>e.sourceReference.trim().toLowerCase())).size!==posted.length)return null;
 const cumulative=new Map<string,number>(),monthly=new Map<string,number>();
 const cashIds=new Set(input.cashAccountIds);
 const cashMovements:{entryId:string;date:string;reference:string;net:number}[]=[];
 for(const e of posted){
  const rebuilt=buildJournalEntryDraft({...e,periodOpen:true});
  if(typeof rebuilt==="string"||rebuilt.debitTotalPiasters!==e.debitTotalPiasters||rebuilt.creditTotalPiasters!==e.creditTotalPiasters||!e.postedBy?.trim()||e.postedBy.trim()===e.createdBy.trim()||!Number.isFinite(Date.parse(e.postedAt??""))||Date.parse(e.postedAt??"")<Date.parse(e.createdAt))return null;
  const inMonth=e.entryDate.slice(0,7)===input.month;
  let cashNet=0;
  for(const l of e.lines){
   const account=byId.get(l.accountId);
   if(!account||!["asset","liability","equity","revenue","expense"].includes(account.type))return null;
   const movement=l.debitPiasters-l.creditPiasters;
   const total=sum([cumulative.get(l.accountId)??0,movement]);if(total===null)return null;
   cumulative.set(l.accountId,total);
   if(inMonth){
    const value=sum([monthly.get(l.accountId)??0,movement]);if(value===null)return null;
    monthly.set(l.accountId,value);
    if(cashIds.has(l.accountId)){const next=sum([cashNet,movement]);if(next===null)return null;cashNet=next;}
   }
  }
  if(inMonth&&cashNet!==0)cashMovements.push({entryId:e.id,date:e.entryDate,reference:e.sourceReference,net:cashNet});
 }
 const rows=(balances:Map<string,number>)=>[...balances].map(([accountId,balance])=>{
  const a=byId.get(accountId)!;return {accountId,code:a.code,name:a.name,type:a.type,amount:["liability","equity","revenue"].includes(a.type)?-balance:balance};
 }).sort((a,b)=>a.code.localeCompare(b.code));
 const monthRows=rows(monthly),cumulativeRows=rows(cumulative);
 const total=(r:typeof monthRows,type:ChartAccountPreview["type"])=>sum(r.filter(x=>x.type===type).map(x=>x.amount));
 const revenue=total(monthRows,"revenue"),expense=total(monthRows,"expense");
 const assets=total(cumulativeRows,"asset"),liabilities=total(cumulativeRows,"liability"),equity=total(cumulativeRows,"equity"),allRevenue=total(cumulativeRows,"revenue"),allExpense=total(cumulativeRows,"expense");
 if(revenue===null||expense===null||assets===null||liabilities===null||equity===null||allRevenue===null||allExpense===null)return null;
 const profit=sum([revenue,-expense]),cumulativeResult=sum([allRevenue,-allExpense]);
 if(profit===null||cumulativeResult===null)return null;
 const equityIncludingResult=sum([equity,cumulativeResult]);
 if(equityIncludingResult===null||sum([liabilities,equityIncludingResult])!==assets)return null;
 const trial=buildLocalTrialBalance(input),budget=budgetVariance(input),departments=costCenterReport(input);
 if(!trial||!budget||!departments||departments.total!==expense)return null;
 const inflows=sum(cashMovements.filter(x=>x.net>0).map(x=>x.net)),outflows=sum(cashMovements.filter(x=>x.net<0).map(x=>-x.net));
 if(inflows===null||outflows===null)return null;
 const net=sum([inflows,-outflows]);
 const cashChange=sum(input.cashAccountIds.map(id=>monthly.get(id)??0));
 if(net===null||cashChange===null||net!==cashChange)return null;
 return {
  month:input.month,postedCount:trial.postedCount,trial,budget,departments,
  income:{revenue,expense,profit,rows:monthRows.filter(r=>r.type==="revenue"||r.type==="expense")},
  position:{assets,liabilities,equity,cumulativeResult,equityIncludingResult,rows:cumulativeRows.filter(r=>["asset","liability","equity"].includes(r.type)),openingBalancesIncluded:false as const},
  cash:cashIds.size?{inflows,outflows,net,movements:cashMovements.sort((a,b)=>a.date.localeCompare(b.date)||a.entryId.localeCompare(b.entryId))}:null
 };
}
export function compareFinancialPeriods(current:Input,priorMonth:string){
 if(!validMonth(priorMonth)||priorMonth>=current.month)return null;
 const report=buildFinancialReport(current),prior=buildFinancialReport({...current,month:priorMonth});
 if(!report||!prior)return null;
 const revenue=sum([report.income.revenue,-prior.income.revenue]),expense=sum([report.income.expense,-prior.income.expense]),profit=sum([report.income.profit,-prior.income.profit]);
 if(revenue===null||expense===null||profit===null)return null;
 return {report,prior,change:{revenue,expense,profit}};
}
