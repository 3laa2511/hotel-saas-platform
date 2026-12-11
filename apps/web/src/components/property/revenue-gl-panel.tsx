import {useState} from "react";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {useWorkspace} from "@/providers/workspace-provider";
import {usePreferences} from "@/providers/preferences-provider";
import {useStaffWorkPreview} from "@/providers/staff-work-preview-provider";
import {useLocalFinanceLedger} from "@/providers/local-finance-ledger-provider";
import {useFolioPreview} from "@/providers/folio-preview-provider";
import {getPropertyLocalDate} from "@/services/reservation-booking";
import {isChartAccountPostingEligible} from "@/services/accounting-ledger";
import {formatMinorUnits} from "@/services/money";
import {createRevenueMapping,approveRevenueMapping,generateRevenueDraft,revenueSources,revenueCategories,type RevenueCategory} from "@/services/revenue-gl-mapping";
export function RevenueGlPanel(){
 const {locale}=usePreferences(),ar=locale==="ar";
 const {propertyId,property,previewRole,workspace,canAccess}=useWorkspace();
 const {staff,activeEmployeeId}=useStaffWorkPreview();
 const {accounts,entries,setEntries,periods,revenueMappings,setRevenueMappings}=useLocalFinanceLedger();
 const {folios}=useFolioPreview();
 const currency=property?.currency??"";
 const today=()=>getPropertyLocalDate(new Date(),property?.timeZone);
 const [category,setCategory]=useState<RevenueCategory>("room"),[receivable,setReceivable]=useState(""),[revenue,setRevenue]=useState(""),[effective,setEffective]=useState(today),[date,setDate]=useState(today),[reason,setReason]=useState(""),[selected,setSelected]=useState(""),[notice,setNotice]=useState("");
 const allowed=canAccess("folios")&&["property","company"].includes(workspace)&&["propertyManager","financeDirector"].includes(previewRole);
 if(!allowed)return null;
 const ctx=()=>({propertyId,currency,role:previewRole,actorId:activeEmployeeId,staff,at:new Date().toISOString()});
 const input={accounts,revenueMappings},sources={...input,entries,periods,folios};
 const assets=accounts.filter(a=>a.type==="asset"&&isChartAccountPostingEligible(a,effective,propertyId)),income=accounts.filter(a=>a.type==="revenue"&&isChartAccountPostingEligible(a,effective,propertyId));
 const notify=(ok:boolean)=>{setNotice(ok?(ar?"تم التسجيل محليًا":"Recorded locally"):(ar?"تعذر الإجراء: راجع المصدر والحسابات والفترة والمراجع":"Rejected: check source, accounts, period and reviewer"));if(ok)setReason("");};
 const cls="h-10 w-full rounded-md border bg-background px-2 text-sm";
 const names={room:ar?"الإقامة":"Room accommodation",food_beverage:ar?"الأغذية والمشروبات":"Food & beverage",services:ar?"الخدمات":"Services",fees:ar?"الرسوم":"Service fees"};
 const eligible=revenueSources(propertyId,currency,folios).filter(s=>!entries.some(e=>e.propertyId===propertyId&&e.sourceReference.toLowerCase()===s.reference.toLowerCase()));
 return <section className="panel space-y-3 p-4" data-testid="revenue-gl-preview"><h2 className="font-semibold">{ar?"ربط إيرادات حسابات النزلاء":"Folio revenue GL mapping"}</h2><p className="text-xs text-muted-foreground">{ar?"مسودة إثبات رسم خدمة موجب مقابل حساب ذمم النزلاء. اختر تاريخ إثبات الإيراد وفق السياسة المعتمدة؛ لا يفترض تاريخ الخدمة من البيانات التجريبية. الضرائب والخصومات والتحصيل غير مشمولة.":"Draft a positive service charge against guest receivables. Select the recognition date under approved policy; sample records do not establish service dates. Taxes, discounts and collections are excluded."}</p><p className="text-xs">{ar?"هوية الموظف الحالية":"Current preview actor"}: {activeEmployeeId||"—"}</p>
 <div className="grid gap-2 sm:grid-cols-2"><label>{ar?"فئة الإيراد":"Revenue category"}<select aria-label={ar?"فئة الإيراد":"Revenue category"} className={cls} value={category} onChange={e=>setCategory(e.target.value as RevenueCategory)}>{revenueCategories.map(k=><option key={k} value={k}>{names[k]}</option>)}</select></label><label>{ar?"تاريخ السريان":"Revenue mapping effective date"}<Input type="date" value={effective} onChange={e=>setEffective(e.target.value)}/></label><label>{ar?"حساب ذمم النزلاء":"Guest receivable account"}<select aria-label={ar?"حساب ذمم النزلاء":"Guest receivable account"} className={cls} value={receivable} onChange={e=>setReceivable(e.target.value)}><option value="">—</option>{assets.map(a=><option key={a.id} value={a.id}>{a.code} · {a.name}</option>)}</select></label><label>{ar?"حساب الإيراد":"Revenue account"}<select aria-label={ar?"حساب الإيراد":"Revenue account"} className={cls} value={revenue} onChange={e=>setRevenue(e.target.value)}><option value="">—</option>{income.map(a=><option key={a.id} value={a.id}>{a.code} · {a.name}</option>)}</select></label><label>{ar?"سبب الإجراء":"Revenue mapping reason"}<Input value={reason} onChange={e=>setReason(e.target.value)}/></label><Button disabled={!reason.trim()||!receivable||!revenue} onClick={()=>{const m=createRevenueMapping(ctx(),input,{id:crypto.randomUUID(),category,receivableAccountId:receivable,revenueAccountId:revenue,effectiveFrom:effective,reason});if(m)setRevenueMappings(old=>[...old,m]);notify(!!m);}}>{ar?"إنشاء مسودة ربط الإيراد":"Create revenue mapping draft"}</Button></div>
 {revenueMappings.filter(m=>m.propertyId===propertyId&&m.currency===currency).map(m=><article key={m.id} className="rounded border p-2 space-y-2 text-sm"><p>{names[m.category]} · {m.status} · {m.effectiveFrom}</p><p className="text-xs break-words">{[m.receivableAccountId,m.revenueAccountId].map(id=>accounts.find(a=>a.id===id)?.name??id).join(" / ")} · {m.createdBy} {m.approvedBy?" / "+m.approvedBy:""}</p>{m.status==="draft"&&<Button disabled={!reason.trim()||m.createdBy===activeEmployeeId} onClick={()=>{const next=approveRevenueMapping(ctx(),input,m.id,reason);if(next)setRevenueMappings(old=>old.map(x=>x.id===m.id?next:x));notify(!!next);}}>{ar?"اعتماد ربط الإيراد المستقل":"Independently approve revenue mapping"}</Button>}</article>)}
 <label>{ar?"رسم من حساب النزيل":"Folio charge source"}<select aria-label={ar?"رسم من حساب النزيل":"Folio charge source"} className={cls} value={selected} onChange={e=>setSelected(e.target.value)}><option value="">—</option>{eligible.map(s=><option key={s.reference} value={s.reference}>{s.folioId} · {s.charge.description[locale]} · {formatMinorUnits(s.charge.amountPiasters,currency,locale)}</option>)}</select></label><label>{ar?"تاريخ إثبات الإيراد للمراجعة":"Revenue recognition date for review"}<Input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label><Button disabled={!selected||!date} onClick={()=>{const entry=generateRevenueDraft(ctx(),sources,selected,date,"JE-REV-"+crypto.randomUUID());if(entry){setEntries(old=>[entry,...old]);setSelected("");}notify(!!entry);}}>{ar?"توليد مسودة قيد الإيراد":"Generate revenue journal draft"}</Button>{notice&&<p role="status">{notice}</p>}</section>;
}
