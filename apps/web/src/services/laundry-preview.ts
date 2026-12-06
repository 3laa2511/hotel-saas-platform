export type LaundryStatus = "collected" | "received" | "sorted" | "washing" | "drying" | "finishing" | "inspection" | "ready" | "rewash" | "quarantined" | "condemned" | "dispatched" | "returned";
export interface LinenItem { id:string; sharedCode:string; name:{ar:string;en:string}; category:string; unit:string; parLevel:number; reusable:boolean }
export interface LaundryEvent { id:string; actorId:string; action:string; at:string; reason?:string }
export interface LaundryBatch { id:string; itemId:string; quantity:number; sourceLocation:string; destinationLocation:string; outsourced:boolean; provider?:string; status:LaundryStatus; createdAt:string; events:LaundryEvent[] }
export interface LaundryState { items:LinenItem[]; batches:LaundryBatch[]; audit:LaundryEvent[] }
export type LaundryError = "required_field"|"invalid_quantity"|"duplicate_id"|"not_found"|"invalid_transition"|"reason_required";
const stages:Record<LaundryStatus,LaundryStatus[]> = {
 collected:["received"], received:["sorted"], sorted:["washing"], washing:["drying"], drying:["finishing"], finishing:["inspection"],
 inspection:["ready","rewash","quarantined","condemned"], rewash:["washing"], quarantined:[], condemned:[], ready:["dispatched"], dispatched:["returned"], returned:[],
};
const validTime=(value:string)=>Number.isFinite(Date.parse(value));
const nonblank=(...values:string[])=>values.every(value=>value.trim().length>0);
export function createLaundryState():LaundryState {
 return {items:[
  {id:"LIN-SHEET",sharedCode:"TEXTILE-SHEET-01",name:{ar:"ملاءة سرير مزدوج",en:"Double bed sheet"},category:"bed_linen",unit:"piece",parLevel:180,reusable:true},
  {id:"LIN-TOWEL",sharedCode:"TEXTILE-TOWEL-01",name:{ar:"منشفة حمام",en:"Bath towel"},category:"bath_linen",unit:"piece",parLevel:240,reusable:true},
  {id:"LIN-ROBE",sharedCode:"TEXTILE-ROBE-01",name:{ar:"رداء حمام",en:"Bathrobe"},category:"guest_linen",unit:"piece",parLevel:60,reusable:true},
 ],batches:[],audit:[]};
}
export function createLaundryBatch(state:LaundryState,batch:LaundryBatch,actorId:string):LaundryState|LaundryError {
 if(!state.items.some(item=>item.id===batch.itemId))return "not_found";
 if(state.batches.some(item=>item.id===batch.id))return "duplicate_id";
 if(!nonblank(batch.id,batch.sourceLocation,batch.destinationLocation,actorId)||!Number.isSafeInteger(batch.quantity)||batch.quantity<1||!validTime(batch.createdAt))return "invalid_quantity";
 if(batch.status!=="collected"||batch.events.length!==0)return "invalid_transition";
 if(batch.outsourced&&!nonblank(batch.provider??""))return "required_field";
 const event={id:batch.id+"-CREATE",actorId,action:"batch_created",at:batch.createdAt};
 return {...state,batches:[...state.batches,{...batch,events:[event]}],audit:[...state.audit,event]};
}
export function transitionLaundryBatch(state:LaundryState,id:string,nextStatus:LaundryStatus,actorId:string,at:string,reason=""):LaundryState|LaundryError {
 const batch=state.batches.find(item=>item.id===id);
 if(!batch)return "not_found";
 if(!stages[batch.status].includes(nextStatus)||!nonblank(actorId)||!validTime(at))return "invalid_transition";
 if(["rewash","quarantined","condemned"].includes(nextStatus)&&!reason.trim())return "reason_required";
 const event:LaundryEvent={id:id+"-EV-"+(batch.events.length+1),actorId,action:"status_"+nextStatus,at,...(reason.trim()?{reason:reason.trim()}:{})};
 const updated={...batch,status:nextStatus,events:[...batch.events,event]};
 return {...state,batches:state.batches.map(item=>item.id===id?updated:item),audit:[...state.audit,event]};
}
export function nextLaundryStatuses(status:LaundryStatus):LaundryStatus[]{return [...stages[status]];}
