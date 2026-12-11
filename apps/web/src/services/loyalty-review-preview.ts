import {adjustGuestLoyaltyPoints} from "@/services/guest-relationship";
import type {GuestProfilePreview} from "@/services/guest-profiles";
export interface LoyaltyAdjustmentRequest {id:string;propertyId:string;guestId:string;deltaPoints:number;reason:string;requestedBy:string;requestedAt:string;status:"pending"|"approved"|"rejected";reviewedBy?:string;reviewedAt?:string;reviewReason?:string;}
export function requestLoyaltyAdjustment(input:Omit<LoyaltyAdjustmentRequest,"status">,profile:GuestProfilePreview|undefined):LoyaltyAdjustmentRequest|null {
 if(!profile||profile.propertyId!==input.propertyId||profile.id!==input.guestId||!input.id.trim()||!input.requestedBy.trim()||!Number.isSafeInteger(input.deltaPoints)||!input.deltaPoints||input.reason.trim().length<8||!Number.isFinite(Date.parse(input.requestedAt)))return null;
 return {...input,reason:input.reason.trim(),status:"pending"};
}
export function reviewLoyaltyAdjustment(input:{request:LoyaltyAdjustmentRequest;propertyId:string;profile:GuestProfilePreview|undefined;reviewer:string;at:string;decision:"approved"|"rejected";reason:string}):{request:LoyaltyAdjustmentRequest;profile:GuestProfilePreview}|null{
 const {request,profile,reviewer,at,decision,reason}=input;
 if(!profile||request.propertyId!==input.propertyId||profile.propertyId!==input.propertyId||profile.id!==request.guestId||request.status!=="pending"||!reviewer.trim()||reviewer.trim()===request.requestedBy.trim()||reason.trim().length<8||!Number.isFinite(Date.parse(at)))return null;
 if(profile.loyaltyEvents?.some(event=>event.id===request.id))return null;
 const next=decision==="approved"?adjustGuestLoyaltyPoints({profile,id:request.id,deltaPoints:request.deltaPoints,reason:request.reason,actorId:request.requestedBy,approvedBy:reviewer,occurredAt:at}):profile;
 if(typeof next==="string")return null;
 return {request:{...request,status:decision,reviewedBy:reviewer,reviewedAt:at,reviewReason:reason.trim()},profile:next};
}
