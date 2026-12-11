import {useState} from "react";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {useWorkspace} from "@/providers/workspace-provider";
import {usePreferences} from "@/providers/preferences-provider";
import {useStayOperationsPreview} from "@/providers/stay-operations-preview-provider";
import {useGuestOperationsPreview} from "@/providers/guest-operations-preview-provider";
import {getSampleGuestStayContext} from "@/services/guest-services";
import {requestGuestTransfer,guestTransferSummary,type TransferRequest} from "@/services/transfer-request-preview";
export function GuestTransferPanel({verified}:{verified:boolean}){
 const {locale}=usePreferences(),ar=locale==="ar";
 const {propertyId,workspace,canAccess}=useWorkspace();
 const {reservations}=useStayOperationsPreview();
 const {transfers,setTransfers}=useGuestOperationsPreview();
 const sample=getSampleGuestStayContext(propertyId);
 const reservationId=sample?.reservationRef??"";
 const [direction,setDirection]=useState<TransferRequest["direction"]>("pickup"),[date,setDate]=useState(""),[time,setTime]=useState(""),[origin,setOrigin]=useState(""),[destination,setDestination]=useState(""),[passengers,setPassengers]=useState("1"),[luggage,setLuggage]=useState("0"),[notice,setNotice]=useState("");
 const context={propertyId,reservationId,verified,at:new Date().toISOString(),reservations};
 const stay=reservations.find(r=>r.id===reservationId&&["confirmed","checkedIn"].includes(r.status));
 if(workspace!=="guest"||!canAccess("guestServices")||!verified||!sample)return null;
 const rows=guestTransferSummary(transfers,context);
 const submit=()=>{const next=requestGuestTransfer(transfers,context,{id:crypto.randomUUID(),direction,date,time,origin,destination,passengers:Number(passengers),luggage:Number(luggage),travelRef:""});if(next){setTransfers(next);setNotice(ar?"تم تسجيل الطلب التجريبي":"Preview request recorded");}else setNotice(ar?"تحقق من الحجز والبيانات وعدم التكرار":"Check the stay, inputs and duplicate requests");};
 const status={requested:ar?"بانتظار المراجعة":"Awaiting review",reviewed:ar?"تمت المراجعة — ليس تأكيدًا للنقل":"Reviewed — not a confirmed ride",cancelled:ar?"ملغي":"Cancelled"};
 return <section className="space-y-3 rounded-lg border p-4" data-testid="guest-transfer-preview"><h2 className="font-semibold">{ar?"طلبات النقل الخاصة بحجزك":"Your transfer requests"}</h2><p className="text-sm text-muted-foreground">{ar?"معاينة فقط؛ لا يوجد حجز نقل حقيقي أو رسوم تلقائية.":"Preview only; no actual transport booking or automatic charge."}</p>{stay?<div className="grid gap-3 sm:grid-cols-2"><label>{ar?"نوع النقل":"Transfer direction"}<select className="h-10 w-full rounded-md border bg-background px-2" aria-label={ar?"نوع النقل":"Transfer direction"} value={direction} onChange={e=>setDirection(e.target.value as TransferRequest["direction"])}><option value="pickup">{ar?"استقبال":"Pickup"}</option><option value="dropoff">{ar?"توصيل":"Drop-off"}</option></select></label><label>{ar?"تاريخ النقل":"Transfer date"}<Input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label><label>{ar?"وقت النقل":"Transfer time"}<Input type="time" value={time} onChange={e=>setTime(e.target.value)}/></label><label>{ar?"مكان الانطلاق":"Pickup location"}<Input value={origin} onChange={e=>setOrigin(e.target.value)}/></label><label>{ar?"الوجهة":"Destination"}<Input value={destination} onChange={e=>setDestination(e.target.value)}/></label><label>{ar?"عدد الركاب":"Passengers"}<Input type="number" min={1} max={stay.guestCount} value={passengers} onChange={e=>setPassengers(e.target.value)}/></label><label>{ar?"الحقائب":"Luggage"}<Input type="number" min={0} value={luggage} onChange={e=>setLuggage(e.target.value)}/></label><Button onClick={submit}>{ar?"إرسال طلب نقل تجريبي":"Submit preview transfer request"}</Button></div>:<p>{ar?"لا يوجد حجز تجريبي مؤهل لطلب جديد":"No eligible sample stay for a new request"}</p>}{rows.map(row=><article key={row.id} className="rounded-md border p-3 text-sm break-words"><p>{row.date} {row.time} · {row.origin} → {row.destination}</p><p>{status[row.status]}</p></article>)}{notice&&<p role="status">{notice}</p>}</section>;
}
