import { useEffect, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkforceSession } from "@/providers/workforce-session-provider";
import { directory } from "@/services/live-workspace";
import type { Hotel } from "@/lib/live-workspace";
import { receiptCommand, type ReceiptReport, type ReceiptWrite } from "@/lib/goods-receipt";
import { loadReceiptReport, writeReceipt } from "@/services/goods-receipt";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Line = Extract<ReceiptWrite,{action:"receive"}>["lines"][number];
const panel = "grid min-w-0 gap-3 rounded-xl border bg-card p-4";
const label = "grid min-w-0 gap-1 text-sm";
const field = (f:FormData,name:string) => String(f.get(name) ?? "").trim();

export function GoodsReceiptPage() {
  const {t:{receipts:m}}=usePreferences();
  const {token}=useWorkforceSession();
  const [access,setAccess]=useState<{token:string;hotels:Hotel[]}|null>(null);
  const [selected,setSelected]=useState("");
  const [failure,setFailure]=useState<string|null>(null);
  useEffect(()=>{
    if(!token) return;
    const controller=new AbortController();
    directory(token,controller.signal).then((d)=>{
      if(!controller.signal.aborted) setAccess({token,hotels:d.items.filter(h=>h.can_intake)});
    }).catch(()=>{if(!controller.signal.aborted) setFailure(token);});
    return ()=>controller.abort();
  },[token]);
  const hotels=access?.token===token?access?.hotels:undefined;
  const hotel=hotels?.find(h=>h.property_id===selected) ?? hotels?.[0];
  return <section className="mx-auto grid max-w-6xl min-w-0 gap-4">
    <header className="grid gap-2">
      <Link to="/procurement" search={{register:"live"}} className="text-sm text-primary">{m.back}</Link>
      <h1 className="text-2xl font-semibold">{m.heading}</h1>
      <p className="text-sm text-muted-foreground">{m.note}</p>
      <p className="text-sm text-muted-foreground">{m.unavailable}</p>
    </header>
    {!token ? <Link to="/procurement" search={{register:"live"}} className="text-primary underline">{m.signIn}</Link>
      : !hotels ? <p role="status">{failure===token?m.failed:m.working}</p>
      : !hotel ? <p role="status">{m.noAccess}</p>
      : <>
        <label className={label}>{m.hotel}<select className="rounded-md border bg-background p-2" value={hotel.property_id} onChange={e=>setSelected(e.target.value)}>
          {hotels.map(h=><option key={h.property_id} value={h.property_id}>{h.company_name} — {h.property_name}</option>)}
        </select></label>
        <ReceiptWorkspace key={hotel.property_id} token={token} hotel={hotel}/>
      </>}
  </section>;
}

