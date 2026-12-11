import {FoodBeveragePreview} from "@/components/property/food-beverage-preview";
import {PageHeader} from "@/components/common/page-header";
import {PermissionDenied} from "@/components/states";
import {useWorkspace} from "@/providers/workspace-provider";
import {usePreferences} from "@/providers/preferences-provider";
import {useStayOperationsPreview} from "@/providers/stay-operations-preview-provider";
import {useFolioPreview} from "@/providers/folio-preview-provider";
import {useStaffWorkPreview} from "@/providers/staff-work-preview-provider";
import {usePropertyAccommodation} from "@/providers/property-accommodation-preview-provider";
export function FoodBeverageWorkspace(){
 const {locale}=usePreferences(), ar=locale==="ar";
 const {canAccess,previewRole,propertyId,property}=useWorkspace();
 const {reservations}=useStayOperationsPreview();
 const {folios,setFolios}=useFolioPreview();
 const {staff,activeEmployeeId}=useStaffWorkPreview();
 const {getStructure}=usePropertyAccommodation();
 const actor=staff.find(row=>row.employeeId===activeEmployeeId&&row.propertyId===propertyId&&row.employmentStatus==="active"&&row.accountStatus==="active");
 const manager=["propertyManager","foodBeverageManager"].includes(previewRole);
 const allowed=canAccess("foodBeverage")&&manager;
 const stays=reservations.filter(row=>row.status==="checkedIn"&&row.roomIds.length>0).map(row=>({id:row.id,propertyId,guestName:row.guestName,roomLabel:getStructure(propertyId)?.units.find(u=>u.id===row.roomIds[0])?.code??row.roomIds[0]??"",status:"checkedIn" as const}));
 if(!allowed)return <div className="panel"><PermissionDenied/></div>;
 return <main className="space-y-4"><PageHeader crumb={ar?"التشغيل":"Operations"} title={ar?"إدارة الأغذية والمشروبات":"Food & beverage workspace"} subtitle={ar?"إدارة المنافذ والطلبات والتحضير وربط الفاتورة في الجلسة المحلية.":"Manage outlets, orders, preparation and folio linkage in the local session."}/><FoodBeveragePreview key={propertyId} locale={locale} propertyId={propertyId} currency={property?.currency??""} actorId={actor?.employeeId??""} enabled={Boolean(property?.currency)} stays={stays} folios={folios} setFolios={setFolios}/></main>;
}
