import {useState} from "react";
import {Input} from "@/components/ui/input";
import {usePreferences} from "@/providers/preferences-provider";
import {useWorkspace} from "@/providers/workspace-provider";
import {useStayOperationsPreview} from "@/providers/stay-operations-preview-provider";
import {useRoomOperationsPreview} from "@/providers/room-operations-preview-provider";
import {useGuestOperationsPreview} from "@/providers/guest-operations-preview-provider";
import {SAMPLE_TODAY} from "@/fixtures/stay-operations";
import {getRoomHousekeepingStateFromTasks,isHousekeepingDefectResolved} from "@/fixtures/housekeeping-operations";
export function ArrivalDeparturePanel(){
 const {locale}=usePreferences(),ar=locale==="ar";
 const {propertyId,workspace,previewRole,canAccess}=useWorkspace();
 const {reservations}=useStayOperationsPreview();
 const {housekeepingTasks,housekeepingDefects,maintenanceOrders}=useRoomOperationsPreview();
 const {transfers,fleet}=useGuestOperationsPreview();
 const [date,setDate]=useState(SAMPLE_TODAY);
 if(!canAccess("guestServices")||!["property","company"].includes(workspace)||!["propertyManager","companyOwner","headOfficeAdmin","frontDeskManager","guestRelations"].includes(previewRole))return null;
 const arrivals=reservations.filter(s=>s.arrival===date&&s.status==="confirmed");
 const departures=reservations.filter(s=>s.departure===date&&s.status==="checkedIn");
 return <section className="space-y-4" data-testid="arrival-departure-preview"><h2 className="text-lg font-semibold">{ar?"تجهيز الوصول والمغادرة":"Arrival & departure preparation"}</h2><p className="text-sm text-muted-foreground">{ar?"عرض تنسيقي محلي؛ لا يمثل تصريحًا بإتاحة الغرفة أو تسجيل الدخول والخروج.":"Local coordination view; not a room release or check-in/out authorization."}</p><label>{ar?"تاريخ التشغيل التجريبي":"Preview business date"}<Input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label>
 <div className="grid gap-3 sm:grid-cols-2">{[{title:ar?"الوصول":"Arrivals",rows:arrivals,direction:"pickup"},{title:ar?"المغادرة":"Departures",rows:departures,direction:"dropoff"}].map(group=><section key={group.direction} className="space-y-3 rounded-lg border p-3"><h3 className="font-semibold">{group.title} · {group.rows.length}</h3>{group.rows.length===0&&<p className="text-sm text-muted-foreground">{ar?"لا توجد حجوزات مطابقة":"No matching reservations"}</p>}{group.rows.map(s=><article key={s.id} className="space-y-2 rounded-md border p-3 text-sm"><p className="font-medium break-words">{s.id} · {s.guestName}</p><p>{ar?"عدد النزلاء":"Guests"}: {s.guestCount}</p><p>{ar?"مراجعة الهوية":"Identity review"}: {s.identityReviewed?(ar?"تمت":"Reviewed"):(ar?"معلقة":"Pending")}</p>{s.roomIds.length===0&&<p>{ar?"لم تخصص غرفة":"No assigned room"}</p>}{s.roomIds.map(id=>{const hk=getRoomHousekeepingStateFromTasks(housekeepingTasks,id);const defects=housekeepingDefects.filter(d=>d.roomId===id&&!isHousekeepingDefectResolved(d,maintenanceOrders));const orders=maintenanceOrders.filter(o=>o.unitId===id&&o.status!=="closed"&&o.status!=="cancelled");return <div key={id} className="rounded-md bg-muted/40 p-2"><p>{ar?"الغرفة":"Room"}: {id}</p><p>{ar?"حالة مهام النظافة":"Housekeeping task state"}: {hk??(ar?"غير متوفرة":"Unknown")}</p><p>{ar?"أوامر الصيانة المفتوحة":"Open maintenance orders"}: {orders.length}</p><p>{ar?"العيوب غير المغلقة":"Unresolved defects"}: {defects.length}</p></div>})}<p className="font-medium">{ar?"النقل":"Transport"}</p>{transfers.filter(t=>t.propertyId===propertyId&&t.reservationId===s.id&&t.direction===group.direction&&t.status!=="cancelled").map(t=><p key={t.id} className="break-words">{t.date} {t.time} · {t.status} · {fleet.trips.filter(x=>x.propertyId===propertyId&&x.requestId===t.id&&x.status!=="cancelled").map(x=>x.status).join(", ")||(ar?"غير مخصص":"Unassigned")}</p>)}<p className="text-xs text-muted-foreground">{ar?"راجع شاشة الاستقبال للتأكد من شروط الإتاحة والتسوية.":"Confirm release and settlement gates in Front Desk."}</p></article>)}</section>)}</div></section>;
}
