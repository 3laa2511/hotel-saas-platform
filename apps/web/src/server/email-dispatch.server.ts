import { z } from "zod";

type Outcome = {kind:"accepted";reference:string} | {kind:"retryable_rejection"|"permanent_rejection"|"ambiguous"};
type Lease={jobId:string;token:string};
const payloadSchema=z.object({
 companyId:z.string().uuid(),propertyId:z.string().uuid(),
 recipient:z.string().email().max(254),
 hotel:z.string().min(1).max(200),
 category:z.enum(["booking","offer"]),
 kind:z.enum(["confirmed","cancelled","expired","room_changed","dates_changed","date_request_approved","date_request_rejected","offer"]),
 offerTitle:z.string().nullable(),
 idempotencyKey:z.string().regex(/^hotel-email-[0-9a-f-]{36}$/),
});
type Payload=z.infer<typeof payloadSchema>;
export interface EmailDispatchStore {
 leaseOne():Promise<Lease|null>;
 begin(lease:Lease):Promise<unknown>;
 finish(lease:Lease,outcome:Outcome):Promise<boolean>;
}
type Sender=(message:Payload)=>Promise<Outcome>;
/** Single-job orchestration; database adapter and scheduling are explicit deployment dependencies. */
export async function dispatchOneEmail(store:EmailDispatchStore,send:Sender):Promise<"empty"|"skipped"|"recorded"|"unconfirmed">{
 const lease=await store.leaseOne();
 if(!lease)return "empty";
 const raw=await store.begin(lease);
 if(raw===null)return "skipped";
 const parsed=payloadSchema.safeParse(raw);
 let outcome:Outcome;
 if(!parsed.success||parsed.data.idempotencyKey!=="hotel-email-"+lease.jobId)outcome={kind:"permanent_rejection"};
 else{
  try{outcome=await send(parsed.data);}catch{outcome={kind:"ambiguous"};}
 }
 // If persistence fails, the DB lease will become uncertain; never retry the provider here.
 try{return await store.finish(lease,outcome)?"recorded":"unconfirmed";}catch{return "unconfirmed";}
}
const senderConfig=z.object({apiKey:z.string().regex(/^re_[A-Za-z0-9_-]+$/),from:z.string().email(),accountUrl:z.string().url(),enabled:z.literal(true)});
const acceptance=z.object({id:z.string().min(1).max(200).regex(/^[A-Za-z0-9_.:-]+$/)});
/** Opt-in adapter. Marketing dispatch deliberately disabled until unsubscribe handling is deployed. */
export function createResendBookingSender(config:unknown,fetcher:typeof fetch=fetch):Sender{
 const parsed=senderConfig.parse(config);
 const url=new URL(parsed.accountUrl);
 if(url.protocol!=="https:"||url.username||url.password||url.search||url.hash)throw new Error("invalid_account_url");
 return async(message)=>{
  if(message.category!=="booking"||message.kind==="offer")return {kind:"permanent_rejection"};
  // Minimize information in external messages. No guest name, amount, dates, reservation ID or claim code.
  const link=new URL(url);
  link.searchParams.set("companyId",message.companyId);
  link.searchParams.set("propertyId",message.propertyId);
  const subject="تحديث على حجزك | Booking update";
  const text="لديك تحديث على حجزك. سجّل الدخول إلى حسابك للاطلاع على التفاصيل وإدارة تفضيلات الإشعارات.\nYou have a booking update. Sign in to view details and manage notification preferences.\n"+link.toString();
  try{
   const response=await fetcher("https://api.resend.com/emails",{
    method:"POST",headers:{Authorization:"Bearer "+parsed.apiKey,"Content-Type":"application/json","Idempotency-Key":message.idempotencyKey},
    body:JSON.stringify({from:parsed.from,to:[message.recipient],subject,text}),cache:"no-store",redirect:"error",signal:AbortSignal.timeout(10000),
   });
   if(response.ok){
    const result=acceptance.safeParse(await response.json());
    return result.success?{kind:"accepted",reference:result.data.id}:{kind:"ambiguous"};
   }
   if(response.status===429){
    const error=z.object({name:z.string()}).safeParse(await response.json());
    return error.success&&error.data.name==="rate_limit_exceeded"?{kind:"retryable_rejection"}:{kind:"ambiguous"};
   }
   if([400,401,403,422].includes(response.status))return {kind:"permanent_rejection"};
   return {kind:"ambiguous"};
  }catch{return {kind:"ambiguous"};}
 };
}
