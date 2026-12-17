import { useState, useEffect, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePreferences } from "@/providers/preferences-provider";
import { stockCommand, type StockKind, type StockPage } from "@/lib/stock-master";
import { requestStock } from "@/services/stock-master";
import type { Hotel } from "@/lib/live-workspace";
type Field = {key:string; ar:string; en:string; options?:string[]; lookup?:StockKind; optional?:boolean};
const f=(key:string,ar:string,en:string,extra:Partial<Field>={}):Field=>({key,ar,en,...extra});
const names=[f("name_ar","الاسم بالعربية","Arabic name"),f("name_en","الاسم بالإنجليزية","English name")];
const code=f("code","الكود","Code");
const item=f("item_id","الصنف","Item",{lookup:"item"});
const location=f("location_id","موقع التخزين","Location",{lookup:"location"});
const forms: Partial<Record<string,Field[]>>={
 category:[code,...names],
 unit:[code,...names,f("dimension","نوع القياس","Dimension",{options:["count","mass","volume","length"]})],
 item:[f("sku","رمز الصنف","SKU"),f("barcode","الباركود","Barcode",{optional:true}),...names,f("category_id","التصنيف","Category",{lookup:"category"}),f("base_unit_id","الوحدة الأساسية","Base unit",{lookup:"unit"}),f("tracking","التتبع","Tracking",{options:["none","lot","expiry"]}),f("item_type","نوع الصنف","Item type",{options:["stock","service","asset"]})],
 item_update:[item,...names,f("version","الإصدار","Version"),f("active","الحالة","Active",{options:["true","false"]})],
 conversion:[item,f("unit_id","الوحدة البديلة","Alternative unit",{lookup:"unit"}),f("factor","معامل التحويل","Factor")],
 warehouse:[code,...names,f("kind","نوع المخزن","Warehouse type",{options:["central","property","department"]}),f("property_id","الفندق","Hotel",{lookup:"property",optional:true}),f("department_id","القسم","Department",{lookup:"department",optional:true})],
 location:[code,...names,f("warehouse_id","المخزن","Warehouse",{lookup:"warehouse"}),f("parent_id","الموقع الأب","Parent location",{lookup:"location",optional:true})],
 policy:[item,location,f("minimum","الحد الأدنى","Minimum"),f("reorder_point","إعادة الطلب","Reorder point"),f("maximum","الحد الأقصى","Maximum"),f("version","الإصدار (0 للإنشاء)","Version (0 to create)")],
 lot:[item,code,f("expires_on","تاريخ الصلاحية","Expiry date",{optional:true})],
};
const labels:Record<string,[string,string]>={
 category:["التصنيفات","Categories"],unit:["الوحدات","Units"],item:["الأصناف","Items"],item_update:["تعديل الصنف","Edit item"],conversion:["التحويلات","Conversions"],warehouse:["المخازن","Warehouses"],location:["مواقع التخزين","Locations"],policy:["حدود المخزون","Stock policies"],lot:["التشغيلات","Lots"],balance:["الأرصدة","Balances"],reorder:["تنبيهات إعادة الطلب","Reorder alerts"],
 stock:["مخزني","Stock"],service:["خدمة","Service"],asset:["أصل","Asset"],count:["عدد","Count"],mass:["كتلة","Mass"],volume:["حجم","Volume"],length:["طول","Length"],none:["بدون","None"],expiry:["صلاحية","Expiry"],central:["مركزي","Central"],property:["فندق","Property"],department:["قسم","Department"],true:["نشط","Active"],false:["غير نشط","Inactive"],
};
const columns:Record<string,string[]>={category:["code","name_ar","name_en"],unit:["code","name_ar","name_en","dimension"],item:["sku","barcode","name_ar","name_en","item_type","tracking","active","version"],conversion:["item_id","unit_id","factor"],warehouse:["code","name_ar","name_en","kind","property_id","department_id"],location:["code","name_ar","name_en","warehouse_id","parent_id"],policy:["item_id","location_id","minimum","reorder_point","maximum","version"],lot:["item_id","code","expires_on"],balance:["item_id","location_id","lot_id","on_hand","available","reserved","in_transit","expires_on","expired","expiring"],reorder:["item_id","location_id","available","reserved","reorder_point","low_stock"]};
const headings:Record<string,[string,string]>={item_type:["نوع الصنف","Item type"],on_hand:["الرصيد الفعلي","On hand"],in_transit:["قيد النقل","In transit"],code:["الكود","Code"],name_ar:["الاسم بالعربية","Arabic name"],name_en:["الاسم بالإنجليزية","English name"],sku:["رمز الصنف","SKU"],barcode:["الباركود","Barcode"],dimension:["نوع القياس","Dimension"],tracking:["التتبع","Tracking"],active:["نشط","Active"],version:["الإصدار","Version"],item_id:["الصنف","Item"],unit_id:["الوحدة","Unit"],factor:["المعامل","Factor"],kind:["النوع","Type"],property_id:["الفندق","Hotel"],department_id:["القسم","Department"],warehouse_id:["المخزن","Warehouse"],parent_id:["الموقع الأب","Parent"],location_id:["الموقع","Location"],minimum:["الأدنى","Minimum"],maximum:["الأقصى","Maximum"],reorder_point:["إعادة الطلب","Reorder point"],expires_on:["الصلاحية","Expiry"],lot_id:["التشغيلة","Lot"],available:["متاح","Available"],reserved:["محجوز","Reserved"],quarantined:["معزول","Quarantined"],damaged:["تالف","Damaged"],expired:["منتهي","Expired"],expiring:["قارب الانتهاء","Expiring"],low_stock:["مخزون منخفض","Low stock"]};
export function StockMaster({hotel,token}:{hotel:Hotel;token:string}){
 const {locale}=usePreferences();const ar=locale==="ar";
 const tr=(a:string,e:string)=>ar?a:e;
 const scope={companyId:hotel.company_id,propertyId:hotel.property_id};
 const [kind,setKind]=useState<StockKind>("item"),[term,setTerm]=useState(""),[page,setPage]=useState(0),[data,setData]=useState<StockPage|null>(null);
 const [revision,refresh]=useState(0),[error,setError]=useState(""),[busy,setBusy]=useState(false),[mode,setMode]=useState(""),[values,setValues]=useState<Record<string,string>>({}),[lookups,setLookups]=useState<Partial<Record<StockKind,StockPage["items"]>>>({});
 const [retry,setRetry]=useState<{id:string;fingerprint:string}|null>(null);
 const label=(k:string)=>labels[k]?.[ar?0:1]??k;
 useEffect(()=>{
  const controller=new AbortController();
  setData(null);setError("");
  void requestStock(token,{action:"read",companyId:hotel.company_id,propertyId:hotel.property_id,kind,term,page},controller.signal)
   .then(v=>{if(!controller.signal.aborted&&"items" in v)setData(v);})
   .catch(()=>{if(!controller.signal.aborted)setError("read");});
  return()=>controller.abort();
 },[token,hotel.company_id,hotel.property_id,kind,term,page,revision]);
 useEffect(()=>{
  const controller=new AbortController();
  const keys=["item","category","unit","warehouse","location","property","department","lot"] as const;
  async function load(k:StockKind){
   const rows:StockPage["items"]=[];let next=0;
   while(!controller.signal.aborted){
    const x=await requestStock(token,{action:"read",companyId:hotel.company_id,propertyId:hotel.property_id,kind:k,term:"",page:next},controller.signal);
    if(!("items" in x))throw Error("response");
    rows.push(...x.items);if(!x.more)break;
    if(++next>100)throw Error("lookup_limit");
   }
   if(!controller.signal.aborted)setLookups(old=>({...old,[k]:rows}));
  }
  setLookups({});
  void Promise.all(keys.map(load)).catch(()=>{if(!controller.signal.aborted)setError("lookup");});
  return()=>controller.abort();
 },[token,hotel.company_id,hotel.property_id,revision]);
 const switchKind=(k:StockKind)=>{setKind(k);setPage(0);setTerm("");setMode("");setValues({});};
 const open=(m:string)=>{setMode(m);setValues(m==="policy"?{version:"0"}:{});setRetry(null);setError("");};
 const lookupLabel=(r:StockPage["items"][number])=>String(r[ar?"name_ar":"name_en"]??r["name"]??r["sku"]??r["code"]??r["id"]);
 const display=(key:string,value:unknown)=>{
  if(value===null||value===undefined)return "—";
  const map:Record<string,StockKind>={item_id:"item",unit_id:"unit",warehouse_id:"warehouse",location_id:"location",parent_id:"location",property_id:"property",department_id:"department",lot_id:"lot"};
  const k=map[key], row=k?lookups[k]?.find(r=>r["id"]===value):undefined;
  return row?lookupLabel(row):typeof value==="boolean"?tr(value?"نعم":"لا",value?"Yes":"No"):labels[String(value)]?label(String(value)):String(value);
 };
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(busy)return;
  const payload:Record<string,unknown>={};
  for(const field of forms[mode]??[]){
   const value=values[field.key]??"";
   payload[field.key]=field.key==="version"?Number(value):field.key==="active"?value==="true":field.optional&&!value?null:value;
  }
  const fingerprint=JSON.stringify([mode,payload]);const requestId=retry?.fingerprint===fingerprint?retry.id:crypto.randomUUID();
  const parsed=stockCommand.safeParse({action:"write",...scope,kind:mode,requestId,data:payload});
  if(!parsed.success){setError("invalid");return;}
  setRetry({id:requestId,fingerprint});setBusy(true);setError("");
  try{await requestStock(token,parsed.data);setMode("");setValues({});setRetry(null);refresh(n=>n+1);}catch{setError("write");}finally{setBusy(false);}
 }
 const permitted=(k:string)=>!!data&&(["warehouse","location","policy"].includes(k)||data.canManage);
 const editable=kind==="item"||kind==="policy";
 return <section className="space-y-4 rounded-xl border bg-card p-4 sm:p-6" dir={ar?"rtl":"ltr"} data-testid="stock-master">
  <header className="space-y-1"><h2 className="text-xl font-semibold">{tr("البيانات الأساسية للمخزون","Inventory master data")}</h2><p className="text-sm text-muted-foreground">{tr("سجل موحد محفوظ على الخادم. الأرصدة للقراءة فقط.","One persisted catalogue. Stock balances are read-only.")}</p></header>
  <nav className="flex flex-wrap gap-2" aria-label={tr("أقسام المخزون","Inventory sections")}>{(Object.keys(columns) as StockKind[]).map(k=><Button key={k} size="sm" variant={kind===k?"default":"outline"} disabled={busy} onClick={()=>switchKind(k)}>{label(k)}</Button>)}</nav>
  <div className="flex flex-wrap gap-2"><Input className="max-w-sm" aria-label={tr("البحث","Search")} placeholder={tr("بحث وفلترة","Search and filter")} value={term} disabled={busy} onChange={e=>{setTerm(e.target.value);setPage(0);}}/><Button variant="outline" disabled={busy} onClick={()=>refresh(n=>n+1)}>{tr("تحديث","Refresh")}</Button>{forms[kind]&&permitted(kind)&&<Button disabled={busy} onClick={()=>open(kind)}>{tr("إضافة","Add")} {label(kind)}</Button>}</div>
  {error&&<p role="alert" className="rounded border border-destructive/30 p-3 text-sm">{error==="invalid"?tr("تحقق من البيانات المطلوبة.","Check required fields."):(kind==="balance"||kind==="reorder")&&error==="read"?tr("الأرصدة والتنبيهات غير متاحة حتى دمج سجل الحركات والتحقق منه، أو تحقق من صلاحية الجلسة.","Balances and alerts require the verified movement ledger or a valid session."):tr("تعذر إكمال العملية. تحقق من الصلاحيات أو البيانات وأعد المحاولة.","Operation unavailable. Check scope or values and retry.")}</p>}
  {mode&&<form onSubmit={submit} className="grid gap-3 rounded-lg border p-4 sm:grid-cols-2"><h3 className="font-semibold sm:col-span-2">{label(mode)}</h3>{forms[mode]?.map(field=><label key={field.key} className="grid gap-1 text-sm">{ar?field.ar:field.en}{field.lookup||field.options?<select required={!field.optional} disabled={busy} className="h-10 rounded border bg-background px-2" value={values[field.key]??""} onChange={e=>setValues(v=>({...v,[field.key]:e.target.value}))}><option value="">{tr("اختر","Select")}</option>{field.lookup?(lookups[field.lookup]??[]).map(row=><option key={String(row["id"])} value={String(row["id"])}>{lookupLabel(row)} · {String(row["sku"]??row["code"]??"")}</option>):field.options?.map(v=><option key={v} value={v}>{label(v)}</option>)}</select>:<Input required={!field.optional} disabled={busy} type={field.key==="expires_on"?"date":"text"} value={values[field.key]??""} onChange={e=>setValues(v=>({...v,[field.key]:e.target.value}))}/>}</label>)}<div className="flex gap-2 sm:col-span-2"><Button type="submit" disabled={busy}>{tr("حفظ","Save")}</Button><Button type="button" variant="outline" disabled={busy} onClick={()=>setMode("")}>{tr("إلغاء","Cancel")}</Button></div></form>}
  {!data&&!error&&<p role="status">{tr("جارٍ تحميل السجل","Loading register")}</p>}
  {data&&<><div className="overflow-x-auto"><table className="w-full text-start text-sm"><thead><tr>{columns[kind]?.map(k=><th key={k} className="border-b p-2 text-start">{headings[k]?.[ar?0:1]??k}</th>)}{editable&&permitted(kind)&&<th>{tr("الإجراءات","Actions")}</th>}</tr></thead><tbody>{data.items.map((row,i)=><tr className="border-b" key={String(row["id"]??row["item_id"]??"")+":"+i}>{columns[kind]?.map(k=><td className="p-2" key={k}>{display(k,row[k])}</td>)}{editable&&permitted(kind)&&<td><Button size="sm" variant="outline" disabled={busy} onClick={()=>{open(kind==="item"?"item_update":"policy");const selected:Record<string,string>={};for(const field of forms[kind==="item"?"item_update":"policy"]??[])selected[field.key]=String(field.key==="item_id"&&kind==="item"?row["id"]:row[field.key]??"");setValues(selected);}}>{tr("تعديل","Edit")}</Button></td>}</tr>)}</tbody></table></div>{!data.items.length&&<p className="text-sm text-muted-foreground">{tr("لا توجد سجلات","No records")}</p>}<div className="flex items-center gap-3"><Button variant="outline" size="sm" disabled={page===0||busy} onClick={()=>setPage(p=>p-1)}>{tr("السابق","Previous")}</Button><span>{page+1}</span><Button size="sm" variant="outline" disabled={!data.more||busy} onClick={()=>setPage(p=>p+1)}>{tr("التالي","Next")}</Button></div></>}
 </section>;
}
