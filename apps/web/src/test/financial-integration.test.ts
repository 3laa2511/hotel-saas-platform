import {it,expect} from "vitest";
import {createRevenueMapping,approveRevenueMapping,generateRevenueDraft,revenueDraftStillValid,revenueSourceReference} from "@/services/revenue-gl-mapping";
import {createCollectionMapping,approveCollectionMapping,generateCollectionDraft,collectionDraftStillValid,collectionReference,type CollectionKind} from "@/services/collection-gl-mapping";
import {createPayableMapping,approvePayableMapping,generatePayableDraft,payableDraftStillValid,payableReference,type PayableKind} from "@/services/payable-gl-mapping";
import {createReceivablesPreview} from "@/services/accounts-receivable-preview";
import {createProcurementPreview,type ProcurementState} from "@/services/procurement-preview";
import {postControlledJournal,changeLocalPeriod,type FinanceContext,type LocalPeriod} from "@/services/local-finance-ledger";
import {createBudgetVersion,transitionBudget} from "@/services/budget-preview";
import {proposeCostAllocation,reviewCostAllocation,type CostAllocation} from "@/services/cost-center-preview";
import {buildFinancialReport} from "@/services/financial-report-preview";
import {captureFinancialSnapshot,consolidateFinancialSnapshots} from "@/services/portfolio-finance-preview";
import type {ChartAccountPreview,JournalEntry} from "@/services/accounting-ledger";
import type {FolioRecord} from "@/services/folios";

const at="2026-12-11T10:00:00Z",date="2026-12-11",month="2026-12";
const staff=["A","B"].map(id=>({employeeId:id,accountId:id,email:id+"@example.test",name:{ar:id,en:id},jobTitle:{ar:id,en:id},role:"frontDesk" as const,propertyId:"P",departmentId:"PILOT-FRONT" as const,employmentStatus:"active" as const,accountStatus:"active" as const}));
const c:FinanceContext={propertyId:"P",currency:"SAR",role:"propertyManager",actorId:"A",staff,at};
const reviewer={...c,actorId:"B"};
const accounts:ChartAccountPreview[]=["GUEST","CORP","CASH","BANK","REV","EXP","AP"].map(id=>({id,code:id,name:id,type:id==="REV"?"revenue":id==="EXP"?"expense":id==="AP"?"liability":"asset",scope:"property",propertyId:"P",activeFrom:"2026-01-01",status:"active",postingAllowed:true}));
const periods:LocalPeriod[]=changeLocalPeriod({...c,periods:[],entries:[],month,action:"open",reason:"Open for test"})!;
const f:FolioRecord={id:"F",propertyId:"P",currency:"SAR",reservationId:"R",guestName:"Sample",stayDates:"",events:[],charges:[{id:"C",category:"room",description:{ar:"إقامة",en:"Room"},amountPiasters:1000}],payments:[{id:"P1",method:"cash",amountPiasters:400,status:"received_preview",payerType:"guest",payerName:"Sample"}],receivableAllocations:[{id:"A1",invoiceId:"I",accountId:"AC",accountName:"Sample",amountPiasters:600,actorId:"A",at}]};
const ar={...createReceivablesPreview("P"),accounts:[{id:"AC",propertyId:"P",name:"Sample",type:"corporate" as const,currency:"SAR",active:true}],invoices:[{id:"I",propertyId:"P",currency:"SAR",accountId:"AC",accountName:"Sample",reservationId:"R",folioId:"F",guestName:"Sample",amountMinor:600,issueDate:date,dueDate:"2026-12-31",status:"partially_paid" as const,createdBy:"A",createdAt:at}],payments:[{id:"P2",invoiceId:"I",method:"cash" as const,amountMinor:200,status:"confirmed" as const,createdBy:"A",createdAt:at}]};
const seed=createProcurementPreview("P");
const procurement:ProcurementState={...seed,requisitions:[{...seed.requisitions[0]!,supplierId:"SUP-001",status:"received"}],orders:[{id:"PO",requisitionId:seed.requisitions[0]!.id,supplierId:"SUP-001",orderedQuantity:10,receivedQuantity:10,unitCostMinor:100,currency:"SAR",status:"received"}],invoices:[{id:"I",orderId:"PO",supplierReference:"REF",invoicedQuantity:10,invoicedTotalMinor:1000,status:"partially_paid",recordedBy:"A",recordedAt:at,approvedBy:"B",approvedAt:at}],payments:[{id:"PAY",invoiceId:"I",amountMinor:400,method:"bank_transfer",reference:"PAYREF",status:"confirmed",createdBy:"A",createdAt:at,confirmedBy:"B",confirmedAt:at}],creditNotes:[{id:"CR",invoiceId:"I",reference:"CRREF",amountMinor:200,reason:"Sample",status:"approved",createdBy:"A",createdAt:at,approvedBy:"B",approvedAt:at}]};

