import { useState } from "react";
import { useFoodBeveragePreview } from "@/providers/food-beverage-preview-provider";
import { Plus, Utensils, ChefHat } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addFnbMenuItem, buildFnbRoomServiceCharge, createFnbOrder, transitionFnbOrder, transitionFnbOrderItem, type FnbOrder, type FnbServiceMode } from "@/services/food-beverage";
import type { FolioRecord } from "@/fixtures/folio-simulation";
import { formatMinorUnits, parseMoneyToMinorUnits } from "@/services/money";

type EligibleStay = { id: string; propertyId: string; guestName: string; roomLabel: string; status: "checkedIn" };
export function FoodBeveragePreview(props: {
  locale: "ar" | "en"; propertyId: string; currency: string; actorId: string; enabled: boolean;
  stays: EligibleStay[]; folios: FolioRecord[]; setFolios: (updater: (items: FolioRecord[]) => FolioRecord[]) => void;
}) {
  const ar = props.locale === "ar";
  const {outlets,setOutlets,menuItems,setMenuItems,orders,setOrders}=useFoodBeveragePreview();
  const [outletName, setOutletName] = useState("");
  const [selectedOutletId, setSelectedOutletId] = useState("");
  const [menuName, setMenuName] = useState("");
  const [menuPrice, setMenuPrice] = useState("");
  const [menuStation, setMenuStation] = useState("");
  const [selectedMenuItemId, setSelectedMenuItemId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [basket,setBasket]=useState<{menuItemId:string;quantity:number}[]>([]);
  const [serviceMode, setServiceMode] = useState<FnbServiceMode>("roomService");
  const [reservationId, setReservationId] = useState("");
  const [tableLabel, setTableLabel] = useState("");
  const [chargeReason, setChargeReason] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [notice, setNotice] = useState("");
  if (!props.enabled) return null;
  const money = (amount: number, currency=props.currency) => formatMinorUnits(amount, currency, props.locale);
  const outlet=outlets.find(item=>item.id===selectedOutletId);
  const currencyMismatch=Boolean(outlet && outlet.currency!==props.currency);
  const addSelection=()=>{const item=menuItems.find(row=>row.id===selectedMenuItemId&&row.outletId===selectedOutletId&&row.available);const qty=Number(quantity);if(!item||currencyMismatch||!Number.isSafeInteger(qty)||qty<1){setNotice(ar?"اختر صنفًا وكمية صحيحة.":"Select an item and valid quantity.");return;}const next=(basket.find(row=>row.menuItemId===item.id)?.quantity??0)+qty;if(!Number.isSafeInteger(next))return;setBasket(rows=>[...rows.filter(row=>row.menuItemId!==item.id),{menuItemId:item.id,quantity:next}]);setQuantity("1");};
  const addOutlet = () => {
    if (!props.actorId || !outletName.trim()) { setNotice(ar ? "اختر حساب موظف نشط واكتب اسم المنفذ." : "Select an active employee and enter an outlet name."); return; }
    if (outlets.some((item) => item.name.trim().toLocaleLowerCase() === outletName.trim().toLocaleLowerCase())) { setNotice(ar ? "اسم المنفذ مكرر." : "Outlet name already exists."); return; }
    const id = "OUT-" + crypto.randomUUID();
    setOutlets((items) => [...items, { id, propertyId: props.propertyId, name: outletName.trim(), status: "open", currency: props.currency }]);
    setSelectedOutletId(id); setOutletName(""); setNotice(ar ? "تم إنشاء منفذ معاينة مفتوح." : "Open preview outlet created.");
  };
  const addMenu = () => {
    const priceMinor = parseMoneyToMinorUnits(menuPrice, props.currency);
    if (!props.actorId || priceMinor === null) { setNotice(ar ? "اختر حساب موظف نشط وأدخل سعرًا صالحًا." : "Select an active employee and enter a valid price."); return; }
    if (!outlet || currencyMismatch || outlet.status!=="open") {setNotice(ar?"اختر منفذًا مفتوحًا بنفس العملة.":"Select an open outlet in the current currency.");return;}
    const id = "MENU-" + crypto.randomUUID();
    const result = addFnbMenuItem({ items: menuItems, item: { id, outletId: selectedOutletId, name: menuName, priceMinor, station: menuStation, available: true } });
    if (typeof result === "string") {
      setNotice(result === "duplicate_menu_item" ? (ar ? "الصنف موجود بالفعل في هذا المنفذ." : "This item already exists in this outlet.") : result === "invalid_menu_item" ? (ar ? "اختر منفذًا واكتب اسم الصنف ومحطة التحضير." : "Select an outlet and enter an item name and preparation station.") : (ar ? "سعر الصنف غير صالح." : "Menu price is invalid."));
      return;
    }
    setMenuItems(result); setMenuName(""); setMenuPrice(""); setMenuStation("");
    setNotice(ar ? "تمت إضافة الصنف إلى قائمة المعاينة." : "Menu item added to preview catalogue.");
  };
  const createOrder = () => {
    const outlet = outlets.find((item) => item.id === selectedOutletId);
    const reservation = props.stays.find((item) => item.id === reservationId);
    const id = "FNB-" + crypto.randomUUID();
    const result = createFnbOrder({
      id, propertyId: props.propertyId, outlet, serviceMode, currency: props.currency, items: menuItems,
      selections: basket.length ? basket : [{ menuItemId: selectedMenuItemId, quantity: Number(quantity) }],
      createdBy: props.actorId, createdAt: new Date().toISOString(),
      ...(serviceMode === "roomService" && reservation ? { reservation } : {}),
      ...(tableLabel.trim() ? { tableLabel } : {}),
    });
    if (typeof result === "string") {
      const messages: Record<string, string> = {
        property_required: ar ? "الفندق غير محدد." : "Property is missing.",
        outlet_required: ar ? "اختر منفذًا تابعًا للفندق الحالي." : "Select an outlet in the current property.",
        outlet_closed: ar ? "المنفذ مغلق." : "Outlet is closed.",
        currency_mismatch: ar ? "عملة الطلب لا تطابق عملة المنفذ." : "Order currency does not match outlet currency.",
        invalid_menu_item: ar ? "اختر صنفًا متاحًا من قائمة المنفذ." : "Choose an available item from this outlet's menu.",
        invalid_quantity: ar ? "الكمية غير صالحة." : "Quantity is invalid.",
        stay_required: ar ? "خدمة الغرف تتطلب إقامة مسجلة بحالة نزيل داخل الفندق." : "Room service requires a registered checked-in stay.",
        actor_required: ar ? "حساب الموظف النشط مطلوب." : "An active employee account is required.",
        invalid_order: ar ? "أضف صنفًا واحدًا على الأقل." : "Add at least one item.",
        amount_out_of_range: ar ? "إجمالي الطلب تجاوز حدود الحساب الآمن." : "Order total exceeded safe calculation limits.",
      };
      setNotice(messages[result] ?? (ar ? "تعذر إنشاء الطلب." : "Unable to create order."));
      return;
    }
    setOrders((items) => [result, ...items]); setQuantity("1"); setTableLabel(""); setBasket([]);
    setNotice(ar ? "تم إنشاء الطلب في المعاينة." : "Preview order created.");
  };
  const changeOrder = (order: FnbOrder, to: "accepted" | "preparing" | "served" | "cancelled") => {
    const result = transitionFnbOrder({ order, to, actorId: props.actorId, at: new Date().toISOString(), ...(to === "cancelled" ? { reason: cancelReason } : {}) });
    if (typeof result === "string") { setNotice(result === "reason_required" ? (ar ? "سبب الإلغاء مطلوب." : "Cancellation reason is required.") : (ar ? "انتقال حالة الطلب غير مسموح." : "Order transition is not allowed.")); return; }
    setOrders((items) => items.map((item) => item.id === order.id ? result : item));
    setCancelReason(""); setNotice(ar ? "تم تحديث حالة الطلب." : "Order status updated.");
  };
  const changeItem = (order: FnbOrder, itemId: string, to: "preparing" | "ready") => {
    const result = transitionFnbOrderItem({ order, itemId, to, actorId: props.actorId, at: new Date().toISOString() });
    if (typeof result === "string") { setNotice(ar ? "تعذر تحديث حالة الصنف." : "Unable to update item status."); return; }
    setOrders((items) => items.map((item) => item.id === order.id ? result : item));
  };
  const postRoomService = (order: FnbOrder) => {
    if (!props.stays.some(stay=>stay.id===order.reservationId&&stay.propertyId===props.propertyId)||order.currency!==props.currency){setNotice(ar?"الإقامة أو العملة غير مؤهلة للترحيل.":"Stay or currency is no longer eligible for posting.");return;}
    const folio = props.folios.find((item) => item.propertyId === props.propertyId && item.reservationId === order.reservationId);
    const result = buildFnbRoomServiceCharge({ order, folio, actorId: props.actorId, at: new Date().toISOString(), reason: chargeReason });
    if (typeof result === "string") {
      const messages: Record<string, string> = {
        room_service_only: ar ? "الطلب ليس خدمة غرف." : "This is not a room-service order.",
        order_not_served: ar ? "يجب تقديم الطلب أولًا." : "The order must be served first.",
        actor_required: ar ? "حساب الموظف النشط مطلوب." : "An active employee account is required.",
        reason_required: ar ? "سبب الترحيل مطلوب." : "A posting reason is required.",
        folio_missing: ar ? "لا يوجد ملف مالي مطابق للنزيل والإقامة والعملة." : "No folio matches the guest, stay and currency.",
        duplicate_charge: ar ? "تم ترحيل الطلب إلى الملف المالي بالفعل." : "This order has already been charged to the folio.",
        amount_out_of_range: ar ? "قيمة الطلب غير صالحة." : "Order amount is invalid.",
      };
      setNotice(messages[result] ?? (ar ? "تعذر ترحيل الطلب." : "Unable to post order."));
      return;
    }
    props.setFolios((items) => items.map((item) => item.id === result.folio.id ? result.folio : item));
    const billed = transitionFnbOrder({ order, to: "billed", actorId: props.actorId, at: new Date().toISOString() });
    if (typeof billed !== "string") setOrders((items) => items.map((item) => item.id === order.id ? billed : item));
    setChargeReason(""); setNotice(ar ? "أُضيفت تكلفة الطلب إلى ملف النزيل في المعاينة فقط؛ لا يعني ذلك تحصيل الدفع." : "The order charge was added to the guest folio preview only; this does not mean payment was collected.");
  };
  const statusLabel = (status: FnbOrder["status"]) => ({
    draft: ar ? "مسودة" : "Draft", accepted: ar ? "مقبول" : "Accepted", preparing: ar ? "قيد التحضير" : "Preparing",
    ready: ar ? "جاهز" : "Ready", served: ar ? "تم التقديم" : "Served", billed: ar ? "أضيف للفاتورة" : "Billed to folio", cancelled: ar ? "ملغي" : "Cancelled",
  })[status];
  return <section data-testid="fnb-workspace" className="space-y-4 rounded-xl border bg-card p-4">
    <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="flex items-center gap-2 text-sm font-semibold"><Utensils className="size-4"/>{ar ? "الأغذية والمشروبات" : "Food & Beverage"}</h2><p className="mt-1 text-xs text-muted-foreground">{ar ? "منافذ وقوائم وطلبات ومحطة تحضير وربط خدمة الغرف." : "Outlets, menus, orders, preparation stations and room-service folio linkage."}</p></div><Badge variant="outline">{ar ? "معاينة محلية" : "Local preview"}</Badge></div>
    <p className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-muted-foreground">{ar ? "لا يوجد خصم مخزون أو وصفات أو ضرائب أو رسوم خدمة أو تحصيل دفع أو تكامل طابعة/KDS فعلي. أسعار الأصناف تُدخل يدويًا ولا تُخترع." : "No stock depletion, recipes, taxes, service charges, payment collection or live printer/KDS integration is active. Menu prices are entered explicitly, not invented."}</p>
    {!props.actorId && <p role="status" className="rounded-lg border p-3 text-xs">{ar ? "اختر حساب موظف نشط في مساحة عملي قبل تنفيذ عمليات المنفذ." : "Select an active employee identity in My Work before outlet operations."}</p>}
    <div className="grid gap-3 lg:grid-cols-2">
      <div className="space-y-2 rounded-lg border p-3"><h3 className="text-sm font-medium">{ar ? "إعداد المنفذ" : "Outlet setup"}</h3><Input value={outletName} onChange={(event) => setOutletName(event.target.value)} placeholder={ar ? "اسم المطعم أو المقهى" : "Restaurant or café name"}/><Button size="sm" disabled={!props.actorId || !outletName.trim()} onClick={addOutlet}><Plus className="me-1 size-4"/>{ar ? "إضافة منفذ" : "Add outlet"}</Button></div>
      <div className="space-y-2 rounded-lg border p-3"><h3 className="text-sm font-medium">{ar ? "إضافة صنف للقائمة" : "Add menu item"}</h3><select aria-label={ar?"منفذ القائمة":"Menu outlet"} className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={selectedOutletId} onChange={(event) => {setSelectedOutletId(event.target.value);setSelectedMenuItemId("");setBasket([]);}}><option value="">{ar ? "اختر المنفذ" : "Select outlet"}</option>{outlets.map((outlet) => <option key={outlet.id} value={outlet.id}>{outlet.name}</option>)}</select><div className="grid grid-cols-2 gap-2"><Input value={menuName} onChange={(event) => setMenuName(event.target.value)} placeholder={ar ? "اسم الصنف" : "Item name"}/><Input value={menuStation} onChange={(event) => setMenuStation(event.target.value)} placeholder={ar ? "محطة التحضير" : "Kitchen station"}/></div><Input inputMode="decimal" value={menuPrice} onChange={(event) => setMenuPrice(event.target.value)} placeholder={ar ? "السعر" : "Price"}/><Button size="sm" disabled={!props.actorId || !selectedOutletId || !menuName.trim() || !menuStation.trim() || !menuPrice.trim()} onClick={addMenu}>{ar ? "إضافة الصنف" : "Add item"}</Button></div>
    </div>
    {menuItems.length > 0 && <div className="space-y-2"><h3 className="text-sm font-medium">{ar ? "القائمة" : "Menu"}</h3>{menuItems.map((item) => <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-2 text-xs"><span>{item.name} · {item.station} · {money(item.priceMinor,outlets.find(row=>row.id===item.outletId)?.currency??props.currency)}</span><Badge variant="outline">{outlets.find((outlet) => outlet.id === item.outletId)?.name}</Badge></div>)}</div>}
    <div className="space-y-2 rounded-lg border p-3"><h3 className="text-sm font-medium">{ar ? "إنشاء طلب" : "Create order"}</h3><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4"><select aria-label={ar?"منفذ الطلب":"Order outlet"} className="h-10 rounded-md border bg-background px-3 text-sm" value={selectedOutletId} onChange={(event) => {setSelectedOutletId(event.target.value);setSelectedMenuItemId("");setBasket([]);}}><option value="">{ar ? "المنفذ" : "Outlet"}</option>{outlets.map((outlet) => <option key={outlet.id} value={outlet.id}>{outlet.name}</option>)}</select><select aria-label={ar?"نوع الخدمة":"Service mode"} className="h-10 rounded-md border bg-background px-3 text-sm" value={serviceMode} onChange={(event) => setServiceMode(event.target.value as FnbServiceMode)}><option value="roomService">{ar ? "خدمة غرف" : "Room service"}</option><option value="dineIn">{ar ? "داخل المطعم" : "Dine-in"}</option><option value="takeaway">{ar ? "استلام خارجي" : "Takeaway"}</option></select><select aria-label={ar?"صنف الطلب":"Order menu item"} className="h-10 rounded-md border bg-background px-3 text-sm" value={selectedMenuItemId} onChange={(event) => setSelectedMenuItemId(event.target.value)}><option value="">{ar ? "الصنف" : "Menu item"}</option>{menuItems.filter((item) => item.outletId === selectedOutletId && item.available).map((item) => <option key={item.id} value={item.id}>{item.name} · {money(item.priceMinor)}</option>)}</select><Input inputMode="numeric" value={quantity} onChange={(event) => setQuantity(event.target.value)} placeholder={ar ? "الكمية" : "Quantity"}/></div>{serviceMode === "roomService" ? <select className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={reservationId} onChange={(event) => setReservationId(event.target.value)}><option value="">{ar ? "اختر نزيلًا داخل الفندق" : "Select checked-in guest"}</option>{props.stays.map((stay) => <option key={stay.id} value={stay.id}>{stay.guestName} · {stay.roomLabel} · {stay.id}</option>)}</select> : <Input value={tableLabel} onChange={(event) => setTableLabel(event.target.value)} placeholder={ar ? "رقم الطاولة أو منطقة الخدمة (اختياري)" : "Table or service area (optional)"}/>}{currencyMismatch&&<p role="alert" className="text-xs text-destructive">{ar?"عملة المنفذ مختلفة؛ لا يوجد تحويل تلقائي.":"Outlet currency differs; no automatic conversion."}</p>}<Button size="sm" variant="outline" disabled={!props.actorId||!selectedMenuItemId||currencyMismatch} onClick={addSelection}>{ar?"إضافة للطلب":"Add to order"}</Button>{basket.length>0&&<div className="space-y-1">{basket.map(row=><div key={row.menuItemId} className="flex justify-between gap-2 rounded border p-2 text-xs"><span>{menuItems.find(item=>item.id===row.menuItemId)?.name} × {row.quantity}</span><Button size="sm" variant="ghost" onClick={()=>setBasket(items=>items.filter(item=>item.menuItemId!==row.menuItemId))}>{ar?"حذف":"Remove"}</Button></div>)}</div>}<Button size="sm" disabled={!props.actorId || !selectedOutletId || currencyMismatch || (!basket.length&&(!selectedMenuItemId || !quantity.trim())) || (serviceMode === "roomService" && !reservationId)} onClick={createOrder}>{ar ? "إنشاء الطلب" : "Create order"}</Button></div>
    <div className="space-y-2"><h3 className="text-sm font-medium">{ar ? "الطلبات ومحطة التحضير" : "Orders & kitchen queue"}</h3>{orders.length === 0 ? <p className="rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground">{ar ? "لا توجد طلبات في الجلسة." : "No orders in this session."}</p> : orders.map((order) => <article data-testid="fnb-order" key={order.id} className="space-y-2 rounded-lg border p-3"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-sm font-semibold">{order.id} · {order.guestName ?? order.tableLabel ?? order.serviceMode}</p><p className="text-xs text-muted-foreground">{order.roomLabel ? (ar ? "غرفة " : "Room ") + order.roomLabel : order.serviceMode} · {money(order.items.reduce((sum, item) => sum + item.quantity * item.unitPriceMinor, 0),order.currency)}</p></div><Badge variant="outline">{statusLabel(order.status)}</Badge></div>{order.items.map((item) => <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-muted/40 p-2 text-xs"><span>{item.name} × {item.quantity} · {item.station} · {item.status}</span><div className="flex gap-1">{item.status === "queued" && ["accepted","preparing"].includes(order.status) && <Button size="sm" variant="outline" disabled={!props.actorId} onClick={() => changeItem(order, item.id, "preparing")}>{ar ? "بدء" : "Start"}</Button>}{item.status === "preparing" && ["accepted","preparing"].includes(order.status) && <Button size="sm" variant="outline" disabled={!props.actorId} onClick={() => changeItem(order, item.id, "ready")}>{ar ? "جاهز" : "Ready"}</Button>}</div></div>)}<div className="flex flex-wrap gap-2">{order.status === "draft" && <Button size="sm" disabled={!props.actorId} onClick={() => changeOrder(order, "accepted")}>{ar ? "قبول" : "Accept"}</Button>}{order.status === "accepted" && <Button size="sm" disabled={!props.actorId} onClick={() => changeOrder(order, "preparing")}>{ar ? "بدء التحضير" : "Start preparation"}</Button>}{order.status === "ready" && <Button size="sm" disabled={!props.actorId} onClick={() => changeOrder(order, "served")}>{ar ? "تأكيد التقديم" : "Mark served"}</Button>}{order.status === "served" && order.serviceMode === "roomService" && <div className="flex flex-wrap gap-2"><Input value={chargeReason} onChange={(event) => setChargeReason(event.target.value)} placeholder={ar ? "سبب إضافة الطلب للفاتورة" : "Reason for folio posting"}/><Button size="sm" onClick={() => postRoomService(order)} disabled={!chargeReason.trim() || !props.actorId}>{ar ? "إضافة للفاتورة" : "Post to folio"}</Button></div>}{["draft", "accepted", "preparing"].includes(order.status) && <><Input value={cancelReason} onChange={(event) => setCancelReason(event.target.value)} placeholder={ar ? "سبب الإلغاء" : "Cancellation reason"}/><Button size="sm" variant="destructive" disabled={!props.actorId} onClick={() => changeOrder(order, "cancelled")}>{ar ? "إلغاء" : "Cancel"}</Button></>}</div></article>)}</div>
    {notice && <p role="status" className="rounded-lg border bg-muted/50 p-3 text-xs">{notice}</p>}
  </section>;
}
