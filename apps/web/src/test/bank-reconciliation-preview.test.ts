import {it,expect} from "vitest";
import {addStatementRow,changeReconciliation,isCurrentReconciliation,reconciliationReceipts,type ReconciliationReceipt} from "@/services/bank-reconciliation-preview";
import {createReceivablesPreview} from "@/services/accounts-receivable-preview";
import type {FolioRecord} from "@/services/folios";
const c={propertyId:"P",currency:"SAR",actor:"A",allowed:true,activeStaffIds:["A","B"],at:"2026-12-11T10:00:00Z"};
const d={id:"S",method:"card_pos" as const,reference:"POS-1",date:"2026-12-10",amountMinor:1000};
const p:ReconciliationReceipt={key:"folio:F:P1",method:"card_pos",reference:"pos-1",amountMinor:1000};
it("requires exact unique scoped receipts and distinct review",()=>{
 const rows=addStatementRow([],c,d)!;
 expect(addStatementRow(rows,c,{...d,id:"S2",reference:"pos-1"})).toBeNull();
 expect(changeReconciliation(rows,c,"S","propose","Review",[{...p,amountMinor:900}])).toBeNull();
 expect(changeReconciliation(rows,c,"S","propose","Review",[p,{...p,key:"ar:duplicate"}])).toBeNull();
 expect(changeReconciliation(rows,{...c,propertyId:"Q"},"S","propose","Review",[p])).toBeNull();
 const proposed=changeReconciliation(rows,c,"S","propose","Review",[p])!;
 expect(changeReconciliation(proposed,c,"S","approve","Self",[p])).toBeNull();
 const matched=changeReconciliation(proposed,{...c,actor:"B"},"S","approve","Independent",[p])!;
 expect(isCurrentReconciliation(matched[0]!,[p])).toBe(true);
 expect(isCurrentReconciliation(matched[0]!,[])).toBe(false);
 expect(changeReconciliation(matched,{...c,actor:"B"},"S","reopen","Self",[p])).toBeNull();
 expect(changeReconciliation(matched,c,"S","reopen","Changed source",[])?.[0]?.status).toBe("unmatched");
});
it("projects only eligible existing receipts without changing payment state",()=>{
 const f:FolioRecord={id:"F",propertyId:"P",currency:"SAR",reservationId:"R",guestName:"Sample",stayDates:"",charges:[],events:[],payments:[{id:"P1",method:"card_pos",reference:"pos-1",status:"received_preview",amountPiasters:1000,payerType:"guest",payerName:"Sample"},{id:"P2",method:"bank_transfer",reference:"bank",status:"pending_verification",amountPiasters:1000,payerType:"guest",payerName:"Sample"},{id:"P3",method:"card_pos",reference:"refund",status:"refunded_preview",amountPiasters:1000,payerType:"guest",payerName:"Sample"}]};
 expect(reconciliationReceipts("P","SAR",[f,{...f,propertyId:"Q"}],createReceivablesPreview("P"))).toEqual([p]);
 expect(f.payments[1]?.status).toBe("pending_verification");
});
