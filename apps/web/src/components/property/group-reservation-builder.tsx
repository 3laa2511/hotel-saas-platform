import { useMemo, useState } from "react";
import { Plus, Trash2, Users, BedDouble, ShieldCheck } from "lucide-react";
import { planGroupRoomAllocation, type StayReservation, type StayRoomState } from "@/fixtures/stay-operations";

interface RoomTypeOption { id: string; label: string; maxOccupancy: number }
interface GroupReservationBuilderProps {
  propertyId: string;
  arrival: string;
  departure: string;
  roomTypes: RoomTypeOption[];
  roomStates: StayRoomState[];
  reservations: StayReservation[];
  ar: boolean;
}
interface RoomLine { id: number; roomTypeId: string; adults: number; children: number }

export function GroupReservationBuilder({ propertyId, arrival, departure, roomTypes, roomStates, reservations, ar }: GroupReservationBuilderProps) {
  const [groupName, setGroupName] = useState("");
  const [contactName, setContactName] = useState("");
  const [rooms, setRooms] = useState<RoomLine[]>([{ id: 1, roomTypeId: roomTypes[0]?.id ?? "", adults: 2, children: 0 }]);
  const [reviewed, setReviewed] = useState(false);
  const nextId = rooms.reduce((max, room) => Math.max(max, room.id), 0) + 1;
  const roomTypeInputs = useMemo(() => roomTypes.map(({ id, maxOccupancy }) => ({ id, maxOccupancy })), [roomTypes]);
  const allocation = useMemo(() => planGroupRoomAllocation({
    rooms: rooms.map(({ roomTypeId, adults, children }) => ({ roomTypeId, adults, children })),
    arrival, departure, reservations, roomStates, roomTypes: roomTypeInputs,
  }), [rooms, arrival, departure, reservations, roomStates, roomTypeInputs]);
  const totalGuests = rooms.reduce((sum, room) => sum + room.adults + room.children, 0);
  const updateRoom = (id: number, patch: Partial<RoomLine>) => {
    setRooms((current) => current.map((room) => room.id === id ? { ...room, ...patch } : room));
    setReviewed(false);
  };
  const addRoom = () => {
    setRooms((current) => [...current, { id: nextId, roomTypeId: roomTypes[0]?.id ?? "", adults: 2, children: 0 }]);
    setReviewed(false);
  };
  const removeRoom = (id: number) => {
    setRooms((current) => current.filter((room) => room.id !== id));
    setReviewed(false);
  };
  const validHeader = Boolean(groupName.trim() && contactName.trim() && propertyId && rooms.length);
  const canReview = validHeader && allocation.ok;

  return <section className="overflow-hidden rounded-xl border bg-card">
    <div className="flex flex-wrap items-start justify-between gap-3 border-b p-4">
      <div><h2 className="text-sm font-semibold">{ar ? "حجز جماعي / عدة غرف" : "Group reservation / multiple rooms"}</h2>
      <p className="mt-1 text-xs leading-5 text-muted-foreground">{ar ? "جهّز مجموعة غرف وراجع التخصيص بالكامل قبل أي تحويل أو حفظ." : "Build a multi-room group and review the complete allocation before any conversion or persistence."}</p></div>
      <span className="rounded-full border px-2.5 py-1 text-[11px] text-muted-foreground">{ar ? "معاينة فقط" : "Preview only"}</span>
    </div>
    <div className="grid gap-3 p-4 sm:grid-cols-2">
      <label className="block text-xs font-medium text-muted-foreground">{ar ? "اسم المجموعة" : "Group name"}
        <input className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm text-foreground" value={groupName} onChange={(event) => { setGroupName(event.target.value); setReviewed(false); }} placeholder={ar ? "مثال: وفد مؤتمر" : "e.g. Conference delegation"} />
      </label>
      <label className="block text-xs font-medium text-muted-foreground">{ar ? "مسؤول التواصل" : "Primary contact"}
        <input className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm text-foreground" value={contactName} onChange={(event) => { setContactName(event.target.value); setReviewed(false); }} placeholder={ar ? "اسم مسؤول المجموعة" : "Group coordinator"} />
      </label>
    </div>
    <div className="space-y-3 px-4 pb-4">
      {rooms.map((room, index) => <article key={room.id} className="rounded-lg border p-3">
        <div className="mb-3 flex items-center justify-between gap-2"><div className="flex items-center gap-2 text-sm font-semibold"><BedDouble className="size-4 text-muted-foreground" />{ar ? "الغرفة المطلوبة" : "Requested room"} {index + 1}</div>
        <button type="button" onClick={() => removeRoom(room.id)} disabled={rooms.length === 1} className="inline-flex min-h-9 items-center gap-1 rounded-md px-2 text-xs text-muted-foreground hover:bg-muted disabled:opacity-40"><Trash2 className="size-3.5" />{ar ? "حذف" : "Remove"}</button></div>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="block text-xs text-muted-foreground sm:col-span-1">{ar ? "نوع الغرفة" : "Room type"}
            <select className="mt-1 h-10 w-full rounded-lg border bg-background px-2 text-sm text-foreground" value={room.roomTypeId} onChange={(event) => updateRoom(room.id, { roomTypeId: event.target.value })}>
              {roomTypes.map((type) => <option key={type.id} value={type.id}>{type.label}</option>)}
            </select>
          </label>
          <label className="block text-xs text-muted-foreground">{ar ? "البالغون" : "Adults"}
            <input type="number" min={1} max={10} className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm text-foreground" value={room.adults} onChange={(event) => updateRoom(room.id, { adults: Number(event.target.value) })} />
          </label>
          <label className="block text-xs text-muted-foreground">{ar ? "الأطفال" : "Children"}
            <input type="number" min={0} max={10} className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm text-foreground" value={room.children} onChange={(event) => updateRoom(room.id, { children: Number(event.target.value) })} />
          </label>
        </div>
        <p className="mt-2 text-[11px] text-muted-foreground">{ar ? "إجمالي النزلاء في الغرفة" : "Guests in this room"}: {room.adults + room.children}</p>
      </article>)}
      <button type="button" onClick={addRoom} className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-dashed px-3 text-sm font-medium hover:bg-muted/40"><Plus className="size-4" />{ar ? "إضافة غرفة للمجموعة" : "Add room to group"}</button>
    </div>
    <div className="mx-4 mb-4 rounded-lg bg-muted/30 p-3">
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs"><span className="flex items-center gap-2 text-muted-foreground"><Users className="size-4" />{ar ? "إجمالي المجموعة" : "Group total"}</span><strong>{rooms.length} {ar ? "غرف" : "rooms"} · {totalGuests} {ar ? "نزلاء" : "guests"}</strong></div>
      <p className="mt-2 text-xs text-muted-foreground">{arrival} → {departure}</p>
      {allocation.ok ? <div className="mt-3 space-y-1.5">{allocation.allocations.map(({ requestIndex, room: assigned }) => <div key={requestIndex} className="flex items-center justify-between gap-2 text-xs"><span>{ar ? "الغرفة المطلوبة" : "Request"} {requestIndex + 1}</span><strong>{assigned.id}</strong></div>)}</div> : <p role="alert" className="mt-3 text-xs text-destructive">{allocation.reason === "unavailable" ? (ar ? "لا يمكن تخصيص كل الغرف المطلوبة من المخزون الجاهز والمتاح." : "The complete group cannot be allocated from ready available inventory.") : allocation.reason === "invalidGuests" ? (ar ? "راجع أعداد النزلاء وسعة كل نوع غرفة." : "Check guest counts and room-type occupancy limits.") : (ar ? "راجع عدد الغرف وتواريخ الإقامة." : "Check the room count and stay dates.")}</p>}
    </div>
    <div className="flex flex-col gap-3 border-t p-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="flex items-start gap-2 text-[11px] leading-5 text-muted-foreground"><ShieldCheck className="mt-0.5 size-4 shrink-0" />{ar ? "هذه معاينة تخصيص فقط. لا تنشئ حجزًا أو Folio أو تحصيلًا ولا تحتفظ بالغرف." : "Allocation preview only. It creates no reservation, folio or payment and does not hold inventory."}</p>
      <button type="button" disabled={!canReview} onClick={() => setReviewed(true)} className="min-h-10 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-40">{ar ? "مراجعة المجموعة" : "Review group"}</button>
    </div>
    {reviewed && canReview && <div role="status" className="border-t bg-muted/20 p-4 text-xs"><p className="font-semibold">{ar ? "المجموعة جاهزة للانتقال إلى خطوة المراجعة" : "Group is ready for the next review step"}</p><p className="mt-1 text-muted-foreground">{groupName} · {contactName} · {rooms.length} {ar ? "غرف" : "rooms"} · {totalGuests} {ar ? "نزلاء" : "guests"}</p></div>}
  </section>;
}
