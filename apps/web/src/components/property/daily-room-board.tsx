import {useState,type FormEvent} from "react";
import {z} from "zod";
type Scope={companyId:string;propertyId:string};
const uuid=z.string().uuid(),count=z.number().int().nonnegative().safe();
const cursor=z.object({code:z.string(),id:uuid});
const states=z.enum(["blocked","urgentReview","allocated","occupied","notReady","readyVacant","unallocated"]);
const row=z.object({room_id:uuid,room_code:z.string(),room_type:z.string(),inventory_status:z.enum(["active","outOfService","outOfOrder"]),type_active:z.boolean(),readiness:z.enum(["unknown","dirty","cleaned","ready"]),occupant_id:uuid.nullable(),occupant_departure:z.string().nullable(),booked_allocation_id:uuid.nullable(),booked_reservation_id:uuid.nullable(),booking_status:z.enum(["hold","confirmed","cancelled","expired"]).nullable(),expired_hold:z.boolean(),urgent_maintenance:z.boolean(),scheduled_arrivals:count,scheduled_departures:count,state:states,departure_review:z.boolean()});
const schema=z.object({businessDate:z.string(),date:z.string(),totals:z.object({rooms:count,blocked:count,urgentReview:count,allocated:count,occupied:count,notReady:count,readyVacant:count,unallocated:count,actualOccupied:count,departureReview:count,scheduledArrivals:count,scheduledDepartures:count}),items:z.array(row).max(100),nextCursor:cursor.nullable()});
type Board=z.infer<typeof schema>;type Cursor=z.infer<typeof cursor>;
const button="rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50";
function addDays(date:string,n:number){const d=new Date(date+"T00:00:00Z");d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
export function DailyRoomBoard({scope,token,ar}:{scope:Scope;token:string;ar:boolean}){
 const [board,setBoard]=useState<Board|null>(null),[date,setDate]=useState(""),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[history,setHistory]=useState<(Cursor|null)[]>([null]);
 const [filter,setFilter]=useState<"all"|z.infer<typeof states>>("all");
 const labels={blocked:ar?"موقوفة":"Blocked",urgentReview:ar?"عطل عاجل":"Urgent review",allocated:ar?"ليلة مخصصة":"Night allocated",occupied:ar?"مشغولة دون ليلة مخصصة":"Occupied without allocation",notReady:ar?"غير جاهزة":"Not ready",readyVacant:ar?"جاهزة وغير مخصصة":"Ready and unallocated",unallocated:ar?"غير مخصصة":"Unallocated"};
 const readiness={unknown:ar?"غير مفحوصة":"Unverified",dirty:ar?"تحتاج تنظيف":"Dirty",cleaned:ar?"تنتظر الفحص":"Awaiting inspection",ready:ar?"جاهزة":"Ready"};
 async function load(day:string|null,position:Cursor|null,nextHistory:(Cursor|null)[]){
  if(busy)return;setBusy(true);setMessage("");
  try{const r=await fetch("/api/reservation/daily-room-board",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({...scope,date:day,cursor:position}),cache:"no-store"});if(!r.ok)throw Error(r.status===403?"denied":"failed");const b=schema.parse(await r.json());if(b.date!==(day??b.businessDate))throw Error("mismatch");setBoard(b);setDate(b.date);setHistory(nextHistory);}
  catch(e){setBoard(null);setHistory([null]);setMessage(e instanceof Error&&e.message==="denied"?(ar?"صلاحية الاستقبال مطلوبة.":"Front-office permission required."):(ar?"تعذر تحميل اللوحة. أعد تحميل تاريخ الفندق.":"Unable to load the board. Reload the hotel business date."));}finally{setBusy(false);}
 }
 function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();if(date)void load(date,null,[null]);}
 return <section className="space-y-4 rounded-xl border bg-card p-4">
 <h3 className="font-semibold">{ar?"لوحة التشغيل اليومية للغرف":"Daily room operations board"}</h3>
 <p className="text-xs text-muted-foreground">{ar?"تخصيص الليالي حسب التاريخ المختار؛ الإشغال والنظافة والأعطال حالات حالية وليست توقعات مستقبلية. اللوحة للعرض ولا تنشئ أو تعدل حجزًا.":"Night allocations follow the selected date; occupancy, readiness and maintenance are current conditions, not future predictions. Read-only planning view."}</p>
 {message&&<p role="status" className="text-sm">{message}</p>}
 <button className={button} disabled={busy} onClick={()=>void load(null,null,[null])}>{ar?"تحميل تاريخ الفندق الحالي":"Load hotel business date"}</button>
 {board&&<><form className="flex flex-wrap items-end gap-2" onSubmit={submit}><label className="grid gap-1 text-sm">{ar?"تاريخ التخطيط":"Planning date"}<input type="date" value={date} min={board.businessDate} max={addDays(board.businessDate,14)} onChange={e=>setDate(e.target.value)} required disabled={busy} className="rounded-md border bg-background p-2"/></label><button type="submit" className={button} disabled={busy}>{ar?"عرض التاريخ":"View date"}</button></form>
 <p className="text-sm">{ar?"تاريخ اللوحة":"Board date"}: {board.date} · {ar?"تاريخ الفندق":"Hotel date"}: {board.businessDate}</p>
 <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
 {([{label:ar?"الغرف":"Rooms",value:board.totals.rooms},{label:ar?"الإشغال الفعلي الآن":"Occupied now",value:board.totals.actualOccupied},{label:ar?"مغادرة للمراجعة الآن":"Departure review now",value:board.totals.departureReview},{label:ar?"وصول مجدول لم يتم":"Pending scheduled arrivals",value:board.totals.scheduledArrivals},{label:ar?"مغادرة مجدولة لم تتم":"Pending scheduled departures",value:board.totals.scheduledDepartures},...Object.entries(labels).map(([key,label])=>({label,value:board.totals[key as keyof typeof labels]}))]).map(x=><div key={x.label} className="rounded-md border p-2"><p className="text-xs text-muted-foreground">{x.label}</p><p className="text-lg font-semibold tabular-nums">{x.value}</p></div>)}
 </div>
 <label className="grid gap-1 text-sm">{ar?"تصفية الصفحة الحالية":"Filter current page"}<select value={filter} onChange={e=>{const f=z.enum(["all","blocked","urgentReview","allocated","occupied","notReady","readyVacant","unallocated"]).safeParse(e.target.value);if(f.success)setFilter(f.data);}} className="rounded-md border bg-background p-2"><option value="all">{ar?"الكل":"All"}</option>{Object.entries(labels).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
 <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{board.items.filter(r=>filter==="all"||r.state===filter).map(r=><article key={r.room_id} className="space-y-1 rounded-lg border p-3 text-sm"><p className="font-semibold">{ar?"غرفة":"Room"} {r.room_code} · {r.room_type}</p><p>{labels[r.state]}</p><p>{ar?"النظافة الآن":"Readiness now"}: {readiness[r.readiness]}</p><p>{r.occupant_id?(ar?"مشغولة الآن":"Occupied now"):(ar?"غير مشغولة الآن":"Vacant now")}</p>
 {r.booked_allocation_id&&<p>{ar?"ليلة مخصصة":"Allocated night"} · {r.booking_status??(ar?"تخصيص يحتاج مراجعة":"Allocation requires review")}{r.expired_hold?" · "+(ar?"حجز مؤقت منتهي يحتاج تحريرًا":"Expired hold awaiting release"):""}</p>}
 {r.departure_review&&<p className="font-medium">{ar?"مغادرة مستحقة الآن":"Departure due now"}</p>}
 {r.urgent_maintenance&&<p className="font-medium">{ar?"بلاغ عاجل مفتوح":"Open urgent incident"}</p>}
 <p className="text-xs">{ar?"وصول / مغادرة مجدولة لم تتم":"Pending scheduled arrivals / departures"}: {r.scheduled_arrivals} / {r.scheduled_departures}</p></article>)}</div>
 <div className="flex flex-wrap items-center gap-2"><button className={button} disabled={busy||history.length<=1} onClick={()=>{const prev=history.slice(0,-1);void load(board.date,prev.at(-1)??null,prev);}}>{ar?"السابقة":"Previous"}</button><span className="text-sm">{ar?"صفحة":"Page"} {history.length}</span><button className={button} disabled={busy||!board.nextCursor} onClick={()=>{if(board.nextCursor)void load(board.date,board.nextCursor,[...history,board.nextCursor]);}}>{ar?"التالية":"Next"}</button><button className={button} disabled={busy} onClick={()=>void load(board.date,null,[null])}>{ar?"تحديث من البداية":"Refresh from first page"}</button></div>
 <p className="text-xs text-muted-foreground">{ar?"الإجماليات تشمل الفندق بالكامل، والتصفية تخص الصفحة المعروضة. لا تعتبر الغرف غير المخصصة مستقبلًا جاهزة للتسكين قبل التحقق الفعلي.":"Totals cover the property; filters apply to the displayed page. Future unallocated rooms are not certified ready for admission."}</p></>}
 </section>;
}