function ReceiptWorkspace({token,hotel}:{token:string;hotel:Hotel}) {
  const {t:{receipts:m}}=usePreferences();
  const scope={companyId:hotel.company_id,propertyId:hotel.property_id};
  const [order,setOrder]=useState("");
  const [line,setLine]=useState("");
  const [report,setReport]=useState<ReceiptReport|null>(null);
  const [skip,setSkip]=useState(0);
  const [lines,setLines]=useState<Line[]>([]);
  const [pending,setPending]=useState<ReceiptWrite|null>(null);
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState<"saved"|"failed"|"invalid"|null>(null);
  const visible=report?.orderId===order && report?.lineId===line ? report : null;
  async function refresh(offset=0){
    if(busy) return;
    const input=receiptCommand.safeParse({...scope,orderId:order,lineId:line,skip:offset,action:"report"});
    if(!input.success || input.data.action!=="report"){setNotice("invalid");return;}
    setBusy(true);setNotice(null);
    try{setReport(await loadReceiptReport(token,input.data));setSkip(offset);}
    catch{setReport(null);setNotice("failed");}
    finally{setBusy(false);}
  }
  async function submit(cmd:ReceiptWrite){
    if(busy) return;
    setPending(cmd);setBusy(true);setNotice(null);
    try{
      await writeReceipt(token,cmd);
      setPending(null);setLines([]);setReport(null);setNotice("saved");
    }catch{setNotice("failed");}
    finally{setBusy(false);}
  }
  function addLine(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(pending||busy)return;
    const f=new FormData(e.currentTarget);
    const draft={lineId:field(f,"line"),locationId:field(f,"location"),
      accepted:field(f,"accepted"),rejected:field(f,"rejected"),reason:field(f,"reason"),
      batch:field(f,"batch")||null,expiry:field(f,"expiry")||null};
    const check=receiptCommand.safeParse({...scope,orderId:order,action:"receive",
      requestId:crypto.randomUUID(),lines:[...lines,draft]});
    if(!check.success||check.data.action!=="receive"){setNotice("invalid");return;}
    setLines(check.data.lines);setNotice(null);e.currentTarget.reset();
  }
  function receive(){
    const check=receiptCommand.safeParse({...scope,orderId:order,action:"receive",requestId:crypto.randomUUID(),lines});
    if(!check.success||check.data.action!=="receive"){setNotice("invalid");return;}
    void submit(check.data);
  }
  function returnGoods(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(pending||busy||!visible)return;
    const f=new FormData(e.currentTarget);
    const check=receiptCommand.safeParse({...scope,orderId:order,lineId:line,action:"return",requestId:crypto.randomUUID(),
      sourceId:field(f,"source"),quantity:field(f,"quantity"),kind:field(f,"kind"),reason:field(f,"reason")});
    if(!check.success||check.data.action!=="return"){setNotice("invalid");return;}
    void submit(check.data);
  }
  return <div className="grid min-w-0 gap-4">
    {(busy||notice)&&<p role="status" className="rounded-md border p-3 text-sm">{busy?m.working:notice&&m[notice]}</p>}
    {pending&&<div className={panel}><p>{m.request}: <code className="break-all" dir="ltr">{pending.requestId}</code></p>
      <Button disabled={busy} onClick={()=>void submit(pending)}>{m.retry}</Button>
      <Button disabled={busy} variant="outline" onClick={()=>setPending(null)}>{m.reset}</Button></div>}
    <label className={label}>{m.order}<Input dir="ltr" value={order} disabled={busy||!!pending||lines.length>0} onChange={e=>{setOrder(e.target.value.trim());setReport(null);}}/></label>
    <form className={panel} onSubmit={addLine}>
      <h2 className="font-semibold">{m.receive}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={label}>{m.line}<Input name="line" dir="ltr" required disabled={busy||!!pending}/></label>
        <label className={label}>{m.location}<Input name="location" dir="ltr" required disabled={busy||!!pending}/></label>
        <label className={label}>{m.accepted}<Input name="accepted" inputMode="decimal" defaultValue="0" required disabled={busy||!!pending}/></label>
        <label className={label}>{m.rejected}<Input name="rejected" inputMode="decimal" defaultValue="0" required disabled={busy||!!pending}/></label>
        <label className={label}>{m.batch}<Input name="batch" maxLength={120} disabled={busy||!!pending}/></label>
        <label className={label}>{m.expiry}<Input type="date" name="expiry" disabled={busy||!!pending}/></label>
      </div>
      <label className={label}>{m.reason}<Input name="reason" required maxLength={500} disabled={busy||!!pending}/></label>
      <Button type="submit" variant="outline" disabled={busy||!!pending||lines.length>=20}>{m.add}</Button>
      {lines.map((x,i)=><div key={x.lineId} className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-2 text-sm">
        <span className="break-all" dir="ltr">{x.lineId}</span><span>{m.accepted}: {x.accepted} / {m.rejected}: {x.rejected}</span>
        <Button type="button" variant="outline" disabled={busy||!!pending} onClick={()=>setLines(old=>old.filter((_,j)=>j!==i))}>{m.remove}</Button>
      </div>)}
      <Button type="button" disabled={busy||!!pending||!lines.length} onClick={receive}>{m.receive}</Button>
    </form>
    <div className={panel}>
      <h2 className="font-semibold">{m.history}</h2>
      <label className={label}>{m.line}<Input dir="ltr" value={line} disabled={busy} onChange={e=>{setLine(e.target.value.trim());setReport(null);}}/></label>
      <Button variant="outline" disabled={busy} onClick={()=>void refresh()}>{m.report}</Button>
      {visible&&<>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Object.entries(visible.totals).map(([k,v])=><div key={k} className="rounded-md border p-2">
            <dt className="text-xs text-muted-foreground">{m[k as keyof typeof visible.totals]}</dt>
            <dd className="text-lg font-semibold tabular-nums" dir="ltr">{v}</dd>
          </div>)}
        </dl>
        {visible.events.length===0&&<p>{m.empty}</p>}
        {visible.events.map(e=><article key={e.id} className="grid gap-1 rounded-md border p-3 text-sm">
          <strong>{m[e.kind]}</strong>
          <code className="break-all" dir="ltr">{e.id}</code>
          <span>{m.delivered}: {e.delivered} · {m.accepted}: {e.accepted} · {m.rejected}: {e.rejected} · {m.quantity}: {e.returned}</span>
          <span>{m.reason}: {e.reason}</span>
          <span className="break-all">{m.actor}: {e.actor_id}</span>
          <time dateTime={e.created_at} dir="ltr">{e.created_at}</time>
        </article>)}
        <div className="flex gap-2">
          <Button variant="outline" disabled={busy||skip===0} onClick={()=>void refresh(Math.max(0,skip-50))}>{m.previous}</Button>
          <Button variant="outline" disabled={busy||!visible.more} onClick={()=>void refresh(skip+50)}>{m.next}</Button>
        </div>
        <form className="grid gap-3 border-t pt-3" onSubmit={returnGoods}>
          <h3 className="font-semibold">{m.return}</h3>
          <label className={label}>{m.source}<Input name="source" required dir="ltr" disabled={busy||!!pending}/></label>
          <label className={label}>{m.kind}<select name="kind" className="rounded-md border bg-background p-2" disabled={busy||!!pending}>
            <option value="return_accepted">{m.return_accepted}</option><option value="return_rejected">{m.return_rejected}</option>
          </select></label>
          <label className={label}>{m.quantity}<Input name="quantity" inputMode="decimal" required disabled={busy||!!pending}/></label>
          <label className={label}>{m.reason}<Input name="reason" required maxLength={500} disabled={busy||!!pending}/></label>
          <Button type="submit" disabled={busy||!!pending}>{m.return}</Button>
        </form>
      </>}
    </div>
  </div>;
}
