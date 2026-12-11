import type {SavedGroupDraft} from "@/services/group-draft-preview";
export type GroupEnquiryStatus="new"|"qualified"|"proposal"|"reviewed"|"handoff"|"lost";
export interface ProposalPreview {id:string;version:number;draftId:string;sourceKey:string;currency:string;roomSubtotalMinor:number;validThrough:string;terms:string;createdBy:string;createdAt:string;reviewedBy?:string;reviewedAt?:string;}
export interface GroupEnquiry {id:string;propertyId:string;name:string;organization:string;coordinator:string;arrival:string;departure:string;requestedRooms:number;requirements:string;createdBy:string;status:GroupEnquiryStatus;proposals:ProposalPreview[];history:{actor:string;at:string;action:string;reason:string}[];}
export function validDate(value:string){if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;const d=new Date(value+"T00:00:00Z");return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===value;}
type EnquiryInput=Omit<GroupEnquiry,"status"|"proposals"|"history">;
export function createGroupEnquiry(input:EnquiryInput,at:string):GroupEnquiry|null {
 if(![input.id,input.propertyId,input.name,input.organization,input.coordinator,input.createdBy].every(v=>v.trim())||!validDate(input.arrival)||!validDate(input.departure)||input.departure<=input.arrival||!Number.isSafeInteger(input.requestedRooms)||input.requestedRooms<1||!Number.isFinite(Date.parse(at)))return null;
 return {...input,name:input.name.trim(),organization:input.organization.trim(),coordinator:input.coordinator.trim(),status:"new",proposals:[],history:[{actor:input.createdBy,at,action:"created",reason:""}]};
}
export function changeEnquiry(input:{record:GroupEnquiry;propertyId:string;actor:string;at:string;next:"qualified"|"lost";reason:string}):GroupEnquiry|null{
 const {record,actor,at,next,reason}=input;if(record.propertyId!==input.propertyId||!actor.trim()||!reason.trim()||!Number.isFinite(Date.parse(at)))return null;
 if(next==="qualified"?record.status!=="new":!["new","qualified","proposal","reviewed"].includes(record.status))return null;
 return {...record,status:next,history:[...record.history,{actor,at,action:next,reason:reason.trim()}]};
}
function draftMatches(record:GroupEnquiry,draft:SavedGroupDraft|undefined,currency:string):draft is SavedGroupDraft{
 return Boolean(draft&&draft.propertyId===record.propertyId&&draft.sourceDraft.propertyId===record.propertyId&&draft.currency===currency&&draft.arrival===record.arrival&&draft.departure===record.departure&&draft.summary.roomCount===record.requestedRooms&&Number.isSafeInteger(draft.summary.roomSubtotalPiasters)&&draft.summary.roomSubtotalPiasters>0&&draft.sourceKey);
}
export function addGroupProposal(input:{record:GroupEnquiry;propertyId:string;currency:string;draft:SavedGroupDraft|undefined;id:string;validThrough:string;businessDate:string;terms:string;actor:string;at:string}):GroupEnquiry|null{
 const {record,draft,actor,at,terms,validThrough}=input;
 if(record.propertyId!==input.propertyId||!["qualified","proposal","reviewed"].includes(record.status)||!actor.trim()||!input.id.trim()||!terms.trim()||!validDate(validThrough)||!validDate(input.businessDate)||validThrough<input.businessDate||validThrough>record.arrival||!Number.isFinite(Date.parse(at))||!draftMatches(record,draft,input.currency)||record.proposals.some(row=>row.id===input.id))return null;
 const proposal:ProposalPreview={id:input.id,version:record.proposals.length+1,draftId:draft.id,sourceKey:draft.sourceKey,currency:draft.currency,roomSubtotalMinor:draft.summary.roomSubtotalPiasters,validThrough,terms:terms.trim(),createdBy:actor,createdAt:at};
 return {...record,status:"proposal",proposals:[...record.proposals,proposal],history:[...record.history,{actor,at,action:"proposal_created",reason:proposal.id}]};
}
export function reviewGroupProposal(input:{record:GroupEnquiry;propertyId:string;currency:string;draft:SavedGroupDraft|undefined;actor:string;at:string;businessDate:string;reason:string;next:"reviewed"|"handoff"}):GroupEnquiry|null {
 const {record,actor,at,next,reason,draft}=input;const proposal=record.proposals.at(-1);
 if(record.propertyId!==input.propertyId||!proposal||!actor.trim()||!reason.trim()||!Number.isFinite(Date.parse(at))||!validDate(input.businessDate)||proposal.validThrough<input.businessDate||!draftMatches(record,draft,input.currency)||draft.id!==proposal.draftId||draft.sourceKey!==proposal.sourceKey||draft.summary.roomSubtotalPiasters!==proposal.roomSubtotalMinor||proposal.currency!==input.currency)return null;
 if(next==="reviewed"&&(record.status!=="proposal"||actor===proposal.createdBy))return null;
 if(next==="handoff"&&(record.status!=="reviewed"||!proposal.reviewedBy))return null;
 return {...record,status:next,proposals:next==="reviewed"?record.proposals.map(row=>row.id===proposal.id?{...row,reviewedBy:actor,reviewedAt:at}:row):record.proposals,history:[...record.history,{actor,at,action:next,reason:reason.trim()}]};
}
