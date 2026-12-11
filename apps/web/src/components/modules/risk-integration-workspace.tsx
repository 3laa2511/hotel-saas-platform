import {PageHeader} from "@/components/common/page-header";
import {PermissionDenied} from "@/components/states";
import {PropertyRiskOperationsPreview} from "@/components/property/property-risk-operations-preview";
import {IntegrationReadinessPanel} from "@/components/property/integration-readiness-panel";
import {useWorkspace} from "@/providers/workspace-provider";
import {usePreferences} from "@/providers/preferences-provider";
import {useStaffWorkPreview} from "@/providers/staff-work-preview-provider";
export function RiskIntegrationWorkspace({mode}:{mode:"safety"|"assetsFacilities"|"integrations"}){
 const {locale}=usePreferences(),ar=locale==="ar";
 const {propertyId,workspace,canAccess}=useWorkspace();
 const {activeEmployeeId}=useStaffWorkPreview();
 if(!canAccess(mode)||(mode==="integrations"?!["company","platform"].includes(workspace):!["company","property"].includes(workspace)))return <div className="panel"><PermissionDenied/></div>;
 const title=mode==="safety"?(ar?"إدارة السلامة":"Safety management"):mode==="assetsFacilities"?(ar?"طلبات الأصول والمرافق":"Assets & facilities requests"):(ar?"جاهزية التكاملات":"Integration readiness");
 return <div className="space-y-4"><PageHeader crumb={ar?"إدارة التشغيل":"Operations management"} title={title} subtitle={ar?"بيانات الجلسة المحلية فقط؛ لا يوجد اتصال بالخادم.":"Local session records only; no server connection."}/>{mode==="integrations"?<IntegrationReadinessPanel key={workspace+propertyId} locale={locale} propertyId={propertyId} enabled/>:<PropertyRiskOperationsPreview key={propertyId+mode} locale={locale} propertyId={propertyId} actorId={activeEmployeeId} enabled mode={mode}/>}</div>;
}
