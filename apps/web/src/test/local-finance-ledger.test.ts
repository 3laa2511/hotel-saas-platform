import { describe,it,expect } from "vitest";
import { changeLocalPeriod,isLocalPeriodOpen,postControlledJournal,buildLocalTrialBalance,buildLocalLedgerDetail,financeActorAllowed,financeAdministrationAllowed } from "@/services/local-finance-ledger";
import { buildJournalEntryDraft, buildJournalReversalDraft, type JournalEntry, type ChartAccountPreview } from "@/services/accounting-ledger";
const staff = ["A","B"].map(id=>({employeeId:id,accountId:id,email:id+"@example.test",name:{ar:id,en:id},jobTitle:{ar:id,en:id},role:"frontDesk" as const,propertyId:"P",departmentId:"PILOT-FRONT" as const,employmentStatus:"active" as const,accountStatus:"active" as const}));
const c={propertyId:"P",currency:"EGP",role:"propertyManager" as const,actorId:"A",staff,at:"2026-12-11T10:00:00Z"};
const args={...c,month:"2026-12",reason:"Sample period",entries:[]};
const open=()=>changeLocalPeriod({...args,periods:[],action:"open"})!;
const accounts:ChartAccountPreview[]=["A","B"].map(id=>({id,code:id,name:id,type:"asset",scope:"property",propertyId:"P",activeFrom:"2026-01-01",status:"active",postingAllowed:true}));
const draft=()=>buildJournalEntryDraft({...c,id:"J1",entryDate:"2026-12-11",description:"Sample",sourceReference:"sample:1",createdBy:"A",createdAt:c.at,periodOpen:true,lines:[{id:"L1",accountId:"A",memo:"",debitPiasters:10000,creditPiasters:0},{id:"L2",accountId:"B",memo:"",debitPiasters:0,creditPiasters:10000}]}) as JournalEntry;
describe("local finance period and reporting",()=>{
 it("opens and independently closes and reopens a scoped period",()=>{const periods=open();expect(isLocalPeriodOpen(periods,"P","EGP","2026-12-11")).toBe(true);expect(changeLocalPeriod({...args,periods,action:"close"})).toBeNull();const closed=changeLocalPeriod({...args,actorId:"B",periods,action:"close"})!;expect(isLocalPeriodOpen(closed,"P","EGP","2026-12-11")).toBe(false);expect(changeLocalPeriod({...args,periods:closed,action:"reopen"})?.[0]?.status).toBe("open");expect(isLocalPeriodOpen(periods,"P","SAR","2026-12-11")).toBe(false);});
 it("blocks period close while a draft exists",()=>{expect(changeLocalPeriod({...args,actorId:"B",periods:open(),entries:[draft()],action:"close"})).toBeNull();});
 it("validates actual actor, current period, accounts and balance at posting",()=>{const entry=draft(),input={...c,entry,entries:[entry],accounts,periods:open()};expect(postControlledJournal(input)).toBeNull();expect(postControlledJournal({...input,actorId:"B",periods:[]})).toBeNull();expect(postControlledJournal({...input,actorId:"B",accounts:[]})).toBeNull();expect(postControlledJournal({...input,actorId:"B"})?.postedBy).toBe("B");});
 it("reports only posted period activity in the selected property and currency",()=>{const entry=draft(),posted=postControlledJournal({...c,actorId:"B",entry,entries:[entry],accounts,periods:open()})!;const result=buildLocalTrialBalance({...c,month:"2026-12",accounts,entries:[posted,{...posted,id:"foreign",propertyId:"X"},{...entry,id:"draft"}]});expect(result).toMatchObject({postedCount:1,totalDebit:10000,totalCredit:10000});expect(result?.rows.map(row=>row.balance)).toEqual([10000,-10000]);});
});

 it("derives ledger movement detail and net revenue only from posted scoped lines",()=>{const entry=draft(), chart=accounts.map(a=>a.id==="B"?{...a,type:"revenue" as const}:a),posted=postControlledJournal({...c,actorId:"B",entry,entries:[entry],accounts:chart,periods:open()})!;const detail=buildLocalLedgerDetail({...c,month:"2026-12",accounts:chart,entries:[posted,{...entry,id:"draft"}]});expect(detail).toMatchObject({revenue:10000,expense:0,net:10000});expect(detail?.rows).toHaveLength(2);});

