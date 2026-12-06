import { describe, expect, it } from "vitest";
import { createLaundryBatch, createLaundryState, nextLaundryStatuses, transitionLaundryBatch } from "@/services/laundry-preview";
const at="2026-12-06T12:00:00.000Z";
const batch={id:"LB-1",itemId:"LIN-SHEET",quantity:24,sourceLocation:"HK-LINEN",destinationLocation:"LAUNDRY",outsourced:false,status:"collected" as const,createdAt:at,events:[]};
describe("laundry batch preview",()=>{
 it("creates a batch only for a known linen item and positive whole quantity",()=>{
  const state=createLaundryState();
  expect(createLaundryBatch(state,{...batch,quantity:0},"EMP-1")).toBe("invalid_quantity");
  const created=createLaundryBatch(state,batch,"EMP-1");
  expect(typeof created).not.toBe("string");
  if(typeof created!=="string")expect(created.batches[0]).toMatchObject({id:"LB-1",status:"collected",quantity:24});
 });
 it("enforces the processing sequence and records every transition",()=>{
  let state=createLaundryState();const created=createLaundryBatch(state,batch,"EMP-1");if(typeof created==="string")throw new Error(created);state=created;
  expect(transitionLaundryBatch(state,"LB-1","washing","EMP-2",at)).toBe("invalid_transition");
  for(const status of ["received","sorted","washing","drying","finishing","inspection","ready","dispatched","returned"] as const){const next=transitionLaundryBatch(state,"LB-1",status,"EMP-2",at);if(typeof next==="string")throw new Error(next);state=next;}
  expect(state.batches[0]?.status).toBe("returned");
  expect(state.batches[0]?.events).toHaveLength(10);
 });
 it("requires a reason for rewash, quarantine and condemnation and supports a rewash loop",()=>{
  let state=createLaundryState();const created=createLaundryBatch(state,batch,"EMP-1");if(typeof created==="string")throw new Error(created);state=created;
  for(const status of ["received","sorted","washing","drying","finishing","inspection"] as const){const next=transitionLaundryBatch(state,"LB-1",status,"EMP-2",at);if(typeof next==="string")throw new Error(next);state=next;}
  expect(transitionLaundryBatch(state,"LB-1","rewash","EMP-2",at)).toBe("reason_required");
  const rewash=transitionLaundryBatch(state,"LB-1","rewash","EMP-2",at,"Stain remained after first wash");if(typeof rewash==="string")throw new Error(rewash);state=rewash;
  expect(nextLaundryStatuses(state.batches[0]!.status)).toEqual(["washing"]);
 });
 it("requires a provider for outsourced batches",()=>{
  const state=createLaundryState();
  expect(createLaundryBatch(state,{...batch,id:"LB-2",outsourced:true},"EMP-1")).toBe("required_field");
 });
});
