import {it,expect} from "vitest";
import {buildFinancialReport,compareFinancialPeriods} from "@/services/financial-report-preview";
import {buildJournalEntryDraft,type ChartAccountPreview,type JournalEntry} from "@/services/accounting-ledger";
const accounts:ChartAccountPreview[]=[{id:"CASH",type:"asset"},{id:"BANK",type:"asset"},{id:"AR",type:"asset"},{id:"AP",type:"liability"},{id:"CAP",type:"equity"},{id:"REV",type:"revenue"},{id:"EXP",type:"expense"}].map(a=>({id:a.id,type:a.type as ChartAccountPreview["type"],code:a.id,name:a.id,scope:"property",propertyId:"P",activeFrom:"2026-01-01",status:"active",postingAllowed:true}));
function entry(id:string,date:string,debit:string,credit:string,amount:number):JournalEntry{
 const draft=buildJournalEntryDraft({id,propertyId:"P",currency:"SAR",entryDate:date,description:id,sourceReference:id,createdBy:"A",createdAt:date+"T10:00:00Z",periodOpen:true,lines:[{id:"1",accountId:debit,memo:"",debitPiasters:amount,creditPiasters:0},{id:"2",accountId:credit,memo:"",debitPiasters:0,creditPiasters:amount}]});
 if(typeof draft==="string")throw Error(draft);
 return {...draft,status:"posted",postedBy:"B",postedAt:date+"T11:00:00Z"};
}
const entries=[entry("capital","2026-11-01","CASH","CAP",1000),entry("sale","2026-12-01","AR","REV",800),entry("receipt","2026-12-02","BANK","AR",500),entry("cost","2026-12-03","EXP","AP",300),entry("payment","2026-12-04","AP","BANK",200),entry("transfer","2026-12-05","BANK","CASH",100)];
const input={propertyId:"P",currency:"SAR",month:"2026-12",accounts,entries,budgets:[],allocations:[],cashAccountIds:["CASH","BANK"]};
it("reconciles accrual income, available cumulative position and cash movement without double counting transfers",()=>{
 const report=buildFinancialReport(input);
 expect(report?.income).toMatchObject({revenue:800,expense:300,profit:500});
 expect(report?.position).toMatchObject({assets:1600,liabilities:100,equity:1000,cumulativeResult:500,equityIncludingResult:1500,openingBalancesIncluded:false});
 expect(report?.cash).toMatchObject({inflows:500,outflows:200,net:300});
 expect(report?.cash?.movements.map(r=>r.entryId)).toEqual(["receipt","payment"]);
 expect(report?.departments.unallocated).toBe(300);
});
it("compares distinct earlier periods and isolates property, currency, drafts and future movements",()=>{
 const future=entry("future","2027-01-01","CASH","REV",100);
 const extra=[{...entries[1]!,id:"X",propertyId:"X"},{...entries[1]!,id:"C",currency:"EGP"},{...entries[1]!,id:"D",status:"draft" as const},future];
 const result=compareFinancialPeriods({...input,entries:[...entries,...extra]},"2026-11");
 expect(result?.change).toEqual({revenue:800,expense:300,profit:500});
 expect(result?.prior.cash?.net).toBe(1000);
 expect(result?.report.postedCount).toBe(5);
 expect(compareFinancialPeriods(input,input.month)).toBeNull();
});
it("requires explicit valid cash account selection and rejects corrupt postings or ambiguous chart accounts",()=>{
 expect(buildFinancialReport({...input,cashAccountIds:[]})?.cash).toBeNull();
 expect(buildFinancialReport({...input,cashAccountIds:["REV"]})).toBeNull();
 expect(buildFinancialReport({...input,cashAccountIds:["CASH","CASH"]})).toBeNull();
 expect(buildFinancialReport({...input,entries:[...entries,{...entries[1]!,id:"duplicate-source"}]})).toBeNull();
 expect(buildFinancialReport({...input,entries:[{...entries[0]!,creditTotalPiasters:1}]})).toBeNull();
 expect(buildFinancialReport({...input,accounts:[...accounts,accounts[0]!]})).toBeNull();
});
it("treats a posted credit to expense as a reduction in accrual expense",()=>{
 const report=buildFinancialReport({...input,entries:[...entries,entry("credit","2026-12-06","AP","EXP",50)]});
 expect(report?.income).toMatchObject({expense:250,profit:550});
 expect(report?.departments.total).toBe(250);
});

it("rejects invalid historical approval metadata even outside the current reporting month",()=>{
 const historical=entries[0]!,remaining=entries.slice(1);
 expect(buildFinancialReport(input)?.position.assets).toBe(1600);
 expect(buildFinancialReport({...input,entries:[{...historical,postedBy:historical.createdBy},...remaining]})).toBeNull();
 expect(buildFinancialReport({...input,entries:[{...historical,postedAt:"invalid"},...remaining]})).toBeNull();
 expect(buildFinancialReport({...input,entries:[{...historical,postedAt:"2026-10-31T10:00:00Z"},...remaining]})).toBeNull();
});