it("rejects ambiguous chart accounts and approval before draft creation",()=>{
 const entry=draft(),input={...c,actorId:"B",entry,entries:[entry],accounts,periods:open()};
 expect(postControlledJournal({...input,accounts:[...accounts,accounts[0]!]})).toBeNull();
 expect(postControlledJournal({...input,at:"2026-12-10T10:00:00Z"})).toBeNull();
 expect(postControlledJournal({...input,accounts:[{...accounts[0]!,propertyId:"X"},...accounts]})).not.toBeNull();
 expect(changeLocalPeriod({...args,currency:"ZZZ",periods:[],action:"open"})).toBeNull();
});
it("rejects duplicate source references, line IDs and invalid approval metadata in reports",()=>{
 const entry=draft(),posted=postControlledJournal({...c,actorId:"B",entry,entries:[entry],accounts,periods:open()})!;
 const input={...c,month:"2026-12",accounts,entries:[posted]};
 expect(buildLocalTrialBalance(input)?.postedCount).toBe(1);
 expect(buildLocalTrialBalance({...input,entries:[posted,{...posted,id:"J2",sourceReference:" SAMPLE:1 "}]})).toBeNull();
 expect(buildLocalTrialBalance({...input,entries:[{...posted,lines:posted.lines.map(l=>({...l,id:"same"}))}]})).toBeNull();
 expect(buildLocalTrialBalance({...input,entries:[{...posted,postedBy:"A"}]})).toBeNull();
 expect(buildLocalTrialBalance({...input,entries:[{...posted,postedAt:"2026-12-10T10:00:00Z"}]})).toBeNull();
 expect(buildLocalTrialBalance({...input,entries:[{...posted,entryDate:"2026-12-32"}]})).toBeNull();
 expect(buildLocalTrialBalance({...input,accounts:[...accounts,accounts[0]!]})).toBeNull();
 expect(buildLocalTrialBalance({...input,entries:[posted,{...posted,id:"other",propertyId:"X"}]} )?.postedCount).toBe(1);
});
it("uses the selected property's account classification in ledger detail",()=>{
 const entry=draft(),chart=accounts.map(a=>a.id==="B"?{...a,type:"revenue" as const}:a);
 const posted=postControlledJournal({...c,actorId:"B",entry,entries:[entry],accounts:chart,periods:open()})!;
 expect(buildLocalLedgerDetail({...c,month:"2026-12",accounts:[{...accounts[1]!,propertyId:"X"},...chart],entries:[posted]})).toMatchObject({revenue:10000,expense:0,net:10000});
});

