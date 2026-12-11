import {useState} from "react";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {useWorkspace} from "@/providers/workspace-provider";
import {usePreferences} from "@/providers/preferences-provider";
import {useStaffWorkPreview} from "@/providers/staff-work-preview-provider";
import {useStayOperationsPreview} from "@/providers/stay-operations-preview-provider";
import {useGuestOperationsPreview} from "@/providers/guest-operations-preview-provider";
import {requestTransfer,reviewTransfer,type TransferRequest} from "@/services/transfer-request-preview";
export function TransferRequestPanel(){
 const {locale}=usePreferences(),ar=locale==="ar";
 const {propertyId,workspace,previewRole,canAccess}=useWorkspace();
 const {staff,activeEmployeeId,setActiveEmployeeId}=useStaffWorkPreview();
 const {reservations}=useStayOperationsPreview();
 const {transfers,setTransfers}=useGuestOperationsPreview();
 const active=staff.filter(s=>s.propertyId===propertyId&&s.employmentStatus==="active"&&s.accountStatus==="active");
 const allowed=canAccess("guestServices")&&["property","company"].includes(workspace)&&["propertyManager","companyOwner","headOfficeAdmin","frontDeskManager","guestRelations"].includes(previewRole);
 const [reservationId,setReservation]=useState(""),[direction,setDirection]=useState<TransferRequest["direction"]>("pickup"),[date,setDate]=useState(""),[time,setTime]=useState(""),[origin,setOrigin]=useState(""),[destination,setDestination]=useState(""),[passengers,setPassengers]=useState("1"),[luggage,setLuggage]=useState("0"),[travelRef,setTravelRef]=useState(""),[reason,setReason]=useState(""),[selected,setSelected]=useState(""),[notice,setNotice]=useState("");
 if(!allowed)return null;
 const ctx=()=>({propertyId,actor:activeEmployeeId,activeStaffIds:active.map(s=>s.employeeId),allowed,at:new Date().toISOString(),reservations});
 const save=(next:TransferRequest[]|null)=>{if(next){setTransfers(next);setReason("");}setNotice(next?(ar?"تم تسجيل الطلب محليًا":"Recorded locally"):(ar?"تحقق من البيانات والصلاحيات وعدم التكرار":"Check inputs, permissions and duplicate requests"));};
 const rows=transfers.filter(x=>x.propertyId===propertyId);
 const row=rows.find(x=>x.id===selected);
 const cls="h-10 w-full rounded-md border bg-background px-2 text-sm";
 return <section className="space-y-4" data-testid="transfer-request-preview"><h2 className="text-lg font-semibold">{ar?"طلبات النقل":"Transfer requests"}</h2><p className="text-sm text-muted-foreground">{ar?"معاينة محلية؛ المراجعة ليست تأكيدًا للنقل ولا تخصيصًا لسيارة أو سائق.":"Local preview; review is not transport confirmation or vehicle/driver assignment."}</p>
 <div className="panel grid gap-3 p-4 sm:grid-cols-2"><label>{ar?"الموظف":"Preview actor"}<select className={cls} value={activeEmployeeId} onChange={e=>setActiveEmployeeId(e.target.value)}><option value="">—</option>{active.map(s=><option key={s.employeeId} value={s.employeeId}>{s.name[locale]}</option>)}</select></label><label>{ar?"الحجز":"Reservation"}<select className={cls} value={reservationId} onChange={e=>setReservation(e.target.value)}><option value="">—</option>{reservations.filter(s=>["confirmed","checkedIn"].includes(s.status)).map(s=><option key={s.id} value={s.id}>{s.id} · {s.arrival} – {s.departure}</option>)}</select></label><label>{ar?"الاتجاه":"Direction"}<select className={cls} value={direction} onChange={e=>setDirection(e.target.value as TransferRequest["direction"])}><option value="pickup">{ar?"استقبال":"Pickup"}</option><option value="dropoff">{ar?"توصيل":"Drop-off"}</option></select></label>
 <label>{ar?"التاريخ":"Date"}<Input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label><label>{ar?"الوقت":"Time"}<Input type="time" value={time} onChange={e=>setTime(e.target.value)}/></label><label>{ar?"مكان الانطلاق":"Pickup location"}<Input type="text" value={origin} onChange={e=>setOrigin(e.target.value)}/></label><label>{ar?"الوجهة":"Drop-off location"}<Input type="text" value={destination} onChange={e=>setDestination(e.target.value)}/></label><label>{ar?"الركاب":"Passengers"}<Input type="number" value={passengers} onChange={e=>setPassengers(e.target.value)}/></label><label>{ar?"عدد الحقائب":"Luggage count"}<Input type="number" value={luggage} onChange={e=>setLuggage(e.target.value)}/></label><label>{ar?"مرجع الرحلة اختياري":"Optional travel reference"}<Input type="text" value={travelRef} onChange={e=>setTravelRef(e.target.value)}/></label>
 <Button onClick={()=>save(requestTransfer(transfers,ctx(),{id:crypto.randomUUID(),reservationId,direction,date,time,origin,destination,passengers:Number(passengers),luggage:Number(luggage),travelRef}))}>{ar?"تسجيل طلب نقل":"Record transfer request"}</Button></div>
 <div className="panel space-y-3 p-4"><label>{ar?"الطلب":"Request"}<select className={cls} value={selected} onChange={e=>{setSelected(e.target.value);setReason("");}}><option value="">—</option>{rows.map(x=><option key={x.id} value={x.id}>{x.reservationId} · {x.date} {x.time} · {x.status}</option>)}</select></label>{row&&<><p className="break-words">{row.origin} → {row.destination} · {row.passengers} · {row.status}</p><label>{ar?"السبب":"Review reason"}<Input value={reason} onChange={e=>setReason(e.target.value)}/></label><div className="flex flex-wrap gap-2"><Button disabled={row.status!=="requested"||row.events[0]?.actor===activeEmployeeId||!reason.trim()} onClick={()=>save(reviewTransfer(transfers,ctx(),row.id,"reviewed",reason))}>{ar?"مراجعة مستقلة":"Independent review"}</Button><Button variant="outline" disabled={row.status==="cancelled"||!reason.trim()} onClick={()=>save(reviewTransfer(transfers,ctx(),row.id,"cancelled",reason))}>{ar?"إلغاء الطلب":"Cancel request"}</Button></div>{row.events.map((e,i)=><p key={i} className="text-xs break-words">{e.action} · {e.actor} · {e.at} · {e.reason}</p>)}</>}</div>{notice&&<p role="status">{notice}</p>}</section>;
}
