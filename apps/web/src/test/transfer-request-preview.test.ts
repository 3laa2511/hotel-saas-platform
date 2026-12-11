import {describe,it,expect} from "vitest";
import {createStayOperationsFixture} from "@/fixtures/stay-operations";
import {requestTransfer,reviewTransfer,rescheduleTransfer,requestGuestTransfer,guestTransferSummary} from "@/services/transfer-request-preview";
const stay={...createStayOperationsFixture().reservations[0]!,status:"confirmed" as const,guestCount:2};
const ctx={propertyId:"P1",actor:"A",activeStaffIds:["A","B"],allowed:true,at:"2026-12-11T10:00:00Z",reservations:[stay]};
const draft={id:"T1",reservationId:stay.id,direction:"pickup" as const,date:"2026-12-12",time:"10:00",origin:"Airport",destination:"Hotel",passengers:2,luggage:1,travelRef:""};
describe("transfer request preview",()=>{
 it("reopens review after a schedule change and prevents self review",()=>{
 const rows=requestTransfer([],ctx,draft)!;
 const reviewed=reviewTransfer(rows,{...ctx,actor:"B"},"T1","reviewed","Review")!;
 const changed=rescheduleTransfer(reviewed,{...ctx,actor:"B"},"T1","2026-12-13","11:00","Changed flight")!;
 expect(changed[0]?.status).toBe("requested");
 expect(changed[0]?.events).toHaveLength(3);
 expect(reviewTransfer(changed,{...ctx,actor:"B"},"T1","reviewed","Review")).toBeNull();
 expect(reviewTransfer(changed,ctx,"T1","reviewed","Review")?.[0]?.status).toBe("reviewed");
 expect(rescheduleTransfer(changed,ctx,"T1","2026-12-13","11:00","No change")).toBeNull();
 });

 it("records request without dispatch and rejects duplicates",()=>{
 const rows=requestTransfer([],ctx,draft)!;
 expect(rows[0]?.status).toBe("requested");
 expect(requestTransfer(rows,ctx,{...draft,id:"T2"})).toBeNull();
 });
 it("rejects invalid scope, actors, passengers and dates",()=>{
 expect(requestTransfer([], {...ctx,allowed:false},draft)).toBeNull();
 expect(requestTransfer([], {...ctx,actor:"C"},draft)).toBeNull();
 expect(requestTransfer([], {...ctx,reservations:[]},draft)).toBeNull();
 expect(requestTransfer([],ctx,{...draft,passengers:3})).toBeNull();
 expect(requestTransfer([],ctx,{...draft,date:"2026-02-30"})).toBeNull();
 });
 it("requires independent review and preserves cancellation history",()=>{
 const rows=requestTransfer([],ctx,draft)!;
 expect(reviewTransfer(rows,ctx,"T1","reviewed","Review")).toBeNull();
 expect(reviewTransfer(rows,{...ctx,propertyId:"P2",actor:"B"},"T1","reviewed","Review")).toBeNull();
 const reviewed=reviewTransfer(rows,{...ctx,actor:"B"},"T1","reviewed","Review")!;
 expect(reviewed[0]?.status).toBe("reviewed");
 const cancelled=reviewTransfer(reviewed,ctx,"T1","cancelled","Changed plans")!;
 expect(cancelled[0]?.events).toHaveLength(3);
 expect(reviewTransfer(cancelled,ctx,"T1","cancelled","Again")).toBeNull();
 });
});

it("scopes verified guest transfer intake and safe summary to the sample reservation",()=>{
 const guest={propertyId:"P1",reservationId:stay.id,verified:true,at:ctx.at,reservations:[stay]};
 expect(requestGuestTransfer([],{...guest,verified:false},draft)).toBeNull();
 expect(requestGuestTransfer([],{...guest,reservationId:"other"},draft)).toBeNull();
 const rows=requestGuestTransfer([],guest,draft)!;
 expect(rows[0]?.events[0]?.actor).toBe("Guest portal");
 expect(reviewTransfer(rows,ctx,"T1","reviewed","Reviewed")?.[0]?.status).toBe("reviewed");
 const summary=guestTransferSummary([...rows,{...rows[0]!,id:"other",propertyId:"P2"}],guest);
 expect(summary).toHaveLength(1);
 expect(summary[0]).not.toHaveProperty("events");
 expect(guestTransferSummary(rows,{...guest,verified:false})).toEqual([]);
});