it("rejects inconsistent period histories and closing before posting",()=>{
 const periods=open(),p=periods[0]!;
 const corrupted=[{...p,events:[{...p.events[0]!,action:"reopen" as const}]}];
 expect(isLocalPeriodOpen(corrupted,c.propertyId,c.currency,"2026-12-11")).toBe(false);
 expect(changeLocalPeriod({...args,actorId:"B",periods:corrupted,action:"close"})).toBeNull();
 const entry=draft(),posted=postControlledJournal({...c,actorId:"B",at:"2026-12-11T12:00:00Z",entry,entries:[entry],accounts,periods})!;
 expect(changeLocalPeriod({...args,actorId:"B",periods,entries:[posted],action:"close"})).toBeNull();
 expect(changeLocalPeriod({...args,actorId:"B",periods,entries:[posted],at:"2026-12-11T12:00:00Z",action:"close"})?.[0]?.status).toBe("closed");
 expect(changeLocalPeriod({...args,actorId:"B",periods,entries:[{...posted,postedBy:"A"}],at:"2026-12-11T12:00:00Z",action:"close"})).toBeNull();
});
it("posts an exact reversal without mutating the source and reconciles the net balances",()=>{
 const periods=open(),entry=draft(),original=postControlledJournal({...c,actorId:"B",entry,entries:[entry],accounts,periods})!;
 const reversal=buildJournalReversalDraft({original,id:"R1",createdBy:"A",createdAt:c.at,reason:"Correct duplicate charge",reversalDate:entry.entryDate,periodOpen:true,existingEntries:[original]}) as JournalEntry;
 const input={...c,actorId:"B",entry:reversal,entries:[original,reversal],accounts,periods};
 const posted=postControlledJournal(input);
 expect(posted?.status).toBe("posted");
 expect(original.status).toBe("posted");
 expect(buildLocalTrialBalance({...c,month:"2026-12",accounts,entries:[original,posted!]})).toMatchObject({postedCount:2,totalDebit:20000,totalCredit:20000,rows:[{balance:0},{balance:0}]});
 expect(postControlledJournal({...input,actorId:"A"})).toBeNull();
 expect(postControlledJournal({...input,periods:[]})).toBeNull();
 expect(postControlledJournal({...input,entries:[reversal]})).toBeNull();
 expect(postControlledJournal({...input,entries:[{...original,propertyId:"X"},reversal]})).toBeNull();
 expect(postControlledJournal({...input,entries:[{...original,currency:"SAR"},reversal]})).toBeNull();
 const altered={...reversal,lines:reversal.lines.map(l=>({...l,debitPiasters:l.debitPiasters/2,creditPiasters:l.creditPiasters/2})),debitTotalPiasters:5000,creditTotalPiasters:5000};
 expect(postControlledJournal({...input,entry:altered,entries:[original,altered]})).toBeNull();
 const duplicate={...reversal,id:"R2",sourceReference:"other-reference"};
 expect(postControlledJournal({...input,entries:[original,reversal,duplicate]})).toBeNull();
 const early={...reversal,entryDate:"2026-12-10"};
 expect(postControlledJournal({...input,entry:early,entries:[original,early]})).toBeNull();
});

it("separates period administration from front-office review permissions",()=>{
 const periods=open(),entry=draft();
 const frontOffice={...c,role:"frontDeskManager" as const,actorId:"B"};
 expect(financeActorAllowed(frontOffice)).toBe(true);
 expect(financeAdministrationAllowed(frontOffice)).toBe(false);
 expect(changeLocalPeriod({...args,...frontOffice,periods,action:"close"})).toBeNull();
 expect(postControlledJournal({...frontOffice,entry,entries:[entry],accounts,periods})?.status).toBe("posted");
 expect(financeAdministrationAllowed({...c,role:"financeDirector"})).toBe(true);
 expect(financeAdministrationAllowed(c)).toBe(true);
 expect(financeActorAllowed({...c,role:"frontDesk"})).toBe(false);
});
it("rejects duplicate employee or account identities and inactive or foreign actors",()=>{
 const a=staff[0]!,b=staff[1]!;
 expect(financeActorAllowed({...c,staff:[a,a]})).toBe(false);
 expect(financeActorAllowed({...c,staff:[a,{...b,accountId:a.accountId}]})).toBe(false);
 expect(financeActorAllowed({...c,staff:[{...a,accountId:""}]})).toBe(false);
 expect(financeActorAllowed({...c,staff:[{...a,propertyId:"X"}]})).toBe(false);
 expect(financeActorAllowed({...c,staff:[{...a,employmentStatus:"inactive" as unknown as typeof a.employmentStatus}]})).toBe(false);
 expect(financeActorAllowed({...c,staff:[a,{...b,propertyId:"X",accountId:a.accountId}]})).toBe(true);
});
