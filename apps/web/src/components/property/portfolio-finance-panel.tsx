import {useState} from "react";
import {Input} from "@/components/ui/input";
import {Button} from "@/components/ui/button";
import {useWorkspace} from "@/providers/workspace-provider";
import {usePreferences} from "@/providers/preferences-provider";
import {usePortfolioFinancePreview} from "@/providers/local-finance-ledger-provider";
import {getPropertyLocalDate} from "@/services/reservation-booking";
import {formatMinorUnits} from "@/services/money";
import {canConsolidatePreview,consolidateFinancialSnapshots} from "@/services/portfolio-finance-preview";

export function PortfolioFinancePanel(){
 const {locale}=usePreferences(),ar=locale==="ar";
 const {property,properties,previewRole,workspace,scope,canAccess}=useWorkspace();
 const {snapshots,capture}=usePortfolioFinancePreview();
 const [month,setMonth]=useState(()=>getPropertyLocalDate(new Date(),property?.timeZone).slice(0,7)),[notice,setNotice]=useState("");
 if(!canConsolidatePreview(previewRole,workspace,scope)||!canAccess("folios"))return null;
 const result=consolidateFinancialSnapshots({properties,snapshots,month});
 const label=(en:string,arabic:string)=>ar?arabic:en;
 const money=(n:number,currency:string)=>formatMinorUnits(n,currency,locale);
 return <section className="panel min-w-0 space-y-4 p-4" data-testid="portfolio-finance-preview">
 <h2 className="font-semibold">{label("Company portfolio financial aggregation","تجميع التقارير المالية لمحفظة الشركة")}</h2>
 <p className="text-xs text-muted-foreground">{label("Session-only snapshots of recorded local movements. Switch properties and capture each eligible hotel for the selected month. Captures replace the same property/month/currency and are not live or statutory consolidated statements. No FX conversion, opening balances or intercompany elimination.","لقطات داخل الجلسة للحركات المحلية المسجلة. بدّل الفندق والتقط بيانات كل فندق متاح للشهر المحدد. تستبدل اللقطة السابقة للفندق والشهر والعملة نفسها؛ ليست تقارير مباشرة أو قوائم موحدة قانونية. لا تحويل عملات أو أرصدة افتتاحية أو استبعادات بين الفنادق.")}</p>
 <div className="grid gap-3 sm:grid-cols-2"><label>{label("Portfolio month","شهر التجميع")}<Input type="month" value={month} onChange={e=>{setMonth(e.target.value);setNotice("");}}/></label><div className="space-y-1"><p className="text-xs">{property?.name[locale]??"—"}</p><Button disabled={!property?.currency||!month} onClick={()=>setNotice(capture(month)?label("Snapshot captured","تم التقاط التقرير"):label("No valid posted activity to capture","لا توجد حركة مرحلة صالحة للالتقاط"))}>{label("Capture current hotel report","التقاط تقرير الفندق الحالي")}</Button></div></div>
 {notice&&<p role="status" className="text-sm">{notice}</p>}
 {result===null?<p role="alert" className="text-sm text-destructive">{label("Aggregation blocked: check portfolio currencies, snapshots and period.","تعذر التجميع: راجع العملات واللقطات والفترة.")}</p>:<>
 <p className="text-sm font-medium">{label("Coverage","التغطية")}: {result.includedCount} / {result.expectedCount} {label("hotels","فنادق")}</p>
 {result.includedCount<result.expectedCount&&<p className="text-xs text-muted-foreground">{label("Partial coverage: unavailable hotels are excluded, not counted as zero.","تغطية جزئية: الفنادق غير المتاحة مستبعدة وليست محسوبة بصفر.")}</p>}
 {result.groups.map(g=><article key={g.currency} className="space-y-2 rounded border p-3"><h3 className="font-semibold">{g.currency} · {g.includedCount}/{g.expectedCount}</h3>{g.amounts?<div className="grid gap-2 sm:grid-cols-3">{[{name:label("Revenue","الإيرادات"),value:g.amounts.revenue},{name:label("Expense","المصروفات"),value:g.amounts.expense},{name:label("Net result","صافي النتيجة"),value:g.amounts.profit},{name:label("Cumulative assets movement","حركة الأصول التراكمية"),value:g.amounts.assets},{name:label("Cumulative liabilities movement","حركة الالتزامات التراكمية"),value:g.amounts.liabilities},{name:label("Equity including result","حقوق الملكية شاملة النتيجة"),value:g.amounts.equityIncludingResult}].map(m=><div key={m.name} className="min-w-0 rounded border p-2 text-sm"><p className="text-xs text-muted-foreground">{m.name}</p><p className="break-words font-semibold">{money(m.value,g.currency)}</p></div>)}</div>:<p className="text-sm">{label("No captured reports","لا توجد تقارير ملتقطة")}</p>}</article>)}
 <h3 className="font-semibold text-sm">{label("Hotel comparison","مقارنة الفنادق")}</h3>
 {result.properties.map(p=><article key={p.propertyId} className="space-y-1 rounded border p-3 text-sm"><p className="font-medium break-words">{properties.find(h=>h.id===p.propertyId)?.name[locale]??p.propertyId} · {p.currency??label("Currency unavailable","العملة غير محددة")}</p>{p.snapshot?<><p>{label("Revenue","الإيرادات")}: {money(p.snapshot.revenue,p.snapshot.currency)} · {label("Expense","المصروفات")}: {money(p.snapshot.expense,p.snapshot.currency)} · {label("Net result","صافي النتيجة")}: {money(p.snapshot.profit,p.snapshot.currency)}</p><p className="text-xs text-muted-foreground">{label("Captured","وقت الالتقاط")}: {p.snapshot.capturedAt} · {label("Posted entries","القيود المرحلة")}: {p.snapshot.postedCount}</p></>:<p className="text-xs text-muted-foreground">{label("Unavailable — no captured report for this month","غير متاح — لا يوجد تقرير ملتقط لهذا الشهر")}</p>}</article>)}
 </>}
 </section>;
}
