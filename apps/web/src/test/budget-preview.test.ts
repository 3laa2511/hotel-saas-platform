import {it,expect} from "vitest";
import {createBudgetVersion,transitionBudget,budgetVariance} from "@/services/budget-preview";
import {buildJournalEntryDraft,type JournalEntry,type ChartAccountPreview} from "@/services/accounting-ledger";
import type {FinanceContext} from "@/services/local-finance-ledger";
const staff=["A","B"].map(id=>({employeeId:id,accountId:id,email:id+"@example.test",name:{ar:id,en:id},jobTitle:{ar:id,en:id},role:"frontDesk" as const,propertyId:"P",departmentId:"PILOT-FRONT" as const,employmentStatus:"active" as const,accountStatus:"active" as const}));
const c:FinanceContext={propertyId:"P",currency:"SAR",role:"propertyManager",actorId:"A",staff,at:"2026-12-12T10:00:00Z"};
const accounts:ChartAccountPreview[]=[{id:"EXP",type:"expense"},{id:"REV",type:"revenue"},{id:"BANK",type:"asset"}].map(a=>({id:a.id,type:a.type as ChartAccountPreview["type"],code:a.id,name:a.id,scope:"property",propertyId:"P",activeFrom:"2026-01-01",status:"active",postingAllowed:true}));
const draft={id:"B1",accountId:"EXP",month:"2026-12",amountMinor:1000,reason:"Plan"};
const reviewer={...c,actorId:"B"};
const approved=()=>transitionBudget(reviewer,transitionBudget(c,createBudgetVersion(c,[],accounts,draft)!,accounts,"B1","submit","Submit")!,accounts,"B1","approve","Review")!;
it("validates scope and requires independent review",()=>{
 expect(createBudgetVersion(c,[],accounts,{...draft,accountId:"BANK"})).toBeNull();
 expect(createBudgetVersion(c,[],accounts,{...draft,amountMinor:-1})).toBeNull();
 expect(createBudgetVersion({...c,propertyId:"X"},[],accounts,draft)).toBeNull();
 const rows=createBudgetVersion(c,[],accounts,draft)!;
 expect(createBudgetVersion(c,rows,accounts,{...draft,id:"B2"})).toBeNull();
 expect(transitionBudget(reviewer,rows,accounts,"B1","approve","Skip")).toBeNull();
 const submitted=transitionBudget(c,rows,accounts,"B1","submit","Submit")!;
 expect(transitionBudget(c,submitted,accounts,"B1","approve","Self")).toBeNull();
 expect(transitionBudget(reviewer,submitted,accounts,"B1","approve","Review")?.[0]?.status).toBe("approved");
});
it("preserves the active version until a new revision is approved",()=>{
 const original=approved(),next=createBudgetVersion(c,original,accounts,{...draft,id:"B2",amountMinor:2000})!;
 expect(next.map(b=>b.status)).toEqual(["approved","draft"]);
 const pending=transitionBudget(c,next,accounts,"B2","submit","Submit")!;
 expect(transitionBudget(reviewer,pending,accounts,"B2","reject","Rejected")?.map(b=>b.status)).toEqual(["approved","rejected"]);
 const revised=transitionBudget(reviewer,pending,accounts,"B2","approve","Review")!;
 expect(revised.map(b=>b.status)).toEqual(["superseded","approved"]);
 expect(original[0]?.status).toBe("approved");
});
it("reports signed variance from posted entries only and distinguishes unbudgeted accounts",()=>{
 const e=buildJournalEntryDraft({...c,id:"J",entryDate:"2026-12-12",description:"Sample",sourceReference:"sample:1",createdBy:"A",createdAt:c.at,periodOpen:true,lines:[{id:"1",accountId:"EXP",memo:"",debitPiasters:800,creditPiasters:0},{id:"2",accountId:"REV",memo:"",debitPiasters:0,creditPiasters:800}]}) as JournalEntry;
 const posted:JournalEntry={...e,status:"posted",postedBy:"B",postedAt:c.at};
 const input={propertyId:"P",currency:"SAR",month:"2026-12",accounts,budgets:approved(),entries:[posted,{...e,id:"draft"},{...posted,id:"other",propertyId:"X"},{...posted,id:"other-currency",currency:"EGP"}]};
 expect(budgetVariance(input)).toMatchObject([{accountId:"EXP",actual:800,budget:1000,variance:200},{accountId:"REV",actual:800,budget:null,variance:null}]);
 expect(budgetVariance({...input,entries:[{...posted,debitTotalPiasters:1}]})).toBeNull();
 expect(budgetVariance({...input,budgets:[...input.budgets,{...input.budgets[0]!,id:"duplicate"}]})).toBeNull();
});
