import { useInventoryPortfolioPreview } from "@/providers/inventory-portfolio-preview-provider";
import { useMemo, useState, type ReactNode } from "react";
import { AlertTriangle, ArrowDownToLine, ArrowUpFromLine, Boxes, Package, ShieldCheck, Warehouse } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { CentralInventoryPage } from "@/components/property/central-inventory-page";
import { PermissionDenied } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";
import { useStaffWorkPreview } from "@/providers/staff-work-preview-provider";
import { createInventoryItem, createInventorySubStore, createInventoryPreview, replacePropertyInventory, inspectQuarantinedStock, availableQuantity, postInventoryMovement, createDepartmentIssueRequest, reviewDepartmentIssueRequest, fulfillDepartmentIssueRequest, createInventoryTransfer, reviewInventoryTransfer, dispatchInventoryTransfer, receiveInventoryTransfer, submitInventoryStockCount, reviewInventoryStockCount, postApprovedInventoryStockCountAdjustment, type InventoryPreviewState } from "@/services/inventory-preview";

const MANAGER_ROLES = ["platformSuperAdmin", "companyOwner", "headOfficeAdmin", "operationsDirector", "propertyManager", "inventoryManager"];

export function InventoryPage() {
  const { locale } = usePreferences();
  const { workspace, previewRole, canAccess, propertyId, properties } = useWorkspace();
  const { staff, activeEmployeeId } = useStaffWorkPreview();
  const ar = locale === "ar";
  const { portfolio, setPortfolio } = useInventoryPortfolioPreview();
  const scopedInventory = portfolio.nodes.find((node) => node.id === propertyId && node.type === "property_warehouse")?.inventory;
  const state = scopedInventory ?? createInventoryPreview(propertyId);
  const setPropertyInventory = (next: InventoryPreviewState) => setPortfolio((current) => replacePropertyInventory(current, propertyId, next) ?? current);
  const [movementType, setMovementType] = useState<"receipt" | "issue" | "return">("receipt");
  const [itemId, setItemId] = useState("ITM-HSK-002");
  const [unitCode, setUnitCode] = useState("litre");
  const [locationId, setLocationId] = useState("LOC-MAIN");
  const [quantity, setQuantity] = useState("1");
  const [reason, setReason] = useState("");
  const [notice, setNotice] = useState("");
  const [newSku, setNewSku] = useState("");
  const [newNameAr, setNewNameAr] = useState("");
  const [newNameEn, setNewNameEn] = useState("");
  const [newCategory, setNewCategory] = useState("general");
  const [newBaseUnit, setNewBaseUnit] = useState("piece");
  const [newBaseUnitAr, setNewBaseUnitAr] = useState("قطعة");
  const [newBaseUnitEn, setNewBaseUnitEn] = useState("Piece");
  const [newAltCode, setNewAltCode] = useState("");
  const [newAltNameAr, setNewAltNameAr] = useState("");
  const [newAltNameEn, setNewAltNameEn] = useState("");
  const [newAltFactor, setNewAltFactor] = useState("1");
  const [newLocationAr, setNewLocationAr] = useState("");
  const [newLocationEn, setNewLocationEn] = useState("");
  const [newLocationParent, setNewLocationParent] = useState("LOC-MAIN");
  const [inspectionQuantity, setInspectionQuantity] = useState("1");
  const [inspectionReason, setInspectionReason] = useState("");
  const [inspectionDisposition, setInspectionDisposition] = useState<"release" | "mark_damaged">("release");
  const [requestDepartment, setRequestDepartment] = useState("housekeeping");
  const [requestQuantity, setRequestQuantity] = useState("1");
  const [requestPurpose, setRequestPurpose] = useState("");
  const [transferSource, setTransferSource] = useState("LOC-MAIN");
  const [transferDestination, setTransferDestination] = useState("LOC-HK");
  const [transferQuantity, setTransferQuantity] = useState("1");
  const [transferPurpose, setTransferPurpose] = useState("");
  const [transferReviewNotes, setTransferReviewNotes] = useState<Record<string, string>>({});
  const [receiveTransferId, setReceiveTransferId] = useState("");
  const [receiveAccepted, setReceiveAccepted] = useState("1");
  const [receiveDamaged, setReceiveDamaged] = useState("0");
  const [receiveMissing, setReceiveMissing] = useState("0");
  const [receiveDiscrepancyReason, setReceiveDiscrepancyReason] = useState("");
  const [countedQuantity, setCountedQuantity] = useState("0");
  const [countReason, setCountReason] = useState("");
  const [blindCount, setBlindCount] = useState(true);
  const [recountOfCountId, setRecountOfCountId] = useState<string | undefined>();


  const actor = staff.find((employee) =>
    employee.employeeId === activeEmployeeId &&
    employee.propertyId === propertyId &&
    employee.employmentStatus === "active" &&
    employee.accountStatus === "active"
  );
  const manager = MANAGER_ROLES.includes(previewRole);
  const portfolioActor = staff.find((employee) =>
    employee.employeeId === activeEmployeeId &&
    properties.some((property) => property.id === employee.propertyId) &&
    employee.employmentStatus === "active" &&
    employee.accountStatus === "active"
  );
  const allowed = canAccess("inventory");
  const items = state.items;
  const locations = state.locations;
  const selectedItem = items.find((item) => item.id === itemId);
  const itemName = (id: string) => {
    const item = items.find((candidate) => candidate.id === id);
    return item ? item.name[ar ? "ar" : "en"] : id;
  };
  const locationName = (id: string) => {
    const location = locations.find((candidate) => candidate.id === id);
    return location ? location.name[ar ? "ar" : "en"] : id;
  };
  const balances = useMemo(() => state.balances.map((balance) => ({
    ...balance,
    item: items.find((item) => item.id === balance.itemId),
    location: locations.find((location) => location.id === balance.locationId),
    available: availableQuantity(balance),
  })), [state.balances, items, locations]);
  const movementCount = state.movements.length;
  const stockCountMetrics = {
    pendingReview: state.stockCounts.filter((count) => count.status === "submitted").length,
    pendingAdjustment: state.stockCounts.filter((count) => count.status === "approved" && count.variance !== 0).length,
    adjusted: state.stockCounts.filter((count) => count.status === "adjusted").length,
    rejected: state.stockCounts.filter((count) => count.status === "rejected").length,
    stale: state.stockCounts.filter((count) => count.status === "stale").length,
  };
  const varianceRegister = [...state.stockCounts]
    .filter((count) => count.variance !== 0)
    .sort((a, b) => b.countedAt.localeCompare(a.countedAt));

  if (!allowed) return <div className="panel p-6"><PermissionDenied /></div>;
  if (workspace !== "property") return <CentralInventoryPage properties={properties} actorEmployeeId={portfolioActor?.employeeId} actorRole={previewRole} />;
  if (!scopedInventory) return <div className="panel p-6 text-sm">{ar ? "لا يوجد مخزون مرتبط بالعقار الحالي." : "No inventory linked to the current property."}</div>;

  const submitMovement = () => {
    if (!manager || !actor) {
      setNotice(ar ? "يلزم اختيار موظف نشط ومصرّح به في العقار الحالي." : "Select an active, authorized employee in the current property.");
      return;
    }
    const parsedQuantity = Number(quantity);
    const result = postInventoryMovement(state, {
      type: movementType,
      itemId,
      locationId,
      quantity: parsedQuantity,
      unitCode,
      actorEmployeeId: actor.employeeId,
      reason,
    });
    if (!result.ok) {
      const errors: Record<string, { ar: string; en: string }> = {
        invalid_quantity: { ar: "الكمية لازم تكون رقمًا موجبًا وصالحًا.", en: "Quantity must be a valid positive number." },
        invalid_unit: { ar: "وحدة القياس غير معتمدة لهذا الصنف.", en: "Unit is not configured for this item." },
        invalid_conversion: { ar: "معامل تحويل الوحدة غير صالح؛ راجع إعدادات الصنف.", en: "Invalid unit conversion factor; review the item configuration." },
        missing_reason: { ar: "اكتب سبب الحركة.", en: "Enter a movement reason." },
        missing_actor: { ar: "هوية الموظف غير متاحة.", en: "Employee identity is unavailable." },
        unknown_item: { ar: "الصنف غير موجود.", en: "Item not found." },
        unknown_location: { ar: "موقع التخزين غير موجود.", en: "Storage location not found." },
        scope_mismatch: { ar: "الصنف أو الموقع خارج نطاق العقار.", en: "Item or location is outside this property's scope." },
        missing_balance: { ar: "لا يوجد رصيد لهذا الصنف في الموقع المحدد.", en: "No balance exists for this item at the selected location." },
        insufficient_stock: { ar: "الرصيد المتاح لا يكفي بعد استبعاد المحجوز والتالف والمعزول.", en: "Available stock is insufficient after reservations, damaged and quarantined quantities." },
      };
      setNotice(errors[result.error]?.[ar ? "ar" : "en"] ?? (ar ? "تعذر تسجيل الحركة." : "Unable to post movement."));
      return;
    }
    setPropertyInventory(result.state);
    setReason("");
    setQuantity("1");
    setNotice(ar ? "تم تسجيل الحركة في المعاينة المحلية فقط." : "Movement recorded in local preview only.");
  };

  const submitCatalogueItem = () => {
    if (!manager || !actor) {
      setNotice(ar ? "يلزم اختيار موظف نشط ومصرّح به في العقار الحالي." : "Select an active, authorized employee in the current property.");
      return;
    }
    const result = createInventoryItem(state, {
      sku: newSku,
      name: { ar: newNameAr, en: newNameEn },
      category: newCategory,
      baseUnit: newBaseUnit,
      baseUnitName: { ar: newBaseUnitAr, en: newBaseUnitEn },
      ...(newAltCode.trim() ? { alternateUnit: { code: newAltCode, name: { ar: newAltNameAr, en: newAltNameEn }, toBaseFactor: Number(newAltFactor) } } : {}),
    });
    if (!result.ok) {
      const errors: Record<string, { ar: string; en: string }> = {
        missing_name: { ar: "أدخل اسم الصنف بالعربية والإنجليزية.", en: "Enter the item name in Arabic and English." },
        invalid_sku: { ar: "كود الصنف غير صالح؛ استخدم حروفًا وأرقامًا وشرطة أو نقطة.", en: "Invalid SKU; use letters, numbers, hyphens or periods." },
        duplicate_sku: { ar: "كود الصنف مستخدم بالفعل.", en: "This SKU is already in use." },
        invalid_category: { ar: "رمز التصنيف غير صالح.", en: "Invalid category code." },
        invalid_base_unit: { ar: "أدخل رمز واسم وحدة أساسية صالحين باللغتين.", en: "Enter a valid base unit code and bilingual names." },
        invalid_unit: { ar: "بيانات وحدة التعبئة البديلة غير مكتملة أو غير صالحة.", en: "Alternate unit details are incomplete or invalid." },
        duplicate_unit: { ar: "وحدة التعبئة البديلة يجب أن تختلف عن الوحدة الأساسية.", en: "Alternate unit must differ from the base unit." },
        invalid_conversion: { ar: "معامل التحويل يجب أن يكون رقمًا موجبًا وصالحًا.", en: "Conversion factor must be a valid positive number." },
      };
      setNotice(errors[result.error]?.[ar ? "ar" : "en"] ?? (ar ? "تعذر إنشاء الصنف." : "Unable to create item."));
      return;
    }
    setPropertyInventory(result.state);
    setItemId(result.item.id);
    setUnitCode(result.item.baseUnit);
    setNewSku("");
    setNewNameAr("");
    setNewNameEn("");
    setNewAltCode("");
    setNewAltNameAr("");
    setNewAltNameEn("");
    setNewAltFactor("1");
    setNotice(ar ? "تمت إضافة الصنف إلى كتالوج المعاينة المحلية دون إنشاء رصيد." : "Item added to the local preview catalogue without creating a stock balance.");
  };

  const submitSubStore = () => {
    if (!manager || !actor) {
      setNotice(ar ? "يلزم اختيار موظف نشط ومصرّح به في العقار الحالي." : "Select an active, authorized employee in the current property.");
      return;
    }
    const result = createInventorySubStore(state, {
      name: { ar: newLocationAr, en: newLocationEn },
      parentId: newLocationParent,
    });
    if (!result.ok) {
      const errors: Record<string, { ar: string; en: string }> = {
        missing_location_name: { ar: "أدخل اسم موقع التخزين بالعربية والإنجليزية.", en: "Enter the storage location name in Arabic and English." },
        duplicate_location_name: { ar: "اسم موقع التخزين مستخدم بالفعل.", en: "A storage location with this name already exists." },
        unknown_parent: { ar: "المخزن الرئيسي المحدد غير موجود.", en: "Selected parent warehouse was not found." },
        invalid_location_parent: { ar: "المخزن الفرعي يجب أن يتبع مخزنًا رئيسيًا داخل العقار الحالي.", en: "A sub-store must belong to a property warehouse in the current property." },
      };
      setNotice(errors[result.error]?.[ar ? "ar" : "en"] ?? (ar ? "تعذر إنشاء موقع التخزين." : "Unable to create storage location."));
      return;
    }
    setPropertyInventory(result.state);
    setNewLocationAr("");
    setNewLocationEn("");
    setNotice(ar ? "تمت إضافة المخزن الفرعي إلى المعاينة المحلية." : "Sub-store added to the local preview.");
  };

  const submitDepartmentRequest = () => {
    if (!actor) {
      setNotice(ar ? "يلزم تحديد موظف نشط لتقديم الطلب." : "An active employee is required to submit a request.");
      return;
    }
    const result = createDepartmentIssueRequest(state, {
      department: requestDepartment,
      itemId,
      locationId,
      quantity: Number(requestQuantity),
      unitCode,
      requesterEmployeeId: actor.employeeId,
      purpose: requestPurpose,
    });
    if (!result.ok) {
      const errors: Record<string, { ar: string; en: string }> = {
        invalid_quantity: { ar: "الكمية غير صالحة.", en: "Invalid quantity." },
        missing_department: { ar: "حدد القسم الطالب.", en: "Select the requesting department." },
        missing_purpose: { ar: "اكتب الغرض من الطلب.", en: "Enter the request purpose." },
        missing_actor: { ar: "هوية الموظف غير متاحة.", en: "Employee identity is unavailable." },
        unknown_item: { ar: "الصنف غير موجود.", en: "Item not found." },
        unknown_location: { ar: "موقع التخزين غير موجود.", en: "Storage location not found." },
        scope_mismatch: { ar: "الصنف أو الموقع خارج نطاق العقار.", en: "Item or location is outside this property." },
        invalid_unit: { ar: "وحدة القياس غير صالحة.", en: "Invalid unit." },
        invalid_conversion: { ar: "معامل التحويل غير صالح.", en: "Invalid unit conversion." },
      };
      setNotice(errors[result.error]?.[ar ? "ar" : "en"] ?? (ar ? "تعذر إنشاء الطلب." : "Unable to create request."));
      return;
    }
    setPropertyInventory(result.state);
    setRequestQuantity("1");
    setRequestPurpose("");
    setNotice(ar ? "تم إنشاء طلب الصرف وهو في انتظار مراجعة مدير المخزون. لم يتغير الرصيد." : "Issue request created and awaiting inventory-manager review. Stock balances are unchanged.");
  };

  const reviewDepartmentRequest = (requestId: string, decision: "approve" | "reject") => {
    if (!manager || !actor) {
      setNotice(ar ? "يلزم مدير مخزون بهوية موظف نشطة للمراجعة." : "An active inventory manager identity is required to review requests.");
      return;
    }
    const result = reviewDepartmentIssueRequest(state, {
      requestId, actorEmployeeId: actor.employeeId, actorRole: previewRole, decision,
    });
    if (!result.ok) {
      const messages: Record<string, { ar: string; en: string }> = {
        self_approval: { ar: "لا يمكن لمقدم الطلب اعتماد طلبه بنفسه.", en: "The requester cannot approve their own request." },
        unauthorized_approver: { ar: "الدور الحالي غير مخول لمراجعة طلبات الصرف.", en: "Current role cannot review issue requests." },
        invalid_status: { ar: "الطلب لم يعد في انتظار المراجعة.", en: "Request is no longer awaiting review." },
        request_not_found: { ar: "الطلب غير موجود.", en: "Request not found." },
        missing_actor: { ar: "هوية الموظف غير متاحة.", en: "Employee identity is unavailable." },
        scope_mismatch: { ar: "الطلب خارج نطاق العقار.", en: "Request is outside this property." },
      };
      setNotice(messages[result.error]?.[ar ? "ar" : "en"] ?? (ar ? "تعذرت مراجعة الطلب." : "Unable to review request."));
      return;
    }
    setPropertyInventory(result.state);
    setNotice(ar ? (decision === "approve" ? "تمت الموافقة؛ الصرف الفعلي لم يحدث بعد." : "تم رفض طلب الصرف.") : (decision === "approve" ? "Request approved; no stock has been issued yet." : "Issue request rejected."));
  };

  const fulfillDepartmentRequest = (requestId: string) => {
    if (!manager || !actor) {
      setNotice(ar ? "يلزم موظف مخزن نشط ومصرح له لتنفيذ الصرف." : "An active authorized store employee is required to fulfill the issue.");
      return;
    }
    const result = fulfillDepartmentIssueRequest(state, { requestId, issuerEmployeeId: actor.employeeId });
    if (!result.ok) {
      const messages: Record<string, { ar: string; en: string }> = {
        invalid_status: { ar: "لا يمكن تنفيذ إلا الطلبات المعتمدة.", en: "Only approved requests can be fulfilled." },
        self_fulfillment: { ar: "لا يمكن لمقدم الطلب تسليم الصنف لنفسه.", en: "The requester cannot issue the stock for their own request." },
        approver_must_differ: { ar: "يجب أن يختلف أمين المخزن عن الموظف الذي اعتمد الطلب.", en: "The issuer must differ from the approver." },
        insufficient_stock: { ar: "الرصيد المتاح لم يعد كافيًا لتنفيذ الطلب.", en: "Available stock is no longer sufficient to fulfill this request." },
        missing_balance: { ar: "لا يوجد رصيد للصنف في موقع الصرف.", en: "No stock balance exists at the issuing location." },
        request_not_found: { ar: "الطلب غير موجود.", en: "Request not found." },
        missing_actor: { ar: "هوية الموظف غير متاحة.", en: "Employee identity is unavailable." },
        scope_mismatch: { ar: "الطلب خارج نطاق العقار.", en: "Request is outside this property." },
      };
      setNotice(messages[result.error]?.[ar ? "ar" : "en"] ?? (ar ? "تعذر تنفيذ الصرف." : "Unable to fulfill request."));
      return;
    }
    setPropertyInventory(result.state);
    setNotice(ar ? `تم صرف الطلب ${requestId} وتسجيل الحركة ${result.request.movementId} باسم أمين المخزن.` : `Request ${requestId} fulfilled; movement ${result.request.movementId} recorded under the issuing employee.`);
  };


  const submitTransferRequest = () => {
    if (!actor) {
      setNotice(ar ? "يلزم موظف نشط لتقديم طلب التحويل." : "An active employee is required to request a transfer.");
      return;
    }
    const result = createInventoryTransfer(state, {
      itemId, sourceLocationId: transferSource, destinationLocationId: transferDestination,
      quantity: Number(transferQuantity), unitCode, requesterEmployeeId: actor.employeeId,
      purpose: transferPurpose,
    });
    if (!result.ok) {
      const errors: Record<string, { ar: string; en: string }> = {
        invalid_quantity: { ar: "كمية التحويل غير صالحة.", en: "Invalid transfer quantity." },
        missing_reason: { ar: "اكتب سبب التحويل.", en: "Enter a transfer purpose." },
        missing_actor: { ar: "هوية الموظف غير متاحة.", en: "Employee identity is unavailable." },
        unknown_item: { ar: "الصنف غير موجود.", en: "Item not found." },
        unknown_location: { ar: "موقع التخزين غير موجود.", en: "Storage location not found." },
        scope_mismatch: { ar: "المخازن يجب أن تكون داخل العقار الحالي.", en: "Both stores must belong to the current property." },
        same_location: { ar: "اختر مخزنين مختلفين.", en: "Choose two different stores." },
        invalid_unit: { ar: "وحدة القياس غير صالحة.", en: "Invalid unit." },
        invalid_conversion: { ar: "معامل تحويل الوحدة غير صالح.", en: "Invalid unit conversion." },
        missing_balance: { ar: "لا يوجد رصيد للصنف في مخزن المصدر.", en: "No source balance exists for this item." },
        insufficient_stock: { ar: "الرصيد المتاح في مخزن المصدر غير كافٍ.", en: "Insufficient available stock at the source store." },
      };
      setNotice(errors[result.error]?.[ar ? "ar" : "en"] ?? (ar ? "تعذر إنشاء طلب التحويل." : "Unable to create transfer request."));
      return;
    }
    setPropertyInventory(result.state);
    setTransferQuantity("1");
    setTransferPurpose("");
    setNotice(ar ? "تم إنشاء طلب التحويل دون تغيير الأرصدة. ينتظر اعتماد مدير المخزون." : "Transfer request created without changing balances. Awaiting inventory-manager approval.");
  };

  const reviewTransfer = (transferId: string, decision: "approve" | "reject") => {
    if (!manager || !actor) {
      setNotice(ar ? "يلزم مدير مخزون بهوية نشطة لمراجعة التحويل." : "An active inventory manager identity is required to review transfers.");
      return;
    }
    const result = reviewInventoryTransfer(state, { transferId, actorEmployeeId: actor.employeeId, actorRole: previewRole, decision, note: transferReviewNotes[transferId] ?? "" });
    if (!result.ok) {
      const messages: Record<string, { ar: string; en: string }> = {
        missing_actor: { ar: "هوية الموظف غير متاحة.", en: "Employee identity is unavailable." },
        unauthorized_approver: { ar: "الدور الحالي غير مخول لاعتماد التحويل.", en: "Current role cannot approve transfers." },
        transfer_not_found: { ar: "طلب التحويل غير موجود.", en: "Transfer request not found." },
        scope_mismatch: { ar: "التحويل خارج نطاق العقار.", en: "Transfer is outside this property." },
        invalid_status: { ar: "حالة الطلب لا تسمح بالمراجعة.", en: "Transfer is not awaiting review." },
        self_approval: { ar: "لا يمكن لمقدم الطلب اعتماد تحويله.", en: "The requester cannot approve their own transfer." },
        missing_review_reason: { ar: "اكتب سبب الرفض قبل تسجيل القرار.", en: "Enter a rejection reason before recording the decision." },
      };
      setNotice(messages[result.error]?.[ar ? "ar" : "en"] ?? (ar ? "تعذرت مراجعة التحويل." : "Unable to review transfer."));
      return;
    }
    setPropertyInventory(result.state);
    setTransferReviewNotes((current) => { const next = { ...current }; delete next[transferId]; return next; });
    setNotice(ar ? (decision === "approve" ? "تم اعتماد التحويل؛ لم يتم خصم المخزون بعد." : "تم رفض التحويل مع حفظ السبب.") : (decision === "approve" ? "Transfer approved; stock has not been dispatched yet." : "Transfer rejected with the reason recorded."));
  };

  const selectReceiveTransfer = (transferId: string) => {
    if (receiveTransferId !== transferId) {
      setReceiveTransferId(transferId);
      setReceiveAccepted("0");
      setReceiveDamaged("0");
      setReceiveMissing("0");
      setReceiveDiscrepancyReason("");
    }
  };

  const dispatchTransfer = (transferId: string) => {
    if (!manager || !actor) {
      setNotice(ar ? "يلزم موظف مخزن نشط ومصرح له للإرسال." : "An active authorized store employee is required to dispatch.");
      return;
    }
    const result = dispatchInventoryTransfer(state, { transferId, dispatcherEmployeeId: actor.employeeId });
    if (!result.ok) {
      const messages: Record<string, { ar: string; en: string }> = {
        missing_actor: { ar: "هوية الموظف غير متاحة.", en: "Employee identity is unavailable." },
        transfer_not_found: { ar: "طلب التحويل غير موجود.", en: "Transfer request not found." },
        scope_mismatch: { ar: "التحويل خارج نطاق العقار.", en: "Transfer is outside this property." },
        invalid_status: { ar: "لا يمكن إرسال إلا تحويل معتمد.", en: "Only approved transfers can be dispatched." },
        approver_must_differ: { ar: "يجب أن يختلف المرسل عن الموظف المعتمد.", en: "Dispatcher must differ from approver." },
        insufficient_stock: { ar: "الرصيد المتاح لم يعد كافيًا.", en: "Available stock is no longer sufficient." },
        missing_balance: { ar: "رصيد المصدر غير موجود.", en: "Source balance is missing." },
      };
      setNotice(messages[result.error]?.[ar ? "ar" : "en"] ?? (ar ? "تعذر إرسال التحويل." : "Unable to dispatch transfer."));
      return;
    }
    setPropertyInventory(result.state);
    setReceiveTransferId(result.transfer.id);
    setReceiveAccepted("0");
    setReceiveDamaged("0");
    setReceiveMissing("0");
    setReceiveDiscrepancyReason("");
    setNotice(ar ? "تم إرسال التحويل وخصم الكمية من المتاح في المصدر. الكمية الآن في حالة «بالطريق»." : "Transfer dispatched; source availability reduced and quantity is now tracked in transit.");
  };

  const receiveTransfer = (transferId: string) => {
    if (!manager || !actor || !transferId) {
      setNotice(ar ? "اختر تحويلًا قيد النقل وحدد موظف استلام نشطًا." : "Select an in-transit transfer and an active receiving employee.");
      return;
    }
    const result = receiveInventoryTransfer(state, {
      transferId,
      receiverEmployeeId: actor.employeeId,
      acceptedQuantity: Number(receiveAccepted),
      damagedQuantity: Number(receiveDamaged),
      missingQuantity: Number(receiveMissing),
      discrepancyReason: receiveDiscrepancyReason,
    });
    if (!result.ok) {
      const messages: Record<string, { ar: string; en: string }> = {
        missing_actor: { ar: "هوية الموظف غير متاحة.", en: "Employee identity is unavailable." },
        transfer_not_found: { ar: "طلب التحويل غير موجود.", en: "Transfer not found." },
        scope_mismatch: { ar: "التحويل خارج نطاق العقار.", en: "Transfer is outside this property." },
        invalid_status: { ar: "التحويل ليس في حالة تسمح بالاستلام.", en: "Transfer is not awaiting receipt." },
        dispatcher_must_differ: { ar: "يجب أن يختلف المستلم عن الموظف الذي أرسل التحويل.", en: "Receiver must differ from dispatcher." },
        invalid_receipt: { ar: "أدخل كميات صحيحة، ويجب أن يكون مجموعها أكبر من صفر.", en: "Enter valid quantities with a total greater than zero." },
        missing_discrepancy_reason: { ar: "اكتب سبب التلف أو الفقد قبل اعتماد الاستلام.", en: "Enter a reason for damaged or missing quantities before recording receipt." },
        receipt_exceeds_transit: { ar: "مجموع الكميات أكبر من الكمية المتبقية بالطريق.", en: "Receipt quantities exceed the remaining in-transit quantity." },
        invalid_conversion: { ar: "تعذر تحويل وحدات الاستلام.", en: "Unable to convert receipt units." },
        unknown_item: { ar: "الصنف غير موجود.", en: "Item not found." },
      };
      setNotice(messages[result.error]?.[ar ? "ar" : "en"] ?? (ar ? "تعذر تسجيل الاستلام." : "Unable to record receipt."));
      return;
    }
    setPropertyInventory(result.state);
    setReceiveAccepted("0");
    setReceiveDamaged("0");
    setReceiveMissing("0");
    setReceiveDiscrepancyReason("");
    setNotice(ar ? `تم تسجيل الاستلام. المتبقي بالطريق: ${result.transfer.inTransitQuantity} ${result.transfer.baseUnit}.` : `Receipt recorded. Remaining in transit: ${result.transfer.inTransitQuantity} ${result.transfer.baseUnit}.`);
  };

  const submitStockCount = () => {
    if (!actor) {
      setNotice(ar ? "يلزم تحديد موظف نشط لتسجيل الجرد." : "An active employee is required to submit a count.");
      return;
    }
    const result = submitInventoryStockCount(state, {
      itemId, locationId, countedQuantity: Number(countedQuantity), unitCode,
      counterEmployeeId: actor.employeeId, reason: countReason, blindCount, ...(recountOfCountId ? { recountOfCountId } : {}),
    });
    if (!result.ok) {
      const messages: Record<string, { ar: string; en: string }> = {
        invalid_quantity: { ar: "الكمية المعدودة يجب أن تكون صفرًا أو رقمًا موجبًا صالحًا.", en: "Counted quantity must be zero or a valid positive number." },
        missing_reason: { ar: "اكتب سبب الجرد أو ملاحظاته.", en: "Enter a count reason or note." },
        missing_actor: { ar: "هوية الموظف غير متاحة.", en: "Employee identity is unavailable." },
        unknown_item: { ar: "الصنف غير موجود.", en: "Item not found." },
        unknown_location: { ar: "موقع التخزين غير موجود.", en: "Storage location not found." },
        scope_mismatch: { ar: "الصنف أو الموقع خارج نطاق العقار.", en: "Item or location is outside this property." },
        invalid_unit: { ar: "وحدة القياس غير معتمدة لهذا الصنف.", en: "Unit is not configured for this item." },
        invalid_conversion: { ar: "تعذر تحويل الكمية إلى الوحدة الأساسية.", en: "Unable to convert the count to the base unit." },
        missing_balance: { ar: "لا يوجد رصيد مسجل لهذا الصنف في الموقع.", en: "No stock balance exists for this item at this location." },
      };
      setNotice(messages[result.error]?.[ar ? "ar" : "en"] ?? (ar ? "تعذر تسجيل الجرد." : "Unable to submit stock count."));
      return;
    }
    setPropertyInventory(result.state);
    setCountReason("");
    setRecountOfCountId(undefined);
    setNotice(ar ? "تم حفظ قراءة الجرد كلقطة مستقلة. الرصيد لم يتغير، وبانتظار المراجعة." : "Count snapshot submitted. Stock remains unchanged pending review.");
  };

  const reviewStockCount = (countId: string, decision: "approve" | "reject") => {
    if (!manager || !actor) {
      setNotice(ar ? "يلزم مدير مخزون نشط لمراجعة الجرد." : "An active authorized manager is required to review counts.");
      return;
    }
    const result = reviewInventoryStockCount(state, {
      countId, reviewerEmployeeId: actor.employeeId, reviewerRole: previewRole, decision,
    });
    if (!result.ok) {
      const messages: Record<string, { ar: string; en: string }> = {
        missing_actor: { ar: "هوية الموظف غير متاحة.", en: "Employee identity is unavailable." },
        unauthorized_reviewer: { ar: "الدور الحالي غير مخول لاعتماد فروق الجرد.", en: "Current role cannot approve stock count variances." },
        count_not_found: { ar: "جلسة الجرد غير موجودة.", en: "Stock count not found." },
        scope_mismatch: { ar: "الجرد خارج نطاق العقار.", en: "Count is outside this property's scope." },
        invalid_status: { ar: "تمت مراجعة هذا الجرد بالفعل.", en: "This count has already been reviewed." },
        self_review: { ar: "لا يمكن اعتماد جرد سجلته بنفسك.", en: "You cannot review your own count." },
        missing_balance: { ar: "رصيد الصنف غير موجود.", en: "Stock balance is missing." },
        insufficient_stock: { ar: "التسوية ستؤدي إلى رصيد متاح سالب؛ يلزم التحقيق أولًا.", en: "Adjustment would make available stock negative; investigate first." },
      };
      setNotice(messages[result.error]?.[ar ? "ar" : "en"] ?? (ar ? "تعذرت مراجعة الجرد." : "Unable to review count."));
      return;
    }
    setPropertyInventory(result.state);
    setNotice(decision === "approve"
      ? (ar ? "تم اعتماد نتيجة الجرد. أي فرق غير صفري ينتظر تنفيذ تسوية مستقلة." : "Count result approved. Any non-zero variance remains pending a separate adjustment posting.")
      : (ar ? "تم رفض قراءة الجرد دون تغيير الرصيد. يلزم إعادة العد والتحقيق." : "Count rejected without changing stock. Recount and investigation are required."));
  };


  const postStockCountAdjustment = (countId: string) => {
    if (!manager || !actor) {
      setNotice(ar ? "يلزم موظف مخزون نشط ومصرح به لتنفيذ التسوية." : "An active authorized inventory employee is required to post the adjustment.");
      return;
    }
    const result = postApprovedInventoryStockCountAdjustment(state, {
      countId, adjusterEmployeeId: actor.employeeId, adjusterRole: previewRole,
    });
    if (!result.ok) {
      const messages: Record<string, { ar: string; en: string }> = {
        missing_actor: { ar: "هوية الموظف غير متاحة.", en: "Employee identity is unavailable." },
        unauthorized_reviewer: { ar: "الدور الحالي غير مخول لتنفيذ التسوية.", en: "Current role cannot post stock adjustments." },
        count_not_found: { ar: "جلسة الجرد غير موجودة.", en: "Stock count not found." },
        scope_mismatch: { ar: "الجرد خارج نطاق العقار.", en: "Count is outside this property's scope." },
        invalid_status: { ar: "التسوية غير متاحة أو تم تنفيذها بالفعل.", en: "Adjustment is unavailable or already posted." },
        self_review: { ar: "يلزم شخص ثالث غير العداد والمراجع لتنفيذ التسوية.", en: "A third person, different from the counter and reviewer, must post the adjustment." },
        missing_balance: { ar: "رصيد الصنف غير موجود.", en: "Stock balance is missing." },
        insufficient_stock: { ar: "التسوية ستؤدي إلى رصيد متاح سالب؛ يلزم التحقيق أولًا.", en: "Adjustment would make available stock negative; investigate first." },
        stale_snapshot: { ar: "تغير الرصيد بعد الجرد؛ أُغلقت القراءة القديمة كمتقادمة. ابدأ إعادة عد جديدة قبل أي تسوية.", en: "Stock changed after the count. The old count is now stale; submit a fresh recount before posting any adjustment." },
      };
      if (result.error === "stale_snapshot" && result.state) setPropertyInventory(result.state);
      setNotice(messages[result.error]?.[ar ? "ar" : "en"] ?? (ar ? "تعذر تنفيذ التسوية." : "Unable to post adjustment."));
      return;
    }
    setPropertyInventory(result.state);
    setNotice(ar ? "تم تنفيذ تسوية الجرد بحركة مخزنية مرتبطة، مع تسجيل منفذ التسوية." : "Stock count adjustment posted as a linked inventory movement with a separate posting actor.");
  };

  const submitInspection = () => {
    if (!manager || !actor) {
      setNotice(ar ? "يلزم اختيار موظف نشط ومصرّح به في العقار الحالي." : "Select an active, authorized employee in the current property.");
      return;
    }
    const result = inspectQuarantinedStock(state, {
      itemId,
      locationId,
      quantity: Number(inspectionQuantity),
      unitCode,
      actorEmployeeId: actor.employeeId,
      reason: inspectionReason,
      disposition: inspectionDisposition,
    });
    if (!result.ok) {
      const errors: Record<string, { ar: string; en: string }> = {
        invalid_quantity: { ar: "الكمية لازم تكون رقمًا موجبًا وصالحًا.", en: "Quantity must be a valid positive number." },
        invalid_unit: { ar: "وحدة القياس غير معتمدة لهذا الصنف.", en: "Unit is not configured for this item." },
        invalid_conversion: { ar: "معامل تحويل الوحدة غير صالح.", en: "Invalid unit conversion factor." },
        missing_reason: { ar: "اكتب نتيجة الفحص أو سببه.", en: "Enter the inspection result or reason." },
        missing_actor: { ar: "هوية الموظف غير متاحة.", en: "Employee identity is unavailable." },
        unknown_item: { ar: "الصنف غير موجود.", en: "Item not found." },
        unknown_location: { ar: "موقع التخزين غير موجود.", en: "Storage location not found." },
        scope_mismatch: { ar: "الصنف أو الموقع خارج نطاق العقار.", en: "Item or location is outside this property's scope." },
        missing_balance: { ar: "لا يوجد رصيد للصنف في هذا الموقع.", en: "No balance exists for this item at this location." },
        insufficient_stock: { ar: "الكمية أكبر من رصيد الحجر المتاح للفحص.", en: "Quantity exceeds quarantined stock available for inspection." },
      };
      setNotice(errors[result.error]?.[ar ? "ar" : "en"] ?? (ar ? "تعذر تسجيل نتيجة الفحص." : "Unable to record inspection result."));
      return;
    }
    setPropertyInventory(result.state);
    setInspectionReason("");
    setInspectionQuantity("1");
    setNotice(ar
      ? (inspectionDisposition === "release" ? "تم الإفراج عن الكمية بعد الفحص وإتاحتها للصرف." : "تم تحويل الكمية غير الصالحة إلى رصيد تالف.")
      : (inspectionDisposition === "release" ? "Inspected quantity released and made available." : "Inspected quantity moved to damaged stock."));
  };

  return (
    <main className="space-y-5">
      <PageHeader
        crumb={ar ? "سلسلة الإمداد" : "Supply chain"}
        title={ar ? "المخازن وحركة الأصناف" : "Stores & Inventory"}
        subtitle={ar ? "أرصدة العقار ومواقعه، سجل حركات الاستلام والصرف، مع فصل الرصيد المتاح عن المحجوز والتالف." : "Property stock balances and locations, receipt and issue ledger, with available stock separated from reserved and damaged quantities."}
        meta={<Badge variant="outline">{ar ? "معاينة محلية" : "Local preview"}</Badge>}
      />
      <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm text-muted-foreground">
        {ar
          ? "هذه بيانات توضيحية محلية وليست أرصدة حقيقية. الحركات لا تُحفظ على الخادم ولا تُنشئ قيودًا محاسبية أو أوامر شراء. طريقة تقييم المخزون وحدود الاعتماد لم تُحدد بعد."
          : "These are illustrative local records, not real stock balances. Movements are not persisted to a server and do not create accounting entries or purchase orders. Inventory valuation and approval thresholds remain undecided."}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Metric icon={Warehouse} label={ar ? "مواقع التخزين" : "Storage locations"} value={locations.length} />
        <Metric icon={Boxes} label={ar ? "أصناف الكتالوج" : "Catalogue items"} value={items.length} />
        <Metric icon={Package} label={ar ? "سطور الأرصدة" : "Stock balance lines"} value={state.balances.length} />
      </div>
      <Tabs defaultValue="balances" dir={ar ? "rtl" : "ltr"}>
        <TabsList className="h-auto flex-wrap">
          <TabsTrigger value="balances">{ar ? "الأرصدة" : "Balances"}</TabsTrigger>
          <TabsTrigger value="catalogue">{ar ? "كتالوج الأصناف" : "Item catalogue"}</TabsTrigger>
          <TabsTrigger value="locations">{ar ? "مواقع التخزين" : "Storage locations"}</TabsTrigger>
          <TabsTrigger value="requests">{ar ? "طلبات صرف الأقسام" : "Department issue requests"} ({state.issueRequests.length})</TabsTrigger>
          <TabsTrigger value="transfers">{ar ? "تحويلات المخزون" : "Stock transfers"} ({state.transfers.length})</TabsTrigger>
          <TabsTrigger value="counts">{ar ? "الجرد والفروق" : "Stock counts"} ({state.stockCounts.length})</TabsTrigger>
          <TabsTrigger value="inspection">{ar ? "فحص المرتجعات" : "Return inspection"}</TabsTrigger>
          <TabsTrigger value="movements">{ar ? "حركة المخزون" : "Movement ledger"} ({movementCount})</TabsTrigger>
          {manager && <TabsTrigger value="new">{ar ? "تسجيل حركة" : "Post movement"}</TabsTrigger>}
        </TabsList>
        <TabsContent value="balances" className="space-y-3">
          <div className="grid gap-3 lg:grid-cols-2">
            {balances.map((balance) => (
              <article data-testid={"property-stock-"+balance.itemId+"-"+balance.locationId} key={balance.itemId + balance.locationId} className="rounded-lg border p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div><p className="font-semibold">{itemName(balance.itemId)}</p><p className="text-xs text-muted-foreground">{balance.item?.sku} · {locationName(balance.locationId)}</p></div>
                  <Badge variant="outline">{balance.item?.baseUnit}</Badge>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <StockValue testId="stock-on-hand" label={ar ? "فعلي" : "On hand"} value={balance.onHand} />
                  <StockValue label={ar ? "متاح" : "Available"} value={balance.available} />
                  <StockValue label={ar ? "محجوز" : "Reserved"} value={balance.reserved} />
                  <StockValue label={ar ? "مستبعد" : "Quarantined / damaged"} value={balance.quarantined + balance.damaged} />
                </div>
              </article>
            ))}
          </div>
        </TabsContent>
        <TabsContent value="catalogue" className="space-y-3">
          {manager && <div className="rounded-lg border p-4">
            <div className="mb-3"><p className="font-semibold">{ar ? "إضافة صنف جديد" : "Add catalogue item"}</p><p className="text-xs text-muted-foreground">{ar ? "إنشاء تعريف الصنف لا ينشئ رصيدًا تلقائيًا." : "Creating an item does not create stock automatically."}</p></div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={ar ? "كود الصنف / SKU" : "Item code / SKU"}><Input value={newSku} onChange={(event) => setNewSku(event.target.value)} placeholder="LIN-004" /></Field>
              <Field label={ar ? "التصنيف (رمز)" : "Category code"}><Input value={newCategory} onChange={(event) => setNewCategory(event.target.value)} placeholder="linen" /></Field>
              <Field label={ar ? "اسم الصنف بالعربية" : "Item name (Arabic)"}><Input value={newNameAr} onChange={(event) => setNewNameAr(event.target.value)} /></Field>
              <Field label={ar ? "اسم الصنف بالإنجليزية" : "Item name (English)"}><Input value={newNameEn} onChange={(event) => setNewNameEn(event.target.value)} /></Field>
              <Field label={ar ? "رمز الوحدة الأساسية" : "Base unit code"}><Input value={newBaseUnit} onChange={(event) => setNewBaseUnit(event.target.value)} placeholder="piece" /></Field>
              <Field label={ar ? "اسم الوحدة الأساسية بالعربية" : "Base unit name (Arabic)"}><Input value={newBaseUnitAr} onChange={(event) => setNewBaseUnitAr(event.target.value)} /></Field>
              <Field label={ar ? "اسم الوحدة الأساسية بالإنجليزية" : "Base unit name (English)"}><Input value={newBaseUnitEn} onChange={(event) => setNewBaseUnitEn(event.target.value)} /></Field>
              <div className="sm:col-span-2 border-t pt-3"><p className="mb-2 text-sm font-medium">{ar ? "وحدة تعبئة بديلة (اختياري)" : "Alternate packaging unit (optional)"}</p></div>
              <Field label={ar ? "رمز الوحدة البديلة" : "Alternate unit code"}><Input value={newAltCode} onChange={(event) => setNewAltCode(event.target.value)} placeholder="box-12" /></Field>
              <Field label={ar ? "معامل التحويل إلى الوحدة الأساسية" : "Conversion factor to base unit"}><Input inputMode="decimal" value={newAltFactor} onChange={(event) => setNewAltFactor(event.target.value)} /></Field>
              <Field label={ar ? "اسم الوحدة البديلة بالعربية" : "Alternate unit name (Arabic)"}><Input value={newAltNameAr} onChange={(event) => setNewAltNameAr(event.target.value)} /></Field>
              <Field label={ar ? "اسم الوحدة البديلة بالإنجليزية" : "Alternate unit name (English)"}><Input value={newAltNameEn} onChange={(event) => setNewAltNameEn(event.target.value)} /></Field>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-muted-foreground">{actor ? (ar ? `المسجل: ${actor.name.ar}` : `Created by: ${actor.name.en}`) : (ar ? "يلزم تحديد موظف نشط." : "An active employee must be selected.")}</p>
              <Button onClick={submitCatalogueItem} disabled={!manager || !actor}>{ar ? "إضافة الصنف" : "Add item"}</Button>
            </div>
          </div>}
          {items.map((item) => (
            <article key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
              <div><p className="font-semibold">{item.name[ar ? "ar" : "en"]}</p><p className="text-xs text-muted-foreground">{item.sku} · {item.id}</p><p className="mt-1 text-xs text-muted-foreground">{item.units.map((unit) => `${unit.name[ar ? "ar" : "en"]} = ${unit.toBaseFactor} ${item.baseUnit}`).join(" · ")}</p></div>
              <div className="flex items-center gap-2"><Badge variant="outline">{item.category}</Badge><Badge variant="secondary">{item.baseUnit}</Badge></div>
            </article>
          ))}
        </TabsContent>
        <TabsContent value="locations" className="space-y-3">
          {manager && <div className="rounded-lg border p-4">
            <p className="mb-3 font-semibold">{ar ? "إضافة مخزن فرعي" : "Add sub-store"}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={ar ? "الاسم بالعربية" : "Name (Arabic)"}><Input value={newLocationAr} onChange={(event) => setNewLocationAr(event.target.value)} /></Field>
              <Field label={ar ? "الاسم بالإنجليزية" : "Name (English)"}><Input value={newLocationEn} onChange={(event) => setNewLocationEn(event.target.value)} /></Field>
              <Field label={ar ? "المخزن الرئيسي التابع له" : "Parent property warehouse"}>
                <select className="h-10 w-full rounded-lg border bg-background px-3 text-sm" value={newLocationParent} onChange={(event) => setNewLocationParent(event.target.value)}>
                  {locations.filter((location) => location.kind === "propertyWarehouse" && location.propertyId === propertyId).map((location) => <option key={location.id} value={location.id}>{location.name[ar ? "ar" : "en"]}</option>)}
                </select>
              </Field>
            </div>
            <div className="mt-3 flex justify-end"><Button onClick={submitSubStore} disabled={!manager || !actor}>{ar ? "إضافة المخزن" : "Add store"}</Button></div>
          </div>}
          <div className="grid gap-2 sm:grid-cols-2">
            {locations.map((location) => (
              <article key={location.id} className="rounded-lg border p-3">
                <p className="font-semibold">{location.name[ar ? "ar" : "en"]}</p>
                <p className="text-xs text-muted-foreground">{location.id} · {location.kind === "propertyWarehouse" ? (ar ? "مخزن العقار الرئيسي" : "Property warehouse") : (ar ? "مخزن فرعي" : "Sub-store")}</p>
                {location.parentId && <p className="mt-1 text-xs text-muted-foreground">{ar ? "يتبع: " : "Parent: "}{locationName(location.parentId)}</p>}
              </article>
            ))}
          </div>
        </TabsContent>
        <TabsContent value="requests" className="space-y-4">
          <div className="rounded-lg border p-4">
            <p className="font-semibold">{ar ? "طلب صرف جديد" : "New department issue request"}</p>
            <p className="mb-3 mt-1 text-xs text-muted-foreground">{ar ? "إنشاء الطلب لا يحجز المخزون ولا يخصم الرصيد. الصرف يحدث فقط بعد الاعتماد والتنفيذ بواسطة موظف مخزن مختلف." : "Creating a request does not reserve or deduct stock. Issue occurs only after approval and fulfillment by a different store employee."}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={ar ? "القسم الطالب" : "Requesting department"}>
                <select className="h-10 w-full rounded-lg border bg-background px-3 text-sm" value={requestDepartment} onChange={(event) => setRequestDepartment(event.target.value)}>
                  <option value="housekeeping">{ar ? "التدبير الفندقي" : "Housekeeping"}</option>
                  <option value="maintenance">{ar ? "الصيانة" : "Maintenance"}</option>
                  <option value="food_beverage">{ar ? "الأغذية والمشروبات" : "Food & Beverage"}</option>
                  <option value="laundry">{ar ? "المغسلة" : "Laundry"}</option>
                  <option value="front_office">{ar ? "الاستقبال" : "Front Office"}</option>
                  <option value="other">{ar ? "قسم آخر" : "Other"}</option>
                </select>
              </Field>
              <Field label={ar ? "الصنف" : "Item"}>
                <select className="h-10 w-full rounded-lg border bg-background px-3 text-sm" value={itemId} onChange={(event) => { const nextItem = items.find((item) => item.id === event.target.value); setItemId(event.target.value); setUnitCode(nextItem?.baseUnit ?? ""); }}>
                  {items.map((item) => <option key={item.id} value={item.id}>{item.name[ar ? "ar" : "en"]} · {item.sku}</option>)}
                </select>
              </Field>
              <Field label={ar ? "مخزن الصرف" : "Issuing store"}>
                <select className="h-10 w-full rounded-lg border bg-background px-3 text-sm" value={locationId} onChange={(event) => setLocationId(event.target.value)}>
                  {locations.map((location) => <option key={location.id} value={location.id}>{location.name[ar ? "ar" : "en"]}</option>)}
                </select>
              </Field>
              <Field label={ar ? "وحدة الطلب" : "Request unit"}>
                <select className="h-10 w-full rounded-lg border bg-background px-3 text-sm" value={unitCode} onChange={(event) => setUnitCode(event.target.value)}>
                  {selectedItem?.units.map((unit) => <option key={unit.code} value={unit.code}>{unit.name[ar ? "ar" : "en"]} · {unit.toBaseFactor} {selectedItem.baseUnit}</option>)}
                </select>
              </Field>
              <Field label={ar ? "الكمية" : "Quantity"}>
                <Input inputMode="decimal" value={requestQuantity} onChange={(event) => setRequestQuantity(event.target.value)} />
              </Field>
              <Field label={ar ? "الغرض من الصرف" : "Purpose"}>
                <Input value={requestPurpose} onChange={(event) => setRequestPurpose(event.target.value)} placeholder={ar ? "مثال: مستلزمات تجهيز الغرف" : "e.g. guest-room preparation supplies"} />
              </Field>
            </div>
            <div className="mt-3 flex items-center justify-between gap-3">
              <p className="text-xs text-muted-foreground">{actor ? (ar ? `مقدم الطلب: ${actor.name.ar}` : `Requester: ${actor.name.en}`) : (ar ? "يلزم موظف نشط لتقديم الطلب." : "An active employee is required.")}</p>
              <Button onClick={submitDepartmentRequest} disabled={!actor}>{ar ? "إرسال طلب الصرف" : "Submit issue request"}</Button>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between"><h3 className="font-semibold">{ar ? "سجل طلبات الأقسام" : "Department request queue"}</h3><Badge variant="outline">{state.issueRequests.length}</Badge></div>
            {state.issueRequests.length === 0 ? <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">{ar ? "لا توجد طلبات صرف حتى الآن." : "No department issue requests yet."}</div> : state.issueRequests.map((request) => {
              const requestItem = items.find((item) => item.id === request.itemId);
              const statusLabel = request.status === "pending_approval" ? (ar ? "بانتظار الاعتماد" : "Pending approval") : request.status === "approved" ? (ar ? "معتمد - لم يُصرف" : "Approved - not issued") : request.status === "rejected" ? (ar ? "مرفوض" : "Rejected") : (ar ? "تم الصرف" : "Fulfilled");
              return <article key={request.id} className="rounded-lg border p-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div><p className="font-semibold">{request.id} · {requestItem?.name[ar ? "ar" : "en"] ?? request.itemId}</p><p className="text-xs text-muted-foreground">{request.department} · {locationName(request.locationId)} · {request.requesterEmployeeId}</p><p className="mt-1 text-sm">{request.purpose}</p></div>
                  <Badge variant={request.status === "rejected" ? "destructive" : "outline"}>{statusLabel}</Badge>
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium tabular-nums">{request.quantity} {request.unit} <span className="text-xs text-muted-foreground">= {request.baseQuantity} {request.baseUnit}</span></p>
                  <p className="text-xs text-muted-foreground">{request.approverEmployeeId ? (ar ? `المعتمد: ${request.approverEmployeeId}` : `Approved by: ${request.approverEmployeeId}`) : ""}{request.issuerEmployeeId ? (ar ? ` · المسلم: ${request.issuerEmployeeId}` : ` · Issued by: ${request.issuerEmployeeId}`) : ""}</p>
                </div>
                {manager && actor && request.status === "pending_approval" && <div className="mt-3 flex justify-end gap-2"><Button size="sm" variant="outline" onClick={() => reviewDepartmentRequest(request.id, "reject")}>{ar ? "رفض" : "Reject"}</Button><Button size="sm" onClick={() => reviewDepartmentRequest(request.id, "approve")}>{ar ? "اعتماد الطلب" : "Approve request"}</Button></div>}
                {manager && actor && request.status === "approved" && <div className="mt-3 flex justify-end"><Button size="sm" onClick={() => fulfillDepartmentRequest(request.id)}>{ar ? "تنفيذ الصرف وتسجيل الحركة" : "Fulfill and post issue"}</Button></div>}
                {request.movementId && <p className="mt-2 text-xs text-muted-foreground">{ar ? "مرجع حركة المخزون: " : "Inventory movement reference: "}{request.movementId}</p>}
                {request.reviewNote && <p className="mt-1 text-xs text-muted-foreground">{request.reviewNote}</p>}
              </article>;
            })}
          </div>
        </TabsContent>
        <TabsContent value="transfers" className="space-y-4">
          <div className="rounded-lg border p-4">
            <p className="font-semibold">{ar ? "طلب تحويل بين المخازن" : "New inter-store transfer"}</p>
            <p className="mb-3 mt-1 text-xs text-muted-foreground">{ar ? "الطلب لا يغيّر الرصيد. عند الإرسال بعد الاعتماد يُخصم من المصدر ويُسجل منفصلًا ككمية بالطريق، ولا يضاف للمخزن المستلم إلا عند الاستلام." : "The request does not change stock. After approval, dispatch reduces source stock and tracks the quantity separately in transit; destination stock increases only on receipt."}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={ar ? "الصنف" : "Item"}>
                <select className="h-10 w-full rounded-lg border bg-background px-3 text-sm" value={itemId} onChange={(event) => { const nextItem = items.find((item) => item.id === event.target.value); setItemId(event.target.value); setUnitCode(nextItem?.baseUnit ?? ""); }}>
                  {items.map((item) => <option key={item.id} value={item.id}>{item.name[ar ? "ar" : "en"]} · {item.sku}</option>)}
                </select>
              </Field>
              <Field label={ar ? "وحدة التحويل" : "Transfer unit"}>
                <select className="h-10 w-full rounded-lg border bg-background px-3 text-sm" value={unitCode} onChange={(event) => setUnitCode(event.target.value)}>
                  {selectedItem?.units.map((unit) => <option key={unit.code} value={unit.code}>{unit.name[ar ? "ar" : "en"]} · {unit.toBaseFactor} {selectedItem.baseUnit}</option>)}
                </select>
              </Field>
              <Field label={ar ? "من مخزن" : "From store"}>
                <select className="h-10 w-full rounded-lg border bg-background px-3 text-sm" value={transferSource} onChange={(event) => setTransferSource(event.target.value)}>
                  {locations.map((location) => <option key={location.id} value={location.id}>{location.name[ar ? "ar" : "en"]}</option>)}
                </select>
              </Field>
              <Field label={ar ? "إلى مخزن" : "To store"}>
                <select className="h-10 w-full rounded-lg border bg-background px-3 text-sm" value={transferDestination} onChange={(event) => setTransferDestination(event.target.value)}>
                  {locations.map((location) => <option key={location.id} value={location.id}>{location.name[ar ? "ar" : "en"]}</option>)}
                </select>
              </Field>
              <Field label={ar ? "الكمية" : "Quantity"}>
                <Input inputMode="decimal" value={transferQuantity} onChange={(event) => setTransferQuantity(event.target.value)} />
              </Field>
              <Field label={ar ? "سبب التحويل" : "Transfer purpose"}>
                <Input value={transferPurpose} onChange={(event) => setTransferPurpose(event.target.value)} placeholder={ar ? "مثال: إعادة توازن مخزون التدبير الفندقي" : "e.g. Housekeeping stock replenishment"} />
              </Field>
            </div>
            <div className="mt-3 flex justify-end"><Button onClick={submitTransferRequest} disabled={!actor}>{ar ? "إنشاء طلب التحويل" : "Create transfer request"}</Button></div>
          </div>
          <div className="space-y-2">
            <h3 className="font-semibold">{ar ? "سجل التحويلات" : "Transfer register"}</h3>
            {state.transfers.length === 0 ? <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">{ar ? "لا توجد تحويلات حتى الآن." : "No transfers yet."}</div> : state.transfers.map((transfer) => {
              const status = transfer.status === "pending_approval" ? (ar ? "بانتظار الاعتماد" : "Pending approval")
                : transfer.status === "approved" ? (ar ? "معتمد - بانتظار الإرسال" : "Approved - awaiting dispatch")
                : transfer.status === "rejected" ? (ar ? "مرفوض" : "Rejected")
                : transfer.status === "in_transit" ? (ar ? "بالطريق" : "In transit")
                : transfer.status === "partially_received" ? (ar ? "استلام جزئي" : "Partially received")
                : transfer.status === "completed_with_discrepancy" ? (ar ? "مكتمل مع فروق" : "Completed with discrepancy")
                : (ar ? "مكتمل" : "Completed");
              const transferItem = items.find((item) => item.id === transfer.itemId);
              return <article key={transfer.id} className="rounded-lg border p-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div><p className="font-semibold">{transfer.id} · {transferItem?.name[ar ? "ar" : "en"] ?? transfer.itemId}</p><p className="text-xs text-muted-foreground">{locationName(transfer.sourceLocationId)} → {locationName(transfer.destinationLocationId)}</p><p className="mt-1 text-sm">{transfer.purpose}</p></div>
                  <Badge variant={transfer.status === "rejected" || transfer.status === "completed_with_discrepancy" ? "destructive" : "outline"}>{status}</Badge>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                  <div><span className="text-muted-foreground">{ar ? "مطلوب" : "Requested"}</span><p className="font-semibold tabular-nums">{transfer.baseQuantity} {transfer.baseUnit}</p></div>
                  <div><span className="text-muted-foreground">{ar ? "تم استلامه" : "Received"}</span><p className="font-semibold tabular-nums">{transfer.receivedQuantity} {transfer.baseUnit}</p></div>
                  <div><span className="text-muted-foreground">{ar ? "تالف / مفقود" : "Damaged / missing"}</span><p className="font-semibold tabular-nums">{transfer.damagedQuantity} / {transfer.missingQuantity}</p></div>
                  <div><span className="text-muted-foreground">{ar ? "بالطريق" : "In transit"}</span><p className="font-semibold tabular-nums">{transfer.inTransitQuantity} {transfer.baseUnit}</p></div>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">{ar ? `الطالب: ${transfer.requesterEmployeeId}` : `Requested by: ${transfer.requesterEmployeeId}`}{transfer.approverEmployeeId ? ` · ${ar ? "المعتمد" : "Approved"}: ${transfer.approverEmployeeId}` : ""}{transfer.dispatcherEmployeeId ? ` · ${ar ? "المرسل" : "Dispatched by"}: ${transfer.dispatcherEmployeeId}` : ""}{transfer.receiverEmployeeId ? ` · ${ar ? "المستلم" : "Received by"}: ${transfer.receiverEmployeeId}` : ""}</p>
                {manager && actor && transfer.status === "pending_approval" && <div className="mt-3 space-y-2"><Field label={ar ? "ملاحظة المراجعة (إلزامية عند الرفض)" : "Review note (required when rejecting)"}><Input value={transferReviewNotes[transfer.id] ?? ""} onChange={(event) => setTransferReviewNotes((current) => ({ ...current, [transfer.id]: event.target.value }))} placeholder={ar ? "اكتب سبب القرار أو الرفض..." : "Record the decision or rejection reason..."} /></Field><div className="flex justify-end gap-2"><Button size="sm" variant="outline" onClick={() => reviewTransfer(transfer.id, "reject")}>{ar ? "رفض" : "Reject"}</Button><Button size="sm" onClick={() => reviewTransfer(transfer.id, "approve")}>{ar ? "اعتماد" : "Approve"}</Button></div></div>}
                {transfer.reviewNote && <p className="mt-2 rounded-md bg-muted/50 p-2 text-xs text-muted-foreground">{ar ? "ملاحظة المراجعة: " : "Review note: "}{transfer.reviewNote}</p>}
                {manager && actor && transfer.status === "approved" && <div className="mt-3 flex justify-end"><Button size="sm" onClick={() => dispatchTransfer(transfer.id)}>{ar ? "إرسال التحويل" : "Dispatch transfer"}</Button></div>}
                {(transfer.status === "in_transit" || transfer.status === "partially_received") && <div className="mt-3 rounded-lg bg-muted/40 p-3">
                  <p className="mb-2 text-sm font-medium">{ar ? "تسجيل استلام / فروق" : "Record receipt / discrepancies"}</p>
                  <div className="grid gap-2 sm:grid-cols-3">
                    <Field label={ar ? "مقبول" : "Accepted"}><Input inputMode="decimal" value={receiveTransferId === transfer.id ? receiveAccepted : "0"} onFocus={() => selectReceiveTransfer(transfer.id)} onChange={(event) => { selectReceiveTransfer(transfer.id); setReceiveAccepted(event.target.value); }} /></Field>
                    <Field label={ar ? "تالف" : "Damaged"}><Input inputMode="decimal" value={receiveTransferId === transfer.id ? receiveDamaged : "0"} onFocus={() => selectReceiveTransfer(transfer.id)} onChange={(event) => { selectReceiveTransfer(transfer.id); setReceiveDamaged(event.target.value); }} /></Field>
                    <Field label={ar ? "مفقود" : "Missing"}><Input inputMode="decimal" value={receiveTransferId === transfer.id ? receiveMissing : "0"} onFocus={() => selectReceiveTransfer(transfer.id)} onChange={(event) => { selectReceiveTransfer(transfer.id); setReceiveMissing(event.target.value); }} /></Field>
                  </div>
                  <Field label={ar ? "سبب التلف أو الفقد (إلزامي عند وجود فروق)" : "Reason for damage or loss (required when applicable)"}>
                    <Input value={receiveTransferId === transfer.id ? receiveDiscrepancyReason : ""} onFocus={() => selectReceiveTransfer(transfer.id)} onChange={(event) => { selectReceiveTransfer(transfer.id); setReceiveDiscrepancyReason(event.target.value); }} placeholder={ar ? "اكتب وصف الفرق..." : "Describe the discrepancy..."} />
                  </Field>
                  <div className="mt-2 flex justify-end"><Button size="sm" onClick={() => receiveTransfer(transfer.id)} disabled={!manager || !actor}>{ar ? "تسجيل الاستلام" : "Record receipt"}</Button></div>
                </div>}
                {transfer.discrepancyRecords?.map((record) => <p key={record.id} className="mt-2 rounded-md border border-amber-500/30 bg-amber-500/5 p-2 text-xs text-muted-foreground">{ar ? `فرق مسجل في ${locationName(record.locationId)} بواسطة ${record.receiverEmployeeId}: تلف ${record.damagedQuantity}، مفقود ${record.missingQuantity} — ${record.reason}` : `Discrepancy at ${locationName(record.locationId)} by ${record.receiverEmployeeId}: damaged ${record.damagedQuantity}, missing ${record.missingQuantity} — ${record.reason}`}</p>)}
                {transfer.dispatchMovementId && <p className="mt-2 text-xs text-muted-foreground">{ar ? "حركة الإرسال: " : "Dispatch movement: "}{transfer.dispatchMovementId} · {ar ? "حركات الاستلام: " : "Receipt movements: "}{transfer.receiptMovementIds.join(", ") || "—"}</p>}
              </article>;
            })}
          </div>
        </TabsContent>
        <TabsContent value="counts" className="space-y-4">
          <div className="rounded-lg border p-4">
            <p className="font-semibold">{ar ? "تسجيل قراءة جرد" : "Submit physical count"}</p>
            <p className="mb-3 mt-1 text-xs text-muted-foreground">{ar ? "تُحفظ الكمية المعدودة مقابل لقطة الرصيد وقت التسجيل. لا يتغير المخزون عند العد؛ أي فرق يحتاج مراجعة واعتماد مستقل." : "The count is captured against the expected on-hand snapshot. Counting never changes stock; any variance requires separate review and approval."}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={ar ? "الصنف" : "Item"}>
                <select className="h-10 w-full rounded-lg border bg-background px-3 text-sm" value={itemId} onChange={(event) => { const next = items.find((item) => item.id === event.target.value); setItemId(event.target.value); setUnitCode(next?.baseUnit ?? ""); }}>
                  {items.map((item) => <option key={item.id} value={item.id}>{item.name[ar ? "ar" : "en"]} · {item.sku}</option>)}
                </select>
              </Field>
              <Field label={ar ? "موقع التخزين" : "Storage location"}>
                <select className="h-10 w-full rounded-lg border bg-background px-3 text-sm" value={locationId} onChange={(event) => setLocationId(event.target.value)}>
                  {locations.map((location) => <option key={location.id} value={location.id}>{location.name[ar ? "ar" : "en"]}</option>)}
                </select>
              </Field>
              <Field label={ar ? "وحدة العد" : "Count unit"}>
                <select className="h-10 w-full rounded-lg border bg-background px-3 text-sm" value={unitCode} onChange={(event) => setUnitCode(event.target.value)}>
                  {selectedItem?.units.map((unit) => <option key={unit.code} value={unit.code}>{unit.name[ar ? "ar" : "en"]} · {unit.toBaseFactor} {selectedItem.baseUnit}</option>)}
                </select>
              </Field>
              <Field label={ar ? "الكمية الفعلية المعدودة" : "Physical counted quantity"}>
                <Input inputMode="decimal" value={countedQuantity} onChange={(event) => setCountedQuantity(event.target.value)} />
              </Field>
              <div className="sm:col-span-2"><Field label={ar ? "سبب الجرد / ملاحظات" : "Count reason / notes"}><Input value={countReason} onChange={(event) => setCountReason(event.target.value)} placeholder={ar ? "مثال: جرد دوري للمخزن" : "e.g. Monthly cycle count"} /></Field><label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={blindCount} onChange={(event) => setBlindCount(event.target.checked)} className="size-4" />{ar ? "جرد أعمى: إخفاء الرصيد المتوقع عن العداد" : "Blind count: hide expected stock from the counter"}</label></div>
            </div>
            <div className="mt-3 flex justify-end"><Button onClick={submitStockCount} disabled={!actor}>{ar ? "حفظ قراءة الجرد" : "Submit count"}</Button></div>
          </div>
          <div className="space-y-2">
            <h3 className="font-semibold">{ar ? "سجل الجرد ومراجعة الفروق" : "Count register and variance review"}</h3>
            <div className="grid gap-2 sm:grid-cols-4">
              <Metric icon={ShieldCheck} label={ar ? "بانتظار المراجعة" : "Pending review"} value={stockCountMetrics.pendingReview} />
              <Metric icon={ArrowUpFromLine} label={ar ? "فروق بانتظار التسوية" : "Approved · pending posting"} value={stockCountMetrics.pendingAdjustment} />
              <Metric icon={Package} label={ar ? "تمت تسويتها" : "Adjusted"} value={stockCountMetrics.adjusted} />
              <Metric icon={Boxes} label={ar ? "مرفوضة" : "Rejected"} value={stockCountMetrics.rejected} />
               <Metric icon={AlertTriangle} label={ar ? "تحتاج إعادة عد" : "Stale · recount"} value={stockCountMetrics.stale} />
            </div>
            <section className="rounded-lg border p-3">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">{ar ? "تقرير فروق الجرد" : "Stock variance report"}</p>
                <Badge variant="outline">{varianceRegister.length} {ar ? "قراءة بها فرق" : "variance records"}</Badge>
              </div>
              {varianceRegister.length === 0
                ? <p className="text-sm text-muted-foreground">{ar ? "لا توجد فروق مسجلة حتى الآن." : "No stock count variances recorded yet."}</p>
                : <div className="space-y-2">
                    {varianceRegister.map((count) => (
                      <div key={count.id} className="grid grid-cols-2 gap-2 rounded-md bg-muted/30 p-2 text-sm sm:grid-cols-5">
                        <div className="col-span-2 sm:col-span-2">
                          <p className="font-medium">{itemName(count.itemId)} · {locationName(count.locationId)}</p>
                          <p className="text-xs text-muted-foreground">{count.id} · {new Date(count.countedAt).toLocaleString(ar ? "ar-EG" : "en-GB")}</p>
                        </div>
                        <StockValue label={ar ? "المتوقع" : "Expected"} value={count.expectedQuantity} />
                        <StockValue label={ar ? "المعدود" : "Counted"} value={count.countedQuantity} />
                        <div className="flex flex-col justify-center">
                          <span className="text-xs text-muted-foreground">{ar ? "فرق" : "Variance"}</span>
                          <strong dir="ltr" className={count.variance < 0 ? "text-destructive" : "text-foreground"}>{count.variance > 0 ? "+" : ""}{count.variance} {count.unit}</strong>
                          <span className="text-xs text-muted-foreground">{count.status === "submitted" ? (ar ? "بانتظار المراجعة" : "Pending review") : count.status === "approved" ? (ar ? "بانتظار التسوية" : "Pending posting") : count.status === "adjusted" ? (ar ? "تمت التسوية" : "Adjusted") : count.status === "stale" ? (ar ? "متقادم" : "Stale") : (ar ? "مرفوض" : "Rejected")}</span>
                        </div>
                      </div>
                    ))}
                  </div>}
              <p className="mt-2 text-xs text-muted-foreground">{ar ? "كل قراءة معروضة منفصلة بوحدتها؛ لا يتم جمع فروق إعادة العد أو وحدات القياس المختلفة في إجمالي مضلل." : "Each count is shown separately in its own unit; recounts and different units are not combined into a misleading total."}</p>
            </section>
            {state.stockCounts.length === 0 ? <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">{ar ? "لا توجد قراءات جرد." : "No stock counts recorded."}</div> : state.stockCounts.map((count) => {
              const status = count.status === "submitted" ? (ar ? "بانتظار المراجعة" : "Pending review") : count.status === "adjusted" ? (ar ? "تمت التسوية" : "Adjusted") : count.status === "approved" ? (ar ? "معتمد - بانتظار التسوية" : "Approved · pending adjustment") : count.status === "stale" ? (ar ? "متقادم - يلزم إعادة العد" : "Stale · recount required") : (ar ? "مرفوض" : "Rejected");
              return <article key={count.id} className="rounded-lg border p-3">
                <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="font-semibold">{count.id} · {itemName(count.itemId)}</p><p className="text-xs text-muted-foreground">{locationName(count.locationId)} · {count.reason}</p></div><Badge variant={count.status === "rejected" ? "destructive" : "outline"}>{status}</Badge></div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
                  {(!count.blindCount || count.status !== "submitted" || (manager && actor && actor.employeeId !== count.counterEmployeeId)) && <><StockValue label={ar ? "الرصيد المتوقع وقت العد" : "Expected snapshot"} value={count.expectedQuantity} /><StockValue label={ar ? "الفرق" : "Variance"} value={count.variance} /></>}
                  <StockValue label={ar ? "المعدود" : "Counted"} value={count.countedQuantity} />
                </div>
                <p className="mt-2 text-xs text-muted-foreground">{ar ? "العداد: " : "Counter: "}{count.counterEmployeeId}{count.reviewerEmployeeId ? ` · ${ar ? "المراجع: " : "Reviewer: "}${count.reviewerEmployeeId}` : ""}{count.adjustmentMovementId ? ` · ${ar ? "حركة التسوية: " : "Adjustment: "}${count.adjustmentMovementId}` : count.status === "approved" && count.variance !== 0 ? (ar ? " · بانتظار تنفيذ التسوية" : " · adjustment pending") : count.status === "stale" ? (ar ? " · تغير الرصيد بعد لقطة الجرد" : " · stock changed after snapshot") : ""}{count.adjustedByEmployeeId ? ` · ${ar ? "منفذ التسوية: " : "Posted by: "}${count.adjustedByEmployeeId}` : ""}</p>
                {(count.status === "rejected" || count.status === "stale") && actor && <div className="mt-3 flex justify-end"><Button size="sm" variant="outline" onClick={() => { setItemId(count.itemId); setLocationId(count.locationId); setUnitCode(items.find((item) => item.id === count.itemId)?.baseUnit ?? ""); setCountedQuantity("0"); setCountReason(ar ? `إعادة عد مرتبطة بالقراءة ${count.id}` : `Recount linked to count ${count.id}`); setRecountOfCountId(count.id); setNotice(ar ? `تم تجهيز نموذج إعادة العد وربطه بـ ${count.id}.` : `Recount form prepared and linked to ${count.id}.`); }}>{ar ? "بدء إعادة العد" : "Start recount"}</Button></div>}
                {manager && actor && count.status === "submitted" && <div className="mt-3 flex justify-end gap-2"><Button size="sm" variant="outline" onClick={() => reviewStockCount(count.id, "reject")}>{ar ? "رفض وإعادة عد" : "Reject / recount"}</Button><Button size="sm" onClick={() => reviewStockCount(count.id, "approve")}>{ar ? "اعتماد نتيجة الجرد" : "Approve count result"}</Button></div>}{manager && actor && count.status === "approved" && count.variance !== 0 && <div className="mt-3 flex justify-end"><Button size="sm" onClick={() => postStockCountAdjustment(count.id)}>{ar ? "تنفيذ التسوية (بموظف ثالث)" : "Post adjustment (third actor)"}</Button></div>}
              </article>;
            })}
          </div>
        </TabsContent>
        <TabsContent value="inspection" className="space-y-3">
          <div className="grid gap-2 sm:grid-cols-3">
            <Metric icon={Warehouse} label={ar ? "بنود بها رصيد معزول" : "Quarantined item locations"} value={state.balances.filter((balance) => balance.quarantined > 0).length} />
            <Metric icon={Package} label={ar ? "إجمالي الكميات المعزولة" : "Total quarantined base units"} value={state.balances.reduce((sum, balance) => sum + balance.quarantined, 0)} />
            <Metric icon={ShieldCheck} label={ar ? "نتائج الفحص المسجلة" : "Recorded inspections"} value={state.movements.filter((movement) => movement.type === "inspection_release" || movement.type === "inspection_damage").length} />
          </div>
          <div className="rounded-lg border p-4">
            <p className="mb-3 font-semibold">{ar ? "تسجيل نتيجة فحص مرتجع" : "Record returned-stock inspection"}</p>
            <div className="mb-3 rounded-md bg-muted/40 p-3">
              <p className="text-xs text-muted-foreground">{ar ? "الأرصدة المعزولة حاليًا" : "Currently quarantined balances"}</p>
              {state.balances.filter((balance) => balance.quarantined > 0).length === 0
                ? <p className="mt-1 text-sm">{ar ? "لا توجد كميات معزولة للفحص." : "No quarantined quantities awaiting inspection."}</p>
                : state.balances.filter((balance) => balance.quarantined > 0).map((balance) => {
                    const stockItem = items.find((item) => item.id === balance.itemId);
                    const stockLocation = locations.find((location) => location.id === balance.locationId);
                    return <p key={balance.itemId + balance.locationId} className="mt-1 text-sm">{stockItem?.name[ar ? "ar" : "en"]} · {stockLocation?.name[ar ? "ar" : "en"]}: <strong>{balance.quarantined} {stockItem?.baseUnit}</strong></p>;
                  })}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={ar ? "الصنف" : "Item"}>
                <select className="h-10 w-full rounded-lg border bg-background px-3 text-sm" value={itemId} onChange={(event) => { const nextItem = items.find((item) => item.id === event.target.value); setItemId(event.target.value); setUnitCode(nextItem?.baseUnit ?? ""); }}>
                  {items.map((item) => <option key={item.id} value={item.id}>{item.name[ar ? "ar" : "en"]} · {item.sku}</option>)}
                </select>
              </Field>
              <Field label={ar ? "موقع التخزين" : "Storage location"}>
                <select className="h-10 w-full rounded-lg border bg-background px-3 text-sm" value={locationId} onChange={(event) => setLocationId(event.target.value)}>
                  {locations.map((location) => <option key={location.id} value={location.id}>{location.name[ar ? "ar" : "en"]}</option>)}
                </select>
              </Field>
              <Field label={ar ? "وحدة الفحص" : "Inspection unit"}>
                <select className="h-10 w-full rounded-lg border bg-background px-3 text-sm" value={unitCode} onChange={(event) => setUnitCode(event.target.value)}>
                  {selectedItem?.units.map((unit) => <option key={unit.code} value={unit.code}>{unit.name[ar ? "ar" : "en"]} · {unit.toBaseFactor} {selectedItem.baseUnit}</option>)}
                </select>
              </Field>
              <Field label={ar ? "الكمية المفحوصة" : "Inspected quantity"}>
                <Input inputMode="decimal" value={inspectionQuantity} onChange={(event) => setInspectionQuantity(event.target.value)} />
              </Field>
              <Field label={ar ? "نتيجة الفحص" : "Inspection outcome"}>
                <select className="h-10 w-full rounded-lg border bg-background px-3 text-sm" value={inspectionDisposition} onChange={(event) => setInspectionDisposition(event.target.value as "release" | "mark_damaged")}>
                  <option value="release">{ar ? "سليم - إتاحة للصرف" : "Passed - release to available stock"}</option>
                  <option value="mark_damaged">{ar ? "غير صالح - تحويل لتالف" : "Failed - move to damaged stock"}</option>
                </select>
              </Field>
              <Field label={ar ? "ملاحظات الفحص / السبب" : "Inspection notes / reason"}>
                <Input value={inspectionReason} onChange={(event) => setInspectionReason(event.target.value)} />
              </Field>
            </div>
            <div className="mt-3 flex items-center justify-between gap-3">
              <p className="text-xs text-muted-foreground">{actor ? (ar ? `الفاحص: ${actor.name.ar}` : `Inspector: ${actor.name.en}`) : (ar ? "يلزم موظف نشط." : "An active employee is required.")}</p>
              <Button onClick={submitInspection} disabled={!manager || !actor || !state.balances.some((balance) => balance.itemId === itemId && balance.locationId === locationId && balance.quarantined > 0)}>{ar ? "اعتماد نتيجة الفحص" : "Record inspection"}</Button>
            </div>
          </div>
        </TabsContent>
        <TabsContent value="movements" className="space-y-2">
          {state.movements.length === 0 ? (
            <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">{ar ? "لا توجد حركات مسجلة في جلسة المعاينة الحالية." : "No movements have been recorded in this preview session."}</div>
          ) : state.movements.map((movement) => (
            <article key={movement.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
              <div className="flex items-center gap-3">
                <span className="rounded-md bg-muted p-2">{movement.type === "transfer_discrepancy" ? <AlertTriangle className="size-4" /> : movement.type === "issue" || (movement.type === "count_adjustment" && (movement.adjustmentDelta ?? 0) < 0) ? <ArrowUpFromLine className="size-4" /> : <ArrowDownToLine className="size-4" />}</span>
                <div><p className="font-semibold">{movement.id} · {itemName(movement.itemId)}</p><p className="text-xs text-muted-foreground">{locationName(movement.locationId)} · {movement.actorEmployeeId}</p><p className="text-xs text-muted-foreground">{movement.reason}</p></div>
              </div>
              <div className="text-end"><p className="font-semibold tabular-nums">{movement.type === "transfer_discrepancy" ? `${ar ? "مفقود مبلغ عنه" : "Reported missing"}: ${movement.quantity} ${movement.unit}` : `${movement.type === "issue" || (movement.type === "count_adjustment" && (movement.adjustmentDelta ?? 0) < 0) ? "−" : "+"}${movement.quantity} ${movement.unit}`}</p><p className="text-xs text-muted-foreground">{movement.type === "transfer_discrepancy" ? (ar ? "حدث تدقيقي فقط — لم يُضف إلى الرصيد" : "Audit event only — not added to stock") : `= ${movement.baseQuantity} ${movement.baseUnit}`}</p><Badge variant="outline">{movement.type === "receipt" ? (ar ? "استلام" : "Receipt") : movement.type === "issue" ? (ar ? "صرف" : "Issue") : movement.type === "return" ? (ar ? "مرتجع - معزول للفحص" : "Return - quarantined") : movement.type === "inspection_release" ? (ar ? "فحص - إتاحة" : "Inspection - released") : movement.type === "inspection_damage" ? (ar ? "فحص - تالف" : "Inspection - damaged") : movement.type === "transfer_discrepancy" ? (ar ? "بلاغ فقد" : "Missing discrepancy") : movement.type === "reversal" ? (ar ? "حركة عكسية" : "Reversal") : (ar ? "تسوية جرد" : "Count adjustment")}</Badge></div>
            </article>
          ))}
        </TabsContent>
        {manager && <TabsContent value="new" className="space-y-4">
          <div className="grid gap-3 rounded-lg border p-4 sm:grid-cols-2">
            <Field label={ar ? "نوع الحركة" : "Movement type"}>
              <select className="h-10 w-full rounded-lg border bg-background px-3 text-sm" value={movementType} onChange={(event) => setMovementType(event.target.value as "receipt" | "issue" | "return")}>
                <option value="receipt">{ar ? "استلام" : "Receipt"}</option><option value="issue">{ar ? "صرف" : "Issue"}</option><option value="return">{ar ? "مرتجع (عزل للفحص)" : "Return (quarantine)"}</option>
              </select>
            </Field>
            <Field label={ar ? "الصنف" : "Item"}>
              <select className="h-10 w-full rounded-lg border bg-background px-3 text-sm" value={itemId} onChange={(event) => { const nextItem = items.find((item) => item.id === event.target.value); setItemId(event.target.value); setUnitCode(nextItem?.baseUnit ?? ""); }}>
                {items.map((item) => <option key={item.id} value={item.id}>{item.name[ar ? "ar" : "en"]} · {item.sku}</option>)}
              </select>
            </Field>
            <Field label={ar ? "موقع التخزين" : "Storage location"}>
              <select className="h-10 w-full rounded-lg border bg-background px-3 text-sm" value={locationId} onChange={(event) => setLocationId(event.target.value)}>
                {locations.map((location) => <option key={location.id} value={location.id}>{location.name[ar ? "ar" : "en"]}</option>)}
              </select>
            </Field>
            <Field label={ar ? "وحدة الحركة" : "Transaction unit"}>
              <select className="h-10 w-full rounded-lg border bg-background px-3 text-sm" value={unitCode} onChange={(event) => setUnitCode(event.target.value)}>
                {selectedItem?.units.map((unit) => <option key={unit.code} value={unit.code}>{unit.name[ar ? "ar" : "en"]} · {unit.toBaseFactor} {selectedItem.baseUnit}</option>)}
              </select>
            </Field>
            <Field label={ar ? "الكمية بالوحدة المختارة" : "Quantity in selected unit"}>
              <Input inputMode="decimal" value={quantity} onChange={(event) => setQuantity(event.target.value)} />
            </Field>
            <div className="sm:col-span-2">
              <Field label={ar ? "سبب الحركة / المرجع" : "Movement reason / reference"}>
                <Input value={reason} onChange={(event) => setReason(event.target.value)} placeholder={ar ? "مثال: استلام توريد أو طلب قسم" : "e.g. supplier receipt or department request"} />
              </Field>
            </div>
            <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-muted-foreground">{actor ? (ar ? `المسجل: ${actor.name.ar}` : `Recorded by: ${actor.name.en}`) : (ar ? "لا توجد هوية موظف نشطة محددة؛ الحركة متوقفة." : "No active employee identity selected; posting is disabled.")}</p>
              <Button onClick={submitMovement} disabled={!actor || !manager}>{ar ? "تسجيل الحركة" : "Post movement"}</Button>
            </div>
          </div>
        </TabsContent>}
      </Tabs>
      {notice && <p role="status" className="text-sm text-muted-foreground">{notice}</p>}
      <section className="flex items-start gap-2 rounded-xl border p-4 text-sm text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-4 shrink-0" />
        <p>{ar ? "كل تصحيح يجب أن يُسجل كحركة عكسية أو تعويضية، وليس بتعديل الرصيد مباشرة. هذه المعاينة لا تنفذ التحويلات بين العقارات أو القيود المحاسبية. الجرد المحلي يسجل لقطة ويشترط اعتمادًا منفصلًا لأي فرق، ولا يغني عن ربط الخادم." : "Corrections must be recorded as linked reversal or compensating movements, never by overwriting balances. This preview does not execute cross-property transfers or accounting postings. Local counts capture snapshots and require separate approval for variances; server integration is still required."}</p>
      </section>
    </main>
  );
}

function Metric({ icon: Icon, label, value }: { icon: typeof Warehouse; label: string; value: number }) {
  return <article className="panel p-4"><div className="flex items-center justify-between"><p className="text-xs text-muted-foreground">{label}</p><Icon className="size-4" /></div><p className="mt-3 text-2xl font-semibold tabular-nums">{value.toLocaleString()}</p></article>;
}

function StockValue({ label, value, testId }: { label: string; value: number; testId?: string }) {
  return <div className="rounded-md bg-muted/40 p-2"><p className="text-[10px] text-muted-foreground">{label}</p><p data-testid={testId} className="mt-1 text-lg font-semibold tabular-nums">{value.toLocaleString()}</p></div>;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block min-w-0"><span className="mb-1 block text-xs font-medium">{label}</span>{children}</label>;
}
