import {it,expect} from "vitest";
import {canConsolidatePreview,captureFinancialSnapshot,consolidateFinancialSnapshots,replaceFinancialSnapshot,type FinancialSnapshot} from "@/services/portfolio-finance-preview";
import {buildJournalEntryDraft,type ChartAccountPreview} from "@/services/accounting-ledger";
const month="2026-12",at="2026-12-12T10:00:00Z";
const properties=[{id:"A",currency:"SAR"},{id:"B",currency:"SAR"},{id:"C",currency:"EGP"},{id:"D",currency:"SAR"}];
const snapshot=(propertyId:string,currency:string,revenue:number):FinancialSnapshot=>({propertyId,currency,month,capturedAt:at,postedCount:1,revenue,expense:10,profit:revenue-10,assets:revenue-10,liabilities:0,equityIncludingResult:revenue-10});
it("aggregates matching hotels only, separates currencies and distinguishes missing reports",()=>{
 const result=consolidateFinancialSnapshots({properties,month,snapshots:[snapshot("A","SAR",100),snapshot("B","SAR",200),snapshot("C","EGP",900),snapshot("X","SAR",999),snapshot("D","EGP",999)]});
 expect(result).toMatchObject({includedCount:3,expectedCount:4});
 expect(result?.groups.find(g=>g.currency==="SAR")).toMatchObject({expectedCount:3,includedCount:2,amounts:{revenue:300,expense:20,profit:280}});
 expect(result?.groups.find(g=>g.currency==="EGP")?.amounts?.revenue).toBe(900);
 expect(result?.properties.find(p=>p.propertyId==="D")?.snapshot).toBeNull();
});
it("replaces a snapshot without double counting and rejects duplicates, invalid balances or overflow",()=>{
 const a=snapshot("A","SAR",100),b=snapshot("A","SAR",200);
 expect(replaceFinancialSnapshot([a],b)).toEqual([b]);
 expect(consolidateFinancialSnapshots({properties,month,snapshots:[a,b]})).toBeNull();
 expect(consolidateFinancialSnapshots({properties,month,snapshots:[{...a,profit:1}]})).toBeNull();
 expect(consolidateFinancialSnapshots({properties,month,snapshots:[snapshot("A","SAR",Number.MAX_SAFE_INTEGER),snapshot("B","SAR",100)]})).toBeNull();
 expect(consolidateFinancialSnapshots({properties,month,snapshots:[]})?.groups.every(g=>g.amounts===null)).toBe(true);
 expect(consolidateFinancialSnapshots({properties:[...properties,properties[0]!],month,snapshots:[]})).toBeNull();
});
it("allows company finance preview only and requires validated posted activity for capture",()=>{
 expect(canConsolidatePreview("financeDirector","company","company")).toBe(true);
 expect(canConsolidatePreview("propertyManager","property","property")).toBe(false);
 expect(canConsolidatePreview("financeDirector","property","property")).toBe(false);
 const accounts:ChartAccountPreview[]=[{id:"CASH",type:"asset"},{id:"REV",type:"revenue"}].map(a=>({id:a.id,type:a.type as ChartAccountPreview["type"],code:a.id,name:a.id,scope:"property",propertyId:"A",activeFrom:"2026-01-01",status:"active",postingAllowed:true}));
 const draft=buildJournalEntryDraft({id:"J",propertyId:"A",currency:"SAR",entryDate:"2026-12-12",description:"Sale",sourceReference:"sale",createdBy:"A",createdAt:at,periodOpen:true,lines:[{id:"1",accountId:"CASH",memo:"",debitPiasters:200,creditPiasters:0},{id:"2",accountId:"REV",memo:"",debitPiasters:0,creditPiasters:200}]});
 if(typeof draft==="string")throw Error(draft);
 const input={propertyId:"A",currency:"SAR",month,accounts,entries:[draft],budgets:[],allocations:[],cashAccountIds:[]};
 expect(captureFinancialSnapshot(input,at)).toBeNull();
 expect(captureFinancialSnapshot({...input,entries:[{...draft,status:"posted",postedBy:"B",postedAt:at}]},at)).toMatchObject({propertyId:"A",revenue:200,expense:0,profit:200,assets:200});
});
