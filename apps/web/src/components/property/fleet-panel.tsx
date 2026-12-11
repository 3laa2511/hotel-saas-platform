import {useState} from "react";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {useWorkspace} from "@/providers/workspace-provider";
import {usePreferences} from "@/providers/preferences-provider";
import {useStaffWorkPreview} from "@/providers/staff-work-preview-provider";
import {useGuestOperationsPreview} from "@/providers/guest-operations-preview-provider";
import {addVehicle,authorizeDriver,assignTrip,finishTrip,type FleetPreview} from "@/services/fleet-preview";
export function FleetPanel(){
 const {locale}=usePreferences(),ar=locale==="ar";
 const {propertyId,previewRole,workspace,canAccess}=useWorkspace();
 const {staff,activeEmployeeId,setActiveEmployeeId}=useStaffWorkPreview();
 const {fleet,setFleet,transfers}=useGuestOperationsPreview();
 const active=staff.filter(s=>s.propertyId===propertyId&&s.employmentStatus==="active"&&s.accountStatus==="active");
 const allowed=canAccess("guestServices")&&["property","company"].includes(workspace)&&["propertyManager","companyOwner","headOfficeAdmin"].includes(previewRole);
 const [label,setLabel]=useState(""),[capacity,setCapacity]=useState("4"),[vehicleId,setVehicle]=useState(""),[driverId,setDriver]=useState(""),[requestId,setRequest]=useState(""),[end,setEnd]=useState(""),[notice,setNotice]=useState("");
 if(!allowed)return null;
 const ctx=()=>({propertyId,actor:activeEmployeeId,allowed,activeStaffIds:active.map(s=>s.employeeId),at:new Date().toISOString()});
 const save=(f:FleetPreview|null)=>{if(f)setFleet(f);setNotice(f?(ar?"تم التسجيل محليًا":"Recorded locally"):(ar?"تعذر الإجراء: تحقق من السعة والتصريح والتعارض":"Rejected: check capacity, authorization and conflicts"));};
 const vehicles=fleet.vehicles.filter(v=>v.propertyId===propertyId),trips=fleet.trips.filter(t=>t.propertyId===propertyId);
 const cls="h-10 w-full rounded-md border bg-background px-2 text-sm";
 return <section className="space-y-4"><h2 className="text-lg font-semibold">{ar?"الأسطول والتخصيص":"Fleet & dispatch"}</h2><p className="text-sm text-muted-foreground">{ar?"معاينة محلية فقط؛ التصريح تجريبي وليس تحققًا من رخصة قيادة.":"Local preview only; authorization is simulated, not a driving licence verification."}</p>
 <div className="grid gap-3 rounded-lg border p-4 sm:grid-cols-2"><label>{ar?"الموظف المسؤول":"Preview actor"}<select className={cls} value={activeEmployeeId} onChange={e=>setActiveEmployeeId(e.target.value)}><option value="">—</option>{active.map(s=><option key={s.employeeId} value={s.employeeId}>{s.name[locale]}</option>)}</select></label><label>{ar?"معرف السيارة":"Vehicle label"}<Input value={label} onChange={e=>setLabel(e.target.value)}/></label><label>{ar?"السعة":"Passenger capacity"}<Input type="number" value={capacity} onChange={e=>setCapacity(e.target.value)}/></label><Button onClick={()=>save(addVehicle(fleet,ctx(),{id:crypto.randomUUID(),label,capacity:Number(capacity),available:true}))}>{ar?"إضافة سيارة":"Add vehicle"}</Button></div>
 <div className="grid gap-3 rounded-lg border p-4 sm:grid-cols-2"><label>{ar?"السيارة":"Vehicle"}<select className={cls} value={vehicleId} onChange={e=>setVehicle(e.target.value)}><option value="">—</option>{vehicles.map(v=><option key={v.id} value={v.id}>{v.label} · {v.capacity}</option>)}</select></label><label>{ar?"السائق":"Driver"}<select className={cls} value={driverId} onChange={e=>setDriver(e.target.value)}><option value="">—</option>{active.map(s=><option key={s.employeeId} value={s.employeeId}>{s.name[locale]}</option>)}</select></label><Button variant="outline" onClick={()=>save(authorizeDriver(fleet,ctx(),driverId,vehicleId))}>{ar?"تصريح تجريبي للسائق":"Authorize sample driver"}</Button><label>{ar?"طلب النقل المراجع":"Reviewed transfer request"}<select className={cls} value={requestId} onChange={e=>setRequest(e.target.value)}><option value="">—</option>{transfers.filter(t=>t.propertyId===propertyId&&t.status==="reviewed").map(t=><option key={t.id} value={t.id}>{t.reservationId} · {t.date} {t.time}</option>)}</select></label><label>{ar?"نهاية الرحلة شاملة وقت التجهيز":"End time including turnaround"}<Input type="time" value={end} onChange={e=>setEnd(e.target.value)}/></label><Button onClick={()=>save(assignTrip(fleet,ctx(),transfers,{id:crypto.randomUUID(),requestId,vehicleId,driverId,end}))}>{ar?"تخصيص رحلة":"Assign trip"}</Button></div>
 {trips.map(t=><div key={t.id} className="space-y-2 rounded-lg border p-3"><p className="break-words">{vehicles.find(v=>v.id===t.vehicleId)?.label} · {t.date} {t.start}–{t.end} · {t.status}</p><p className="text-xs">{t.driverId}</p>{t.status==="assigned"&&<div className="flex flex-wrap gap-2"><Button onClick={()=>save(finishTrip(fleet,ctx(),t.id,"completed"))}>{ar?"إتمام":"Complete"}</Button><Button variant="outline" onClick={()=>save(finishTrip(fleet,ctx(),t.id,"cancelled"))}>{ar?"إلغاء":"Cancel"}</Button></div>}</div>)}{notice&&<p role="status">{notice}</p>}</section>;
}
