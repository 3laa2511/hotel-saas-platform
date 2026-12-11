import {PageHeader} from "@/components/common/page-header";
import {PermissionDenied} from "@/components/states";
import {GuestRelationshipPreview} from "@/components/property/guest-relationship-preview";
import {useWorkspace} from "@/providers/workspace-provider";
import {usePreferences} from "@/providers/preferences-provider";
import {useStaffWorkPreview} from "@/providers/staff-work-preview-provider";
import {useGuestDirectoryPreview} from "@/providers/guest-directory-preview-provider";
export function LoyaltyWorkspace(){
 const {locale}=usePreferences(),ar=locale==="ar";
 const {propertyId,workspace,canAccess}=useWorkspace();
 const {activeEmployeeId}=useStaffWorkPreview();
 const {profiles,setProfiles}=useGuestDirectoryPreview();
 if(!canAccess("loyalty"))return <div className="panel"><PermissionDenied/></div>;
 if(workspace==="guest")return <div className="space-y-3"><PageHeader crumb={ar?"بوابة النزيل":"Guest portal"} title={ar?"الولاء":"Loyalty"} subtitle={ar?"عرض الرصيد يتطلب هوية نزيل موثقة مرتبطة بملفه.":"Viewing a balance requires a verified guest-to-profile identity."}/><p className="panel p-4 text-sm text-muted-foreground">{ar?"لا يوجد ربط موثق في المعاينة. لن نعرض رصيد ضيف آخر أو نفترض رصيدًا.":"No verified linkage in preview. No other guest balance or invented balance is shown."}</p></div>;
 return <div className="space-y-4"><PageHeader crumb={ar?"علاقات النزلاء":"Guest relations"} title={ar?"إدارة الولاء والموافقات":"Loyalty and consent management"} subtitle={ar?"طلبات تعديل النقاط ومراجعة مستقلة ومعاينة حملات دون إرسال.":"Points adjustment requests, independent review and campaign preview without sending."}/><GuestRelationshipPreview key={propertyId} locale={locale} propertyId={propertyId} actorId={activeEmployeeId} enabled profiles={profiles} setProfiles={setProfiles}/></div>;
}
