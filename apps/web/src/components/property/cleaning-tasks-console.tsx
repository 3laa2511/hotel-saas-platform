import {useState,type FormEvent} from "react";
import {z} from "zod";
type Scope={companyId:string;propertyId:string};
const uuid=z.string().uuid(),version=z.number().int().nonnegative().safe();
const task=z.object({id:uuid,room_id:uuid,room_code:z.string(),status:z.enum(["queued","assigned","inProgress","inspection","completed"]),assignee_id:uuid.nullable(),version,readiness_version:version,readiness_state:z.enum(["unknown","dirty","cleaned","ready"]),updated_at:z.string(),assigned_to_me:z.boolean(),priority:z.number().int()});
const candidate=z.object({room_id:uuid,room_code:z.string(),readiness_state:z.enum(["unknown","dirty"])});
const schema=z.object({items:z.array(task).max(200),workers:z.array(uuid).max(200),candidates:z.array(candidate).max(200),canAssign:z.boolean(),taskCount:version});
type List=z.infer<typeof schema>;type Task=z.infer<typeof task>;
type Draft={roomCode:string;endpoint:"task"|"readiness";body:Record<string,string|number|null>};
const button="rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50";
const field="rounded-md border bg-background p-2 text-sm";
export function CleaningTasksConsole({scope,token,ar}:{scope:Scope;token:string;ar:boolean}){
 const [data,setData]=useState<List|null>(null),[draft,setDraft]=useState<Draft|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 const labels={queued:ar?"بانتظار التوزيع":"Queued",assigned:ar?"تم الإسناد":"Assigned",inProgress:ar?"قيد التنظيف":"In progress",inspection:ar?"بانتظار الفحص":"Inspection",completed:ar?"مكتملة":"Completed"};
 async function call(endpoint:"task"|"readiness",body:object){const r=await fetch(endpoint==="task"?"/api/reservation/cleaning-tasks":"/api/reservation/housekeeping",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({...scope,...body}),cache:"no-store"});if(!r.ok)throw Error(r.status===403?"denied":"failed");return r.json() as Promise<unknown>;}
 async function run(fn:()=>Promise<void>){if(busy)return;setBusy(true);setMessage("");try{await fn();}catch(e){setMessage(e instanceof Error&&e.message==="denied"?(ar?"الصلاحية غير متاحة.":"Permission required."):(ar?"تعذر تأكيد العملية؛ راجع المهمة أو أعد نفس الطلب.":"Outcome unconfirmed; review the task or retry the same request."));}finally{setBusy(false);}}
 async function load(){setData(schema.parse(await call("task",{action:"list"})));}
 function prepare(e:FormEvent<HTMLFormElement>,roomId:string,roomCode:string,v:number,action:"assign"|"start"|"cleaned"|"ready"|"dirty",taskId:string|null){
  e.preventDefault();if(busy||draft)return;const form=new FormData(e.currentTarget),reason=String(form.get("reason")??"").trim();if(!reason||reason.length>500)return;
  const base={roomId,requestId:crypto.randomUUID(),expectedVersion:v,reason};
  if(action==="assign"){const worker=uuid.safeParse(form.get("worker"));if(!worker.success||!data?.workers.includes(worker.data))return;setDraft({roomCode,endpoint:"task",body:{...base,action,expectedTaskId:taskId,workerId:worker.data}});}
  else if(action==="start")setDraft({roomCode,endpoint:"task",body:{...base,action,expectedTaskId:taskId}});
  else setDraft({roomCode,endpoint:"readiness",body:{...base,action:"record",target:action}});
 }
 async function confirm(){if(!draft)return;await run(async()=>{const raw=await call(draft.endpoint,draft.body);if(draft.endpoint==="task")z.object({taskId:uuid}).parse(raw);else z.object({eventId:uuid}).parse(raw);setDraft(null);setMessage(ar?"تم تسجيل حركة المهمة.":"Task action recorded.");try{await load();}catch{setData(null);setMessage(ar?"تم التسجيل؛ أعد تحميل القائمة.":"Recorded; reload the list.");}});}
 function assignForm(roomId:string,roomCode:string,v:number,taskId:string|null){return <form className="grid gap-2" onSubmit={e=>prepare(e,roomId,roomCode,v,"assign",taskId)}><label className="grid gap-1">{ar?"الموظف المؤهل (المعرف)":"Eligible employee (ID)"}<select name="worker" required defaultValue="" className={field} disabled={busy||!!draft}><option value="" disabled>{ar?"اختر الموظف":"Select employee"}</option>{data?.workers.map(id=><option key={id} value={id}>{id}</option>)}</select></label><label className="grid gap-1">{ar?"سبب الإسناد":"Assignment reason"}<input name="reason" required maxLength={500} className={field} disabled={busy||!!draft}/></label><button className={button} type="submit" disabled={busy||!!draft||!data?.workers.length}>{ar?"مراجعة الإسناد":"Review assignment"}</button></form>;}
 function actionForm(t:Task,action:"start"|"cleaned"|"ready"|"dirty",text:string){return <form className="grid gap-2" onSubmit={e=>prepare(e,t.room_id,t.room_code,action==="start"?t.version:t.readiness_version,action,t.id)}><label className="grid gap-1">{ar?"السبب أو ملاحظات التنفيذ":"Reason or work notes"}<input name="reason" required maxLength={500} className={field} disabled={busy||!!draft}/></label><button className={button} type="submit" disabled={busy||!!draft}>{text}</button></form>;}
 return <section className="space-y-3 rounded-xl border bg-card p-4"><h3 className="font-semibold">{ar?"مهام تنظيف الغرف":"Room cleaning tasks"}</h3><p className="text-xs text-muted-foreground">{ar?"يُسند المشرف المهمة لموظف مؤهل، ثم يبدأ الموظف وينهي التنظيف قبل الفحص. لا تتضمن القائمة بيانات النزلاء.":"Supervisor assigns an eligible employee, who starts and completes cleaning before inspection. No guest data is included."}</p>
 {message&&<p role="status" className="text-sm">{message}</p>}<button className={button} disabled={busy||!!draft} onClick={()=>void run(load)}>{ar?"تحميل مهام التنظيف":"Load cleaning tasks"}</button>
 {data&&<><p className="text-sm">{ar?"المهام المعروضة":"Tasks shown"}: {data.items.length}/{data.taskCount}</p>
 {data.items.map(t=><article key={t.id} className="space-y-2 rounded-md border p-3 text-sm"><p className="font-medium">{ar?"غرفة":"Room"} {t.room_code} · {labels[t.status]}</p>{t.assignee_id&&<p className="break-all">{t.assigned_to_me?(ar?"مسندة إليّ":"Assigned to me"):t.assignee_id}</p>}
 {data.canAssign&&["queued","assigned","inProgress"].includes(t.status)&&assignForm(t.room_id,t.room_code,t.version,t.id)}
 {t.assigned_to_me&&t.status==="assigned"&&actionForm(t,"start",ar?"بدء التنظيف":"Start cleaning")}
 {t.assigned_to_me&&t.status==="inProgress"&&actionForm(t,"cleaned",ar?"تسجيل انتهاء التنظيف":"Record cleaning complete")}
 {data.canAssign&&t.status==="inspection"&&<>{actionForm(t,"ready",ar?"اعتماد الفحص":"Approve inspection")}{actionForm(t,"dirty",ar?"إعادة التنظيف":"Request rework")}</>}
 </article>)}
 {data.canAssign&&data.candidates.length>0&&<><h4 className="font-medium text-sm">{ar?"غرف غير مسندة تحتاج تجهيزًا":"Unassigned rooms requiring preparation"}</h4>{data.candidates.map(r=><article key={r.room_id} className="space-y-2 rounded-md border p-3 text-sm"><p>{ar?"غرفة":"Room"} {r.room_code}</p>{assignForm(r.room_id,r.room_code,0,null)}</article>)}</>}
 </>}
 {draft&&<div className="space-y-2 rounded-md border p-3 text-sm"><p className="font-medium">{ar?"تأكيد حركة الغرفة":"Confirm room action"} {draft.roomCode}</p><p>{draft.body['reason']}</p><button className={button} disabled={busy} onClick={()=>void confirm()}>{ar?"تأكيد":"Confirm"}</button><button className={button} disabled={busy} onClick={()=>{setDraft(null);setData(null);}}>{ar?"إغلاق ومراجعة القائمة":"Close and review"}</button></div>}
 </section>;
}