it("reconciles posted revenue, collections, supplier invoices, payments, credits, budgets, cost centers and portfolio totals",()=>{
 let entries:JournalEntry[]=[];
 const post=(draft:JournalEntry|null)=>{
  expect(draft).not.toBeNull();if(!draft)throw Error("Draft unavailable");
  const rows=[...entries,draft];
  expect(postControlledJournal({...c,entry:draft,entries:rows,accounts,periods})).toBeNull();
  const posted=postControlledJournal({...reviewer,entry:draft,entries:rows,accounts,periods});
  expect(posted?.status).toBe("posted");if(!posted)throw Error("Posting unavailable");
  entries=[...entries,posted];return posted;
 };
 const rm=createRevenueMapping(c,{accounts,revenueMappings:[]},{id:"RM",category:"room",receivableAccountId:"GUEST",revenueAccountId:"REV",effectiveFrom:date,reason:"Revenue policy"})!;
 const revenueMappings=[approveRevenueMapping(reviewer,{accounts,revenueMappings:[rm]},rm.id,"Review")!];
 const ri={accounts,revenueMappings,folios:[f],periods,entries};
 const rd=generateRevenueDraft(c,ri,revenueSourceReference("F","C"),date,"J0")!;
 expect(revenueDraftStillValid(reviewer,{...ri,entries:[rd]},rd)).toBe(true);
 post(rd);
 const cm=(kind:CollectionKind,debitAccountId:string,creditAccountId:string)=>{
  const m=createCollectionMapping(c,{accounts,collectionMappings:[]},{id:kind,kind,debitAccountId,creditAccountId,effectiveFrom:date,reason:"Collection policy"})!;
  return approveCollectionMapping(reviewer,{accounts,collectionMappings:[m]},m.id,"Review")!;
 };
 const collectionMappings=[cm("folio:cash","CASH","GUEST"),cm("transfer","CORP","GUEST"),cm("ar:cash","CASH","CORP")];
 for(const [ref,id] of [[collectionReference("folio","F","P1"),"J1"],[collectionReference("transfer","F","I"),"J2"],[collectionReference("ar","I","P2"),"J3"]] as const){
  const input={accounts,collectionMappings,folios:[f],ar,periods,entries};
  const draft=generateCollectionDraft(c,input,ref,date,id)!;
  expect(collectionDraftStillValid(reviewer,{...input,entries:[...entries,draft]},draft)).toBe(true);
  post(draft);
  expect(generateCollectionDraft(c,{...input,entries},ref,date,id+"dup")).toBeNull();
 }
 const pm=(kind:PayableKind,debitAccountId:string,creditAccountId:string)=>{
  const input={accounts,procurement,payableMappings:[],periods,entries};
  const m=createPayableMapping(c,input,{id:kind,kind,supplierId:"SUP-001",debitAccountId,creditAccountId,effectiveFrom:date,reason:"Payable policy"})!;
  return approvePayableMapping(reviewer,{...input,payableMappings:[m]},m.id,"Review")!;
 };
 const payableMappings=[pm("invoice","EXP","AP"),pm("bank_transfer","AP","BANK")];
 const expenseEntries:JournalEntry[]=[];
 for(const [ref,id] of [[payableReference("invoice","I","I"),"J4"],[payableReference("payment","I","PAY"),"J5"],[payableReference("credit","I","CR"),"J6"]] as const){
  const input={accounts,procurement,payableMappings,periods,entries};
  const draft=generatePayableDraft(c,input,ref,date,id)!;
  expect(payableDraftStillValid(reviewer,{...input,entries:[...entries,draft]},draft)).toBe(true);
  expenseEntries.push(post(draft));
 }
 let budgets=createBudgetVersion(c,[],accounts,{id:"B1",month,accountId:"EXP",amountMinor:1000,reason:"Plan"})!;
 budgets=transitionBudget(c,budgets,accounts,"B1","submit","Submit")!;
 budgets=transitionBudget(reviewer,budgets,accounts,"B1","approve","Review")!;
 let allocations:CostAllocation[]=[];
 for(const entry of expenseEntries){
  for(const line of entry.lines.filter(l=>l.accountId==="EXP")){
   allocations=proposeCostAllocation(c,{accounts,entries,periods,allocations},{month,entryId:entry.id,lineId:line.id,departmentId:"PILOT-HK",reason:"Department expense"})!;
   allocations=reviewCostAllocation(reviewer,{accounts,entries,periods,allocations},{entryId:entry.id,lineId:line.id,action:"approve",reason:"Review"})!;
  }
 }
 const input={propertyId:"P",currency:"SAR",month,accounts,entries,budgets,allocations,cashAccountIds:["CASH","BANK"]};
 const report=buildFinancialReport(input);
 expect(report?.income).toMatchObject({revenue:1000,expense:800,profit:200});
 expect(report?.position).toMatchObject({assets:600,liabilities:400,equityIncludingResult:200});
 expect(report?.cash).toMatchObject({inflows:600,outflows:400,net:200});
 expect(report?.departments).toMatchObject({allocated:800,unallocated:0,total:800});
 expect(report?.budget.find(b=>b.accountId==="EXP")).toMatchObject({budget:1000,actual:800,variance:200});
 expect(report?.trial.rows.find(r=>r.accountId==="GUEST")?.balance).toBe(0);
 expect(report?.trial.rows.find(r=>r.accountId==="CORP")?.balance).toBe(400);
 expect(report?.trial.postedCount).toBe(7);
 const closed=changeLocalPeriod({...reviewer,periods,entries,month,action:"close",reason:"Close"})!;
 expect(closed[0]?.status).toBe("closed");
 expect(generatePayableDraft(c,{accounts,procurement,payableMappings,periods:closed,entries},payableReference("invoice","I","I"),date,"J7")).toBeNull();
 const snapshot=captureFinancialSnapshot(input,at)!;
 expect(consolidateFinancialSnapshots({properties:[{id:"P",currency:"SAR"},{id:"Q"}],snapshots:[snapshot],month})).toMatchObject({includedCount:1,expectedCount:2,groups:[{currency:"SAR",amounts:{profit:200}}],properties:[{propertyId:"P"},{propertyId:"Q",currency:null,snapshot:null}]});
});
