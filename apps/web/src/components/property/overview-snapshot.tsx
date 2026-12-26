import { useEffect, useState } from "react";
import { BedDouble, CalendarCheck, CalendarClock, DoorClosed, Globe2, CalendarDays } from "lucide-react";
import { roomDesk } from "@/services/live-workspace";
import { deskCatalog, type DeskCatalog } from "@/lib/room-desk";
import { MESSAGES } from "@/i18n/config";
import { Button } from "@/components/ui/button";

export function OverviewSnapshot({ token, companyId, propertyId, ar }: { token: string; companyId: string; propertyId: string; ar: boolean }) {
  const m=MESSAGES[ar?"ar":"en"].meridian;
  const [data,setData]=useState<DeskCatalog>();
  const [failed,setFailed]=useState(false);
  const [revision,reload]=useState(0);
  useEffect(()=>{
    let active=true;
    setData(undefined);setFailed(false);
    void roomDesk(token,{companyId,propertyId},{op:"catalog"}).then(raw=>{
      if(active)setData(deskCatalog.parse(raw));
    }).catch(()=>{if(active)setFailed(true);});
    return ()=>{active=false;};
  },[token,companyId,propertyId,revision]);
  const metrics=data?[
    {title:m.registeredRooms,value:data.rooms.length,icon:BedDouble,color:"bg-brand-soft text-brand-ink"},
    {title:m.allocatedTonight,value:data.rooms.filter(r=>r.nights.includes(data.today)).length,icon:CalendarCheck,color:"bg-brand-soft text-brand-ink"},
    {title:m.pausedRooms,value:data.rooms.filter(r=>r.paused).length,icon:DoorClosed,color:"bg-danger-soft text-danger"},
    {title:m.arrivalsInList,value:data.reservations.filter(r=>r.arrival===data.today).length,icon:CalendarDays,color:"bg-success-soft text-success"},
    {title:m.holdsInList,value:data.reservations.filter(r=>r.status==="hold").length,icon:CalendarClock,color:"bg-warning-soft text-warning"},
    {title:m.webRequests,value:data.requests.length,icon:Globe2,color:"bg-brand-soft text-brand-ink"},
  ]:[];
  return <section className="space-y-3" aria-label={m.overviewSnapshot}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div><h3 className="text-lg font-bold">{m.overviewSnapshot}</h3>{data&&<p className="text-xs text-muted-foreground"><bdi>{data.today}</bdi> · {m.snapshotNote}</p>}</div>
      <Button variant="outline" size="sm" disabled={!data&&!failed} onClick={()=>reload(n=>n+1)}>{m.refreshSnapshot}</Button>
    </div>
    {failed?<p role="alert" className="rounded-xl border bg-card p-4 text-sm">{m.snapshotUnavailable}</p>:!data?<p role="status" className="rounded-xl border bg-card p-4 text-sm">{m.loadingRooms}</p>:
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-6">{metrics.map(({title,value,icon:Icon,color})=><article key={title} className="min-w-0 rounded-xl border bg-card p-3 shadow-sm"><span className={"inline-grid size-9 place-items-center rounded-lg "+color}><Icon size={18} aria-hidden="true"/></span><p className="mt-3 text-xs text-muted-foreground">{title}</p><strong className="mt-1 block text-2xl tabular-nums">{value}</strong></article>)}</div>}
  </section>;
}
