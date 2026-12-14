import {useState} from "react";
import {z} from "zod";
type Scope={companyId:string;propertyId:string};
const uuid=z.string().uuid(),minor=z.number().int().nonnegative().safe();
const kind=z.enum(["initialDemand","debitAdjustment","creditAdjustment"]);
const quoteSchema=z.strictObject({documentType:z.literal("operationalBilling"),groupId:uuid,kind,initialDocumentId:uuid.nullable(),groupName:z.string(),propertyName:z.string(),accountId:uuid,accountName:z.string(),dueDate:z.string(),currency:z.string().length(3),totalMinor:minor,lines:z.array(z.strictObject({postingId:uuid,reservationId:uuid,amountMinor:minor,occurredAt:z.string()})).min(1).max(50)});
const docSchema=z.object({id:uuid,documentNo:z.number().int().positive(),issuedAt:z.string(),snapshot:quoteSchema});
const row=z.object({id:uuid,document_no:z.number().int().positive(),kind,total_minor:minor,currency:z.string().length(3),issued_at:z.string(),initial_document_id:uuid.nullable()});
type Quote=z.infer<typeof quoteSchema>;type Doc=z.infer<typeof docSchema>;type Row=z.infer<typeof row>;
const button="rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50";
function money(n:number,currency:string,ar:boolean){const f=new Intl.NumberFormat(ar?"ar":"en",{style:"currency",currency});return f.format(n/10**(f.resolvedOptions().maximumFractionDigits??2));}
function label(k:Quote["kind"],ar:boolean){return k==="initialDemand"?(ar?"مطالبة تشغيلية أصلية":"Initial operational demand"):k==="debitAdjustment"?(ar?"إشعار زيادة تشغيلي":"Operational debit adjustment"):(ar?"إشعار تخفيض تشغيلي":"Operational credit adjustment");}
function Snapshot({q,ar}:{q:Quote;ar:boolean}){return <div className="space-y-2 text-sm">
 <p className="font-semibold">{label(q.kind,ar)}</p><p>{q.propertyName} — {q.accountName}</p><p>{q.groupName}</p><p>{ar?"تاريخ الاستحقاق التشغيلي":"Operational due date"}: {q.dueDate}</p>
 {q.initialDocumentId&&<p className="break-all text-xs">{ar?"مرجع المطالبة الأصلية":"Original demand ID"}: {q.initialDocumentId}</p>}
 <div className="divide-y">{q.lines.map(l=><div key={l.postingId} className="py-2"><p className="break-all text-xs">{l.reservationId}</p><p>{money(l.amountMinor,q.currency,ar)}</p></div>)}</div>
 <p className="font-semibold">{ar?"قيمة المستند":"Document amount"}: {money(q.totalMinor,q.currency,ar)}</p>
 <p className="text-xs text-muted-foreground">{ar?"ليس فاتورة ضريبية أو إشعارًا دائنًا ضريبيًا، ولا ينشئ قيدًا ماليًا إضافيًا. القيمة ليست بالضرورة الرصيد المستحق بعد التحصيل.":"Not a tax invoice or tax credit note. No additional journal posting; document amount is not necessarily the outstanding balance."}</p>
 </div>;}
export function GroupDocumentsPanel({scope,token,ar,groupId}:{scope:Scope;token:string;ar:boolean;groupId:string}){
 const [items,setItems]=useState<Row[]|null>(null),[draft,setDraft]=useState<{quote:Quote;requestId:string}|null>(null),[doc,setDoc]=useState<Doc|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 async function call(body:object){const r=await fetch("/api/reservation/group-documents",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({...scope,groupId,...body}),cache:"no-store"});if(!r.ok)throw Error(r.status===403?"denied":"failed");return r.json() as Promise<unknown>;}
 async function run(fn:()=>Promise<void>){if(busy)return;setBusy(true);setMessage("");try{await fn();}catch(e){setMessage(e instanceof Error&&e.message==="denied"?(ar?"صلاحية المدير المالي مطلوبة.":"Finance permission required."):(ar?"تعذر تأكيد العملية. راجع اعتماد جهة الدفع والأجل والمطابقة، أو أعد نفس الطلب.":"Unable to confirm. Check payer approval, terms and reconciliation, or retry the same request."));}finally{setBusy(false);}}
 async function list(){setItems(z.object({items:z.array(row).max(100)}).parse(await call({action:"list"})).items);}
 async function read(id:string){const d=z.object({document:docSchema}).parse(await call({action:"read",documentId:id})).document;if(d.id!==id||d.snapshot.groupId!==groupId)throw Error("mismatch");setDoc(d);}
 async function prepare(){await run(async()=>{setDoc(null);const q=z.object({quote:quoteSchema.nullable()}).parse(await call({action:"quote"})).quote;if(!q){setMessage(ar?"لا توجد قيود جديدة تحتاج مستندًا.":"No new postings require a document.");return;}if(q.groupId!==groupId)throw Error("mismatch");setDraft({quote:q,requestId:crypto.randomUUID()});});}
 async function issue(){if(!draft)return;await run(async()=>{const r=z.object({documentId:uuid}).parse(await call({action:"issue",...draft}));setDraft(null);setMessage(ar?"تم إصدار المستند.":"Document issued.");try{await list();await read(r.documentId);}catch{setMessage(ar?"تم الإصدار؛ أعد تحميل السجل لعرضه.":"Issued; reload the register to view it.");}});}
 return <section className="space-y-3 rounded-lg border p-3"><h4 className="font-semibold">{ar?"المطالبات ومستندات تعديل القيمة":"Billing demands and adjustments"}</h4>
 <p className="text-xs text-muted-foreground">{ar?"مستندات تشغيلية للشركات ذات جهة دفع وأجل معتمدين.":"Operational documents for corporate groups with approved payer and terms."}</p>
 {message&&<p role="status" className="text-sm">{message}</p>}
 <button className={button} disabled={busy||!!draft} onClick={()=>void prepare()}>{ar?"مراجعة المستند التالي":"Review next document"}</button><button className={button} disabled={busy||!!draft} onClick={()=>void run(list)}>{ar?"عرض سجل المستندات":"Load document register"}</button>
 {draft&&<div className="space-y-2 rounded-md border p-3"><Snapshot q={draft.quote} ar={ar}/><p className="text-xs">{ar?"سيتم تثبيت المستند وربطه بمصادره.":"The issued snapshot and source links are fixed."}</p><button className={button} disabled={busy} onClick={()=>void issue()}>{ar?"تأكيد الإصدار":"Confirm issuance"}</button><button className={button} disabled={busy} onClick={()=>{setDraft(null);setItems(null);}}>{ar?"إغلاق ومراجعة السجل":"Close and check register"}</button></div>}
 {items?.length===0&&<p className="text-sm">{ar?"لا توجد مستندات.":"No documents."}</p>}
 {items?.map(r=><article key={r.id} className="space-y-1 border-t pt-2 text-sm"><p>#{r.document_no} · {label(r.kind,ar)} · {money(r.total_minor,r.currency,ar)}</p><button className={button} disabled={busy||!!draft} onClick={()=>void run(()=>read(r.id))}>{ar?"عرض النسخة المحفوظة":"View saved document"}</button></article>)}
 {doc&&<div className="rounded-md border p-3"><p className="font-semibold">#{doc.documentNo}</p><p className="text-xs">{new Date(doc.issuedAt).toLocaleString(ar?"ar":"en")}</p><Snapshot q={doc.snapshot} ar={ar}/></div>}
 </section>;
}
