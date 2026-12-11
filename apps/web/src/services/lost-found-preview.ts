export type LostItemCategory="clothing"|"accessory"|"ordinary"|"restricted";
export interface CustodyEvent {actor:string;at:string;action:string;reason:string;}
export interface FoundItem {id:string;propertyId:string;category:LostItemCategory;description:string;location:string;condition:string;foundAt:string;reporter:string;registeredAt:string;status:"reported"|"inCustody"|"returned"|"referred";custodian?:string;storage?:string;events:CustodyEvent[];}
export interface MissingReport {id:string;propertyId:string;reference:string;description:string;location:string;recordedBy:string;status:"open"|"matched"|"returned";events:CustodyEvent[];}
export interface LostClaim {id:string;propertyId:string;itemId:string;reportId:string;recordedBy:string;status:"pending"|"approved"|"rejected"|"returned";reviewedBy?:string;events:CustodyEvent[];}
export interface LostFoundPreview {items:FoundItem[];reports:MissingReport[];claims:LostClaim[];}
export const emptyLostFound=():LostFoundPreview=>({items:[],reports:[],claims:[]});
type Actor={propertyId:string;actor:string;at:string;canReview:boolean;canOperate:boolean;activeStaffIds:readonly string[]};
const filled=(...s:string[])=>s.every(v=>typeof v==="string"&&v.trim().length>0&&v.length<=500);
const valid=(ctx:Actor)=>filled(ctx.propertyId,ctx.actor)&&ctx.canOperate&&ctx.activeStaffIds.includes(ctx.actor)&&Number.isFinite(Date.parse(ctx.at));
const event=(ctx:Actor,action:string,reason:string):CustodyEvent=>({actor:ctx.actor,at:ctx.at,action,reason:reason.trim()});
const idAvailable=(state:LostFoundPreview,id:string)=>filled(id)&&![...state.items,...state.reports,...state.claims].some(row=>row.id===id);
export function recordFoundItem(state:LostFoundPreview,ctx:Actor,input:{id:string;category:LostItemCategory;description:string;location:string;condition:string;foundAt:string}):LostFoundPreview|null{
 if(!valid(ctx)||!idAvailable(state,input.id)||!filled(input.description,input.location,input.condition)||!["clothing","accessory","ordinary","restricted"].includes(input.category)||!Number.isFinite(Date.parse(input.foundAt))||Date.parse(input.foundAt)>Date.parse(ctx.at))return null;
 const status=input.category==="restricted"?"referred":"reported";
 const item:FoundItem={...input,propertyId:ctx.propertyId,reporter:ctx.actor,registeredAt:ctx.at,status,events:[event(ctx,status,status==="referred"?"Refer to responsible safety/security function; no custody recorded":"Initial report")]};
 return {...state,items:[item,...state.items]};
}
export function receiveFoundItem(state:LostFoundPreview,ctx:Actor,input:{itemId:string;storage:string;condition:string;reason:string}):LostFoundPreview|null{
 const item=state.items.find(row=>row.id===input.itemId&&row.propertyId===ctx.propertyId);
 if(!valid(ctx)||!item||!filled(input.storage,input.condition,input.reason)||item.category==="restricted"||!["reported","inCustody"].includes(item.status)||(item.custodian??item.reporter)===ctx.actor||state.claims.some(row=>row.itemId===item.id&&row.propertyId===ctx.propertyId&&row.status==="approved"))return null;
 const previous=item.custodian??item.reporter;
 const next:FoundItem={...item,status:"inCustody",custodian:ctx.actor,storage:input.storage.trim(),condition:input.condition.trim(),events:[...item.events,event(ctx,"custodyReceived","From "+previous+"; storage "+input.storage+"; condition "+input.condition+"; "+input.reason)]};
 return {...state,items:state.items.map(row=>row===item?next:row)};
}
export function recordMissingReport(state:LostFoundPreview,ctx:Actor,input:{id:string;reference:string;description:string;location:string}):LostFoundPreview|null{
 if(!valid(ctx)||!idAvailable(state,input.id)||!filled(input.reference,input.description,input.location))return null;
 return {...state,reports:[{...input,propertyId:ctx.propertyId,recordedBy:ctx.actor,status:"open",events:[event(ctx,"reported","Unverified sample claim report")]},...state.reports]};
}
export function proposeClaim(state:LostFoundPreview,ctx:Actor,input:{id:string;itemId:string;reportId:string;reason:string}):LostFoundPreview|null{
 const item=state.items.find(row=>row.id===input.itemId&&row.propertyId===ctx.propertyId),report=state.reports.find(row=>row.id===input.reportId&&row.propertyId===ctx.propertyId);
 if(!valid(ctx)||!idAvailable(state,input.id)||!item||item.category==="restricted"||item.status!=="inCustody"||!item.custodian||!report||report.status!=="open"||!filled(input.reason)||state.claims.some(row=>row.propertyId===ctx.propertyId&&["pending","approved"].includes(row.status)&&(row.itemId===item.id||row.reportId===report.id)))return null;
 return {...state,claims:[{id:input.id,propertyId:ctx.propertyId,itemId:item.id,reportId:report.id,recordedBy:ctx.actor,status:"pending",events:[event(ctx,"matchProposed",input.reason)]},...state.claims]};
}
export function reviewClaim(state:LostFoundPreview,ctx:Actor,input:{claimId:string;decision:"approved"|"rejected";reason:string;verificationRef:string}):LostFoundPreview|null{
 const claim=state.claims.find(row=>row.id===input.claimId&&row.propertyId===ctx.propertyId),item=state.items.find(row=>row.id===claim?.itemId&&row.propertyId===ctx.propertyId),report=state.reports.find(row=>row.id===claim?.reportId&&row.propertyId===ctx.propertyId);
 if(!valid(ctx)||!ctx.canReview||!claim||claim.status!=="pending"||!item||item.status!=="inCustody"||item.category==="restricted"||!report||report.status!=="open"||[item.reporter,item.custodian,claim.recordedBy,report.recordedBy].includes(ctx.actor)||!filled(input.reason)||input.reason.trim().length<8||(input.decision==="approved"&&!filled(input.verificationRef))||!["approved","rejected"].includes(input.decision))return null;
 const next:LostClaim={...claim,status:input.decision,reviewedBy:ctx.actor,events:[...claim.events,event(ctx,input.decision,input.reason+(input.decision==="approved"?"; sample verification reference "+input.verificationRef:""))]};
 return {...state,claims:state.claims.map(row=>row===claim?next:row),reports:state.reports.map(row=>row===report&&input.decision==="approved"?{...row,status:"matched",events:[...row.events,event(ctx,"matched",claim.id)]}:row)};
}
export function recordReturn(state:LostFoundPreview,ctx:Actor,input:{claimId:string;acknowledgementRef:string;condition:string}):LostFoundPreview|null{
 const claim=state.claims.find(row=>row.id===input.claimId&&row.propertyId===ctx.propertyId),item=state.items.find(row=>row.id===claim?.itemId&&row.propertyId===ctx.propertyId),report=state.reports.find(row=>row.id===claim?.reportId&&row.propertyId===ctx.propertyId);
 if(!valid(ctx)||!claim||claim.status!=="approved"||!claim.reviewedBy||!item||item.status!=="inCustody"||item.category==="restricted"||item.custodian!==ctx.actor||claim.reviewedBy===ctx.actor||!report||report.status!=="matched"||!filled(input.acknowledgementRef,input.condition))return null;
 const e=event(ctx,"returnRecorded","Sample acknowledgement "+input.acknowledgementRef+"; condition "+input.condition);
 return {...state,items:state.items.map(row=>row===item?{...row,status:"returned",condition:input.condition,events:[...row.events,e]}:row),reports:state.reports.map(row=>row===report?{...row,status:"returned",events:[...row.events,e]}:row),claims:state.claims.map(row=>row===claim?{...row,status:"returned",events:[...row.events,e]}:row)};
}
