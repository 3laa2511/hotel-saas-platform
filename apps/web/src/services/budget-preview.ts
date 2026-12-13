import {isChartAccountPostingEligible,type ChartAccountPreview,type JournalEntry} from "@/services/accounting-ledger";
import {financeActorAllowed,buildLocalTrialBalance,type FinanceContext} from "@/services/local-finance-ledger";
import {getCurrencyMetadata} from "@/services/money";
export interface BudgetVersion {
 id:string;propertyId:string;currency:string;month:string;accountId:string;revision:number;amountMinor:number;
 status:"draft"|"submitted"|"approved"|"superseded"|"rejected";
 createdBy:string;createdAt:string;events:{action:string;actor:string;at:string;reason:string}[];
}
const permitted=(c:FinanceContext)=>financeActorAllowed(c)&&!!getCurrencyMetadata(c.currency)&&["propertyManager","financeDirector"].includes(c.role);
const monthValid=(month:string)=>/^\d{4}-(0[1-9]|1[0-2])$/.test(month);
const scoped=(b:BudgetVersion,c:FinanceContext)=>b.propertyId===c.propertyId&&b.currency===c.currency;
const sameKey=(a:BudgetVersion,b:Pick<BudgetVersion,"propertyId"|"currency"|"month"|"accountId">)=>a.propertyId===b.propertyId&&a.currency===b.currency&&a.month===b.month&&a.accountId===b.accountId;
const accountValid=(accounts:readonly ChartAccountPreview[],propertyId:string,accountId:string,month:string)=>accounts.filter(a=>a.id===accountId&&["expense","revenue"].includes(a.type)&&isChartAccountPostingEligible(a,month+"-01",propertyId)).length===1;
const reasonValid=(reason:string)=>!!reason.trim()&&reason.length<=500;
/** Preview storage is not authoritative: reject inconsistent lifecycle records before use. */
function validBudgetHistory(b:BudgetVersion){
 if(!b.id.trim()||!b.createdBy.trim()||!monthValid(b.month)||!Number.isSafeInteger(b.amountMinor)||b.amountMinor<0||!Number.isSafeInteger(b.revision)||b.revision<1||!Number.isFinite(Date.parse(b.createdAt)))return false;
 const actions={draft:["draft"],submitted:["draft","submit"],approved:["draft","submit","approve"],rejected:["draft","submit","reject"],superseded:["draft","submit","approve","superseded"]}[b.status];
 if(!actions||b.events.length!==actions.length)return false;
 let previous=Date.parse(b.createdAt);
 for(const [index,event] of b.events.entries()){
  const time=Date.parse(event.at);
  if(event.action!==actions[index]||!event.actor.trim()||!event.reason.trim()||!Number.isFinite(time)||time<previous)return false;
  if(index===0&&(event.actor!==b.createdBy||event.at!==b.createdAt))return false;
  if(index===1&&event.actor!==b.createdBy)return false;
  if(index===2&&event.actor===b.createdBy)return false;
  previous=time;
 }
 return true;
}
function validBudgetScope(rows:readonly BudgetVersion[]){
 return new Set(rows.map(b=>b.id)).size===rows.length&&rows.every(validBudgetHistory)&&
 new Set(rows.map(b=>JSON.stringify([b.propertyId,b.currency,b.month,b.accountId,b.revision]))).size===rows.length;
}
export function createBudgetVersion(c:FinanceContext,rows:readonly BudgetVersion[],accounts:readonly ChartAccountPreview[],d:{id:string;month:string;accountId:string;amountMinor:number;reason:string}):BudgetVersion[]|null{
 if(!permitted(c)||!d.id.trim()||!monthValid(d.month)||!accountValid(accounts,c.propertyId,d.accountId,d.month)||!Number.isSafeInteger(d.amountMinor)||d.amountMinor<0||!reasonValid(d.reason)||rows.some(b=>b.id===d.id))return null;
 const key={propertyId:c.propertyId,currency:c.currency,month:d.month,accountId:d.accountId};
 const versions=rows.filter(b=>sameKey(b,key));
 if(!validBudgetScope(rows.filter(b=>scoped(b,c))))return null;
 if(versions.some(b=>b.status==="draft"||b.status==="submitted")||versions.filter(b=>b.status==="approved").length>1)return null;
 const revision=Math.max(0,...versions.map(b=>b.revision))+1;
 if(!Number.isSafeInteger(revision))return null;
 return [...rows,{...key,id:d.id,revision,amountMinor:d.amountMinor,status:"draft",createdBy:c.actorId,createdAt:c.at,events:[{action:"draft",actor:c.actorId,at:c.at,reason:d.reason.trim()}]}];
}
export function transitionBudget(c:FinanceContext,rows:readonly BudgetVersion[],accounts:readonly ChartAccountPreview[],id:string,action:"submit"|"approve"|"reject",reason:string):BudgetVersion[]|null{
 if(!validBudgetScope(rows.filter(b=>scoped(b,c))))return null;
 const b=rows.find(b=>b.id===id&&scoped(b,c));
 if(!permitted(c)||!b||!reasonValid(reason)||!Number.isSafeInteger(b.amountMinor)||b.amountMinor<0||!monthValid(b.month)||Date.parse(c.at)<Date.parse(b.events.at(-1)?.at??b.createdAt))return null;
 if(action==="submit"?b.status!=="draft"||b.createdBy!==c.actorId:b.status!=="submitted"||b.createdBy===c.actorId||b.events.at(-1)?.actor===c.actorId)return null;
 if(action!=="reject"&&!accountValid(accounts,c.propertyId,b.accountId,b.month))return null;
 const prior=rows.filter(x=>sameKey(x,b)&&x.status==="approved");
 if(prior.length>1||action==="approve"&&prior.some(x=>x.revision>=b.revision||Date.parse(c.at)<Date.parse(x.events.at(-1)!.at)))return null;
 return rows.map(x=>{
  if(x===b)return {...x,status:action==="submit"?"submitted":action==="approve"?"approved":"rejected",events:[...x.events,{action,actor:c.actorId,at:c.at,reason:reason.trim()}]};
  if(action==="approve"&&prior.includes(x))return {...x,status:"superseded",events:[...x.events,{action:"superseded",actor:c.actorId,at:c.at,reason:"Replaced by revision "+b.revision+": "+reason.trim()}]};
  return x;
 });
}
export function budgetVariance(input:{propertyId:string;currency:string;month:string;accounts:readonly ChartAccountPreview[];entries:readonly JournalEntry[];budgets:readonly BudgetVersion[]}){
 if(!monthValid(input.month)||!getCurrencyMetadata(input.currency))return null;
 const ledger=buildLocalTrialBalance(input);
 if(!ledger)return null;
 const scopedRows=input.budgets.filter(b=>b.propertyId===input.propertyId&&b.currency===input.currency&&b.month===input.month);
 if(!validBudgetScope(scopedRows))return null;
 const approved=scopedRows.filter(b=>b.status==="approved");
 if(new Set(approved.map(b=>b.accountId)).size!==approved.length||approved.some(b=>!Number.isSafeInteger(b.amountMinor)||b.amountMinor<0))return null;
 const actuals=ledger.rows.filter(r=>input.accounts.some(a=>a.id===r.accountId&&["expense","revenue"].includes(a.type)));
 const ids=[...new Set([...approved.map(b=>b.accountId),...actuals.map(a=>a.accountId)])];
 const result=[];
 for(const id of ids){
  const accounts=input.accounts.filter(a=>a.id===id&&(a.scope==="company"||a.propertyId===input.propertyId)&&["expense","revenue"].includes(a.type));
  const account=accounts[0];if(accounts.length!==1||!account)return null;
  const actual=(actuals.find(a=>a.accountId===id)?.balance??0)*(account.type==="revenue"?-1:1),budget=approved.find(b=>b.accountId===id)?.amountMinor??null;
  const variance=budget===null?null:(account.type==="revenue"?actual-budget:budget-actual);
  if(!Number.isSafeInteger(actual)||variance!==null&&!Number.isSafeInteger(variance))return null;
  result.push({accountId:id,code:account.code,name:account.name,type:account.type,actual,budget,variance});
 }
 return result.sort((a,b)=>a.code.localeCompare(b.code));
}
