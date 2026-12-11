import {useState} from "react";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {useWorkspace} from "@/providers/workspace-provider";
import {usePreferences} from "@/providers/preferences-provider";
import {useStaffWorkPreview} from "@/providers/staff-work-preview-provider";
import {useGuestOperationsPreview} from "@/providers/guest-operations-preview-provider";
import {useGovernancePreview} from "@/providers/governance-preview-provider";
import {useLocalFinanceLedger} from "@/providers/local-finance-ledger-provider";
import {formatMinorUnits} from "@/services/money";
import {eventFinancePrefix,eventFinanceEntries,financeReviewEvidence,eventFinanceReviewCurrent,recordEventFinanceReview} from "@/services/event-finance-preview";
import type {EventBooking} from "@/services/event-preview";
export function EventFinancePanel({booking}:{booking:EventBooking}){
 const {locale}=usePreferences(),ar=locale==="ar";
 const {propertyId,property,workspace,previewRole,canAccess}=useWorkspace();
 const {staff,activeEmployeeId}=useStaffWorkPreview();
 const {eventPreview,setEventPreview}=useGuestOperationsPreview();
 const {documents}=useGovernancePreview();
 const {entries}=useLocalFinanceLedger();
 const [reason,setReason]=useState(""),[notice,setNotice]=useState("");
 const allowed=canAccess("guestServices")&&canAccess("folios")&&["company","property"].includes(workspace)&&["propertyManager","companyOwner","headOfficeAdmin"].includes(previewRole)&&booking.propertyId===propertyId;
 if(!allowed)return null;
 const currency=property?.currency??"",q=booking.quotes?.at(-1),linked=eventFinanceEntries(booking,currency,entries),current=eventFinanceReviewCurrent(booking,currency,entries,documents);
 const submit=()=>{const next=recordEventFinanceReview(eventPreview,{propertyId,currency,actor:activeEmployeeId,allowed,activeStaffIds:staff.filter(s=>s.propertyId===propertyId&&s.employmentStatus==="active"&&s.accountStatus==="active").map(s=>s.employeeId),at:new Date().toISOString()},booking.id,entries,documents,reason);if(next){setEventPreview(next);setReason("");}setNotice(next?(ar?"تم تسجيل مراجعة الأدلة":"Evidence review recorded"):(ar?"تعذر التسجيل: راجع الأدلة واستقلالية المراجع":"Review rejected: check evidence and reviewer independence"));};
 return <section className="space-y-3 rounded-md border p-3" data-testid="event-finance-preview"><h3 className="font-medium">{ar?"مراجعة الأدلة المالية للفعالية":"Event financial evidence review"}</h3><p className="text-xs text-muted-foreground">{ar?"قراءة من دفتر القيود فقط. المراجعة ليست تسوية أو تحصيلًا أو إثباتًا للإيراد.":"Read-only ledger references. Review is not settlement, collection or revenue recognition."}</p><p>{ar?"آخر قيمة عرض":"Latest quoted subtotal"}: {q?formatMinorUnits(q.totalMinor,q.currency,locale):"—"}</p><p>{ar?"المحصل والمستحق والربحية":"Collected, outstanding and profitability"}: {ar?"غير متاحة — لا يوجد مصدر فواتير فعالية معتمد":"Unavailable — no approved event invoice source"}</p><p className="break-all text-xs">{ar?"بادئة مرجع القيد (أضف لاحقة فريدة)":"Journal reference prefix (append a unique suffix)"}: {eventFinancePrefix(booking.id)}</p>{linked.map(e=><article key={e.id} className="rounded border p-2 text-sm break-words">{e.id} · {e.status} · {e.entryDate}<p className="text-xs">{e.description} · {e.sourceReference}</p></article>)}<p>{current?(ar?"الأدلة المراجعة مطابقة للسجل":"Reviewed evidence matches register"):(ar?"المراجعة معلقة أو تحتاج تحديثًا":"Evidence review pending or stale")}</p>{!current&&financeReviewEvidence(booking,currency,entries,documents)&&<><label>{ar?"سبب المراجعة":"Finance evidence review reason"}<Input value={reason} onChange={e=>setReason(e.target.value)}/></label><Button disabled={!reason.trim()} onClick={submit}>{ar?"تسجيل مراجعة الأدلة":"Record evidence review"}</Button></>}{(booking.financeReviews??[]).map((review,i)=><p key={i} className="text-xs break-words">{review.at} · {review.actor} · {review.reason}</p>)}{notice&&<p role="status">{notice}</p>}</section>;
}
