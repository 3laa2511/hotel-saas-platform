import { useState } from "react";
import {useGuestRelationshipPreview} from "@/providers/guest-relationship-preview-provider";
import {useWorkspace} from "@/providers/workspace-provider";
import {useStaffWorkPreview} from "@/providers/staff-work-preview-provider";
import {requestLoyaltyAdjustment,reviewLoyaltyAdjustment,type LoyaltyAdjustmentRequest} from "@/services/loyalty-review-preview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { buildGuestMarketingCampaignPreview, recordGuestMarketingConsent } from "@/services/guest-relationship";
import type { GuestProfilePreview } from "@/services/guest-profiles";

export function GuestRelationshipPreview(props: {
  locale: "ar" | "en"; propertyId: string; actorId: string; enabled: boolean;
  profiles: GuestProfilePreview[]; setProfiles: (updater: (items: GuestProfilePreview[]) => GuestProfilePreview[]) => void;
}) {
  const ar = props.locale === "ar";
  const [guestId, setGuestId] = useState("");
  const [consentGranted, setConsentGranted] = useState(false);
  const [consentSource, setConsentSource] = useState("");
  const [campaignName, setCampaignName] = useState("");
  const [campaignChannel, setCampaignChannel] = useState<"email" | "sms">("email");
  const [campaignMessage, setCampaignMessage] = useState("");
  const {campaigns,setCampaigns,adjustments,setAdjustments}=useGuestRelationshipPreview();
  const {staff}=useStaffWorkPreview();
  const {previewRole,workspace,canAccess}=useWorkspace();
  const actor=staff.some(row=>row.employeeId===props.actorId&&row.propertyId===props.propertyId&&row.employmentStatus==="active"&&row.accountStatus==="active")?props.actorId:"";
  const canReview=["propertyManager","companyOwner","headOfficeAdmin","guestRelations"].includes(previewRole)&&(canAccess("loyalty")||canAccess("guestDirectory"));
  const canEdit=["propertyManager","companyOwner","headOfficeAdmin","guestRelations","frontDeskManager","frontDesk"].includes(previewRole)&&["company","property"].includes(workspace);
  const [pointsDelta, setPointsDelta] = useState("");
  const [pointsReason, setPointsReason] = useState("");
  const [reviewReason,setReviewReason]=useState("");
  const [notice, setNotice] = useState("");
  if (!props.enabled || !["property","company"].includes(workspace)) return null;
  const selected = props.profiles.find((profile) => profile.id === guestId && profile.propertyId === props.propertyId);
  const updateConsent = () => {
    if(!canEdit||!actor)return;
    if (!selected) { setNotice(ar ? "اختر ملف نزيل." : "Select a guest profile."); return; }
    const result = recordGuestMarketingConsent({ profile: selected, granted: consentGranted, source: consentSource, actorId: actor, occurredAt: new Date().toISOString() });
    if (typeof result === "string") {
      const messages: Record<string, string> = {
        actor_required: ar ? "حساب الموظف النشط مطلوب." : "An active employee account is required.",
        consent_source_required: ar ? "مصدر موافقة النزيل مطلوب." : "Consent source is required.",
        invalid_timestamp: ar ? "توقيت الموافقة غير صالح." : "Consent timestamp is invalid.",
      };
      setNotice(messages[result] ?? result); return;
    }
    props.setProfiles((items) => items.map((profile) => profile.id === selected.id && profile.propertyId===props.propertyId ? result : profile));
    setNotice(ar ? "تم تسجيل حالة الموافقة ومصدرها وتوقيتها في المعاينة." : "Consent status, source and timestamp recorded in preview.");
  };
  const previewCampaign = () => {
    if(!canEdit||!actor)return;
    const result = buildGuestMarketingCampaignPreview({
      id: "CMP-PREVIEW-" + (campaigns.length + 1), propertyId: props.propertyId,
      name: campaignName, channel: campaignChannel, message: campaignMessage,
      profiles: props.profiles, actorId: actor, createdAt: new Date().toISOString(),
    });
    if (typeof result === "string") {
      const messages: Record<string, string> = {
        actor_required: ar ? "حساب موظف نشط مطلوب." : "An active employee account is required.",
        campaign_fields_required: ar ? "اسم الحملة ونصها مطلوبان." : "Campaign name and message are required.",
        invalid_timestamp: ar ? "توقيت الحملة غير صالح." : "Campaign timestamp is invalid.",
        no_eligible_recipients: ar ? "لا يوجد مستلمون لديهم موافقة صريحة ووسيلة تواصل مناسبة." : "No recipients have explicit consent and a matching contact method.",
      };
      setNotice(messages[result] ?? result); return;
    }
    setCampaigns((items) => [result, ...items]);
    setNotice(ar ? "تم إعداد معاينة الجمهور فقط؛ لم يتم إرسال أي رسالة." : "Audience preview created only; no message was sent.");
  };
  const adjustPoints=()=>{
    if(!canEdit||!actor||!selected)return;
    const request=requestLoyaltyAdjustment({id:"LOY-"+crypto.randomUUID(),propertyId:props.propertyId,guestId:selected.id,deltaPoints:Number(pointsDelta),reason:pointsReason,requestedBy:actor,requestedAt:new Date().toISOString()},selected);
    if(!request){setNotice(ar?"راجع البيانات والنقاط والسبب.":"Check the points and reason.");return;}
    setAdjustments(rows=>[request,...rows]);setPointsDelta("");setPointsReason("");setNotice(ar?"تم تسجيل الطلب للمراجعة دون تعديل الرصيد.":"Adjustment queued for review; balance unchanged.");
  };
  const review=(request:LoyaltyAdjustmentRequest,decision:"approved"|"rejected")=>{
    if(!canReview||!actor)return;
    const profile=props.profiles.find(row=>row.id===request.guestId&&row.propertyId===props.propertyId);
    const result=reviewLoyaltyAdjustment({request,propertyId:props.propertyId,profile,reviewer:actor,decision,at:new Date().toISOString(),reason:reviewReason});
    if(!result){setNotice(ar?"المراجعة غير صالحة أو الرصيد غير كافٍ.":"Review invalid or insufficient balance.");return;}
    if(decision==="approved")props.setProfiles(rows=>rows.map(row=>row.id===request.guestId&&row.propertyId===props.propertyId?result.profile:row));
    setAdjustments(rows=>rows.map(row=>row.id===request.id?result.request:row));setReviewReason("");setNotice(ar?"تم تسجيل قرار المراجعة.":"Review decision recorded.");
  };
  return <section data-testid="guest-relationship-workspace" className="space-y-4 rounded-xl border bg-card p-4">
    <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-sm font-semibold">{ar ? "التسويق وموافقة التواصل والولاء" : "Marketing consent & loyalty"}</h2><p className="mt-1 text-xs text-muted-foreground">{ar ? "إدارة موافقات التواصل ومعاينة الجمهور وتعديلات النقاط اليدوية." : "Manage communication consent, preview campaign audiences and manually adjust loyalty points."}</p></div><Badge variant="outline">{ar ? "معاينة محلية" : "Local preview"}</Badge></div>
    <p className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-muted-foreground">{ar ? "لا يوجد إرسال بريد أو SMS. لا توجد قواعد اكتساب أو انتهاء أو تحويل للنقاط؛ التعديلات يدوية وتتطلب معتمدًا مختلفًا." : "No email or SMS is sent. No points earning, expiry or monetary conversion rules are assumed; adjustments are manual and require a different approver."}</p>
    {!actor && <p role="status" className="rounded-lg border p-3 text-xs">{ar ? "اختر حساب موظف نشط من مساحة عملي قبل تعديل الموافقات أو النقاط." : "Select an active employee identity in My Work before changing consent or points."}</p>}
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="space-y-3 rounded-lg border p-3">
        <h3 className="text-sm font-medium">{ar ? "موافقة التسويق" : "Marketing consent"}</h3>
        <select aria-label={ar?"النزيل":"Guest"} className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={guestId} onChange={(event) => setGuestId(event.target.value)}><option value="">{ar ? "اختر النزيل" : "Select guest"}</option>{props.profiles.filter((profile) => profile.propertyId === props.propertyId).map((profile) => <option key={profile.id} value={profile.id}>{profile.displayName} · {profile.id}</option>)}</select>
        {selected && <><p className="text-xs text-muted-foreground">{ar ? "الحالة الحالية: " : "Current status: "}{selected.marketingConsent ? (ar ? "موافق" : "Opted in") : (ar ? "غير موافق" : "Not opted in")}</p>{selected.marketingConsentEvents?.slice().reverse().map((event) => <p key={event.id} className="text-[11px] text-muted-foreground">{event.granted ? (ar ? "موافقة" : "Opt-in") : (ar ? "سحب موافقة" : "Opt-out")} · {event.source} · {event.actorId} · {event.occurredAt}</p>)}</>}
        <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={consentGranted} onChange={(event) => setConsentGranted(event.target.checked)} />{ar ? "النزيل وافق صراحةً" : "Guest explicitly opted in"}</label>
        <Input value={consentSource} onChange={(event) => setConsentSource(event.target.value)} placeholder={ar ? "مصدر الموافقة (نموذج/QR/مكتب الاستقبال)" : "Consent source (form/QR/front desk)"}/>
        <Button size="sm" disabled={!actor || !canEdit || !selected || !consentSource.trim()} onClick={updateConsent}>{ar ? "تسجيل الموافقة" : "Record consent"}</Button>
      </div>
      <div className="space-y-3 rounded-lg border p-3">
        <h3 className="text-sm font-medium">{ar ? "معاينة حملة" : "Campaign audience preview"}</h3>
        <Input value={campaignName} onChange={(event) => setCampaignName(event.target.value)} placeholder={ar ? "اسم الحملة" : "Campaign name"}/>
        <select className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={campaignChannel} onChange={(event) => setCampaignChannel(event.target.value as "email" | "sms")}><option value="email">Email</option><option value="sms">SMS</option></select>
        <textarea value={campaignMessage} onChange={(event) => setCampaignMessage(event.target.value)} rows={3} className="w-full rounded-md border bg-background p-2 text-sm" placeholder={ar ? "نص الرسالة" : "Message content"}/>
        <Button size="sm" disabled={!actor || !canEdit || !campaignName.trim() || !campaignMessage.trim()} onClick={previewCampaign}>{ar ? "معاينة الجمهور دون إرسال" : "Preview audience (do not send)"}</Button>
        {campaigns.map((campaign) => <div key={campaign.id} className="rounded-md bg-muted/40 p-2 text-xs"><p className="font-medium">{campaign.name} · {campaign.channel}</p><p>{ar ? "مستلمون مؤهلون" : "Eligible recipients"}: {campaign.eligibleGuestIds.length} · {ar ? "مستبعدون" : "Excluded"}: {campaign.excludedGuestIds.length}</p><Badge variant="outline">{campaign.status}</Badge></div>)}
      </div>
    </div>
    <div className="space-y-3 rounded-lg border p-3">
      <h3 className="text-sm font-medium">{ar ? "تعديل نقاط الولاء يدويًا" : "Manual loyalty points adjustment"}</h3>
      <p className="text-xs text-muted-foreground">{selected ? (ar ? "الرصيد الحالي: " : "Current balance: ") + (selected.loyaltyPoints ?? 0) : (ar ? "اختر نزيلًا من قسم الموافقة أعلاه." : "Select a guest in the consent section above.")}</p>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4"><Input inputMode="numeric" value={pointsDelta} onChange={(event) => setPointsDelta(event.target.value)} placeholder={ar ? "+/- النقاط" : "+/- points"}/><Input value={pointsReason} onChange={(event) => setPointsReason(event.target.value)} placeholder={ar ? "سبب التعديل" : "Adjustment reason"}/><Button size="sm" disabled={!actor || !canEdit || !selected || !pointsDelta.trim() || pointsReason.trim().length < 8} onClick={adjustPoints}>{ar ? "إرسال تعديل النقاط للمراجعة" : "Submit points adjustment"}</Button></div>
      {adjustments.filter(row=>row.propertyId===props.propertyId).map(row=><article data-testid="loyalty-adjustment" key={row.id} className="rounded border p-3 space-y-2 text-xs"><p>{props.profiles.find(profile=>profile.id===row.guestId)?.displayName??row.guestId} · {row.deltaPoints} · {row.status} · {row.requestedBy}</p><p className="break-words">{row.reason}</p>{row.status==="pending"&&canReview&&<div className="flex flex-wrap gap-2"><Input value={reviewReason} onChange={e=>setReviewReason(e.target.value)} placeholder={ar?"سبب قرار المراجع":"Review reason"}/><Button size="sm" disabled={!actor||actor===row.requestedBy||reviewReason.trim().length<8} onClick={()=>review(row,"approved")}>{ar?"اعتماد":"Approve"}</Button><Button size="sm" variant="outline" disabled={!actor||actor===row.requestedBy||reviewReason.trim().length<8} onClick={()=>review(row,"rejected")}>{ar?"رفض":"Reject"}</Button></div>}{row.reviewedBy&&<p>{row.reviewedBy} · {row.reviewReason}</p>}</article>)}
      {selected?.loyaltyEvents?.slice().reverse().map((event) => <p key={event.id} className="text-xs text-muted-foreground">{event.deltaPoints > 0 ? "+" : ""}{event.deltaPoints} · {event.reason} · {event.actorId} / {event.approvedBy}</p>)}
    </div>
    {notice && <p role="status" className="rounded-lg border bg-muted/50 p-3 text-xs">{notice}</p>}
  </section>;
}
