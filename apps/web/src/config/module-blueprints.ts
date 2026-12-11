import type { ModuleKey } from "@/types";
import { MODULES } from "@/config/navigation";

export interface ModuleBlueprint {
  key: ModuleKey;
  purpose: { ar: string; en: string };
  workAreas: { ar: string; en: string }[];
  workflow: { ar: string; en: string }[];
  records: { ar: string; en: string }[];
  dependencies: { ar: string; en: string }[];
}

const item = (ar: string, en: string) => ({ ar, en });

export const MODULE_BLUEPRINTS: Partial<Record<ModuleKey, ModuleBlueprint>> = {
  approvals: {
    key: "approvals", purpose: item("مركز موحّد للطلبات التي تحتاج مراجعة أو تفويضًا، مع فصل مقدم الطلب عن صاحب الاعتماد.", "A shared workspace for requests requiring review or delegation, separating requesters from approvers."),
    workAreas: [item("صندوق الطلبات", "Request inbox"), item("مسارات الاعتماد", "Approval routes"), item("التفويضات المؤقتة", "Temporary delegations"), item("سجل القرارات", "Decision history")],
    workflow: [item("إنشاء الطلب وربطه بنوعه ونطاقه", "Create a request with its type and scope"), item("تحديد المراجع وفق سياسة معتمدة", "Resolve reviewers from an approved policy"), item("مراجعة أو طلب معلومات أو رفض مسبب", "Review, request information, or reject with a reason"), item("تسجيل القرار وإشعار الأطراف", "Record the decision and notify stakeholders")],
    records: [item("طلب اعتماد", "Approval request"), item("خطوة مراجعة", "Review step"), item("تفويض", "Delegation"), item("حدث تدقيق", "Audit event")],
    dependencies: [item("الأشخاص والأدوار ونطاق الشركة/العقار", "People, roles and company/property scope"), item("سياسات الاعتماد وحدود الصلاحيات المعتمدة", "Approved approval policies and authority limits"), item("سجل تدقيق غير قابل للمحو", "Append-only audit history")],
  },
  attendance: {
    key: "attendance", purpose: item("إدارة سجلات حضور الموظفين والاستثناءات والمراجعة، دون افتراض جهاز بصمة أو قواعد خصم.", "Manage employee attendance records and exceptions without assuming a biometric device or deduction rules."),
    workAreas: [item("سجل الحضور اليومي", "Daily attendance register"), item("استيراد ملفات الأجهزة", "Device file imports"), item("الاستثناءات والتصحيحات", "Exceptions and corrections"), item("مراجعة واعتماد السجلات", "Record review and approval")],
    workflow: [item("استقبال سجل يدوي أو ملف مستورد", "Receive a manual record or imported file"), item("مطابقة السجل بالموظف والوردية", "Match the record to an employee and shift"), item("كشف التعارض أو البيانات الناقصة", "Detect conflicts or missing data"), item("مراجعة التصحيح واعتماده مع السبب", "Review and approve corrections with reasons")],
    records: [item("سجل حضور", "Attendance record"), item("دفعة استيراد", "Import batch"), item("استثناء", "Exception"), item("طلب تصحيح", "Correction request")],
    dependencies: [item("ملفات الموظفين والتعيينات", "Employee records and assignments"), item("الورديات والجداول", "Shifts and schedules"), item("صيغة ملف جهاز معتمدة قبل التكامل", "Approved device export format before integration")],
  },
  scheduling: {
    key: "scheduling", purpose: item("تخطيط الورديات وتغطية الأقسام وطلبات التبديل، مع إبقاء قواعد العمل غير المحسومة قابلة للتهيئة.", "Plan shifts, department coverage and swaps while leaving undecided work rules configurable."),
    workAreas: [item("تقويم الورديات", "Shift calendar"), item("احتياج التغطية", "Coverage requirements"), item("طلبات التبديل", "Shift swap requests"), item("تعارضات الجدول", "Schedule conflicts")],
    workflow: [item("إعداد قالب وردية", "Configure a shift template"), item("إنشاء جدول ضمن فترة وعقار وقسم", "Create a schedule for a period, property and department"), item("التحقق من التداخل والتغطية", "Validate overlaps and coverage"), item("مراجعة التبديلات والتغييرات", "Review swaps and changes")],
    records: [item("قالب وردية", "Shift template"), item("جدول موظف", "Employee schedule"), item("طلب تبديل", "Swap request"), item("تغطية قسم", "Department coverage")],
    dependencies: [item("الموظفون والأقسام", "Employees and departments"), item("سياسات العمل المعتمدة", "Approved work policies"), item("الحضور والإجازات عند تفعيلها", "Attendance and leave when enabled")],
  },
  procurement: {
    key: "procurement", purpose: item("إدارة دورة طلب الشراء والمقارنة والاعتماد والاستلام دون اختراع حدود مالية أو موردين.", "Manage requisitions, comparison, approval and receiving without inventing financial limits or suppliers."),
    workAreas: [item("طلبات الشراء", "Purchase requisitions"), item("طلب عروض الأسعار", "Request for quotations"), item("مقارنة العروض", "Quotation comparison"), item("أوامر الشراء والاستلام", "Purchase orders and receiving")],
    workflow: [item("إنشاء طلب احتياج من قسم وعقار", "Create a department/property requisition"), item("جمع عروض الموردين ومقارنتها", "Collect and compare vendor quotations"), item("إرسال الطلب لمسار الاعتماد المعتمد", "Submit through the approved approval route"), item("إصدار أمر شراء ثم تسجيل الاستلام", "Issue a purchase order then record receiving")],
    records: [item("طلب شراء", "Requisition"), item("عرض مورد", "Vendor quotation"), item("أمر شراء", "Purchase order"), item("محضر استلام", "Goods receipt")],
    dependencies: [item("الأقسام ومراكز التكلفة", "Departments and cost centres"), item("الموردون", "Vendors"), item("الموافقات والمخزون والحسابات", "Approvals, inventory and finance")],
  },
  inventory: {
    key: "inventory", purpose: item("تتبع الأصناف والأرصدة والحركات بين المستودعات والأقسام، مع فصل الكمية الفعلية عن المحجوزة والتالفة.", "Track items, balances and movements across stores and departments, separating on-hand, reserved and damaged quantities."),
    workAreas: [item("كتالوج الأصناف ووحدات القياس", "Item catalogue and units of measure"), item("المستودعات ومواقع التخزين", "Warehouses and storage locations"), item("الاستلام والصرف والتحويل", "Receiving, issuing and transfers"), item("الجرد والتسويات", "Stocktakes and adjustments")],
    workflow: [item("تعريف الصنف ووحدة القياس", "Define an item and unit of measure"), item("استلام أو صرف بحركة موثقة", "Receive or issue through a documented movement"), item("تحويل بين المواقع مع تأكيد الاستلام", "Transfer between locations with receipt confirmation"), item("جرد الفعلي ومراجعة الفروقات", "Count physical stock and review variances")],
    records: [item("صنف", "Item"), item("مستودع", "Warehouse"), item("حركة مخزون", "Stock movement"), item("جلسة جرد", "Stocktake session")],
    dependencies: [item("هيكل الشركة والعقارات والأقسام", "Company, property and department structure"), item("المشتريات والاستلام", "Procurement and receiving"), item("سياسة التقييم المحاسبي قبل التفعيل المالي", "Accounting valuation policy before financial activation")],
  },
  foodBeverage: {
    key: "foodBeverage", purpose: item("إدارة منافذ الطعام والشراب والقوائم والطلبات والمطبخ وخدمة الغرف، وربط الاستهلاك بالضيافة والمخزون.", "Manage F&B outlets, menus, orders, kitchen and room service, linking consumption to guest service and inventory."),
    workAreas: [item("المنافذ والطاولات", "Outlets and tables"), item("القوائم والأصناف والإضافات", "Menus, items and modifiers"), item("الطلبات ومحطات التحضير", "Orders and preparation stations"), item("خدمة الغرف والميني بار", "Room service and minibar")],
    workflow: [item("إعداد المنفذ والقائمة وفترات التقديم", "Configure outlet, menu and service periods"), item("استقبال الطلب وتأكيد عناصره", "Receive an order and confirm its items"), item("توجيه الأصناف لمحطات التحضير", "Route items to preparation stations"), item("تسليم الطلب وربطه بحساب الضيف أو المنفذ", "Deliver the order and link it to the guest folio or outlet")],
    records: [item("منفذ", "Outlet"), item("صنف قائمة", "Menu item"), item("طلب", "Order"), item("تذكرة مطبخ", "Kitchen ticket")],
    dependencies: [item("كتالوج الخدمات والضيوف والحجوزات", "Service catalogue, guests and reservations"), item("المخزون والوصفات", "Inventory and recipes"), item("Folio وسياسة الضرائب والأسعار المعتمدة", "Folio and approved tax/pricing policies")],
  },
  groupBookings: {
    key: "groupBookings", purpose: item("إدارة حجوزات المجموعات والحصص المحجوزة والعقود المؤسسية دون تجاوز قواعد التوافر الأساسية.", "Manage group blocks, room allocations and corporate agreements without bypassing core availability rules."),
    workAreas: [item("ملفات المجموعات", "Group profiles"), item("حصة الغرف وتوزيعها", "Room blocks and allocation"), item("قوائم النزلاء", "Rooming lists"), item("العقود والحسابات المؤسسية", "Contracts and corporate accounts")],
    workflow: [item("إنشاء مجموعة وتحديد تواريخها", "Create a group and define its dates"), item("طلب حصة غرف مرتبطة بالتوافر", "Request a room block against availability"), item("استلام قائمة النزلاء وتوزيع الغرف", "Receive rooming list and assign rooms"), item("متابعة التعديلات والإطلاق والإغلاق", "Track amendments, release and closure")],
    records: [item("مجموعة", "Group"), item("حصة غرف", "Room block"), item("قائمة نزلاء", "Rooming list"), item("حساب شركة", "Corporate account")],
    dependencies: [item("المخزون والتوافر والحجوزات", "Inventory, availability and reservations"), item("خطط الأسعار والعقود", "Rate plans and contracts"), item("Folio والفوترة المؤسسية", "Folio and corporate billing")],
  },
  guestPortal: {
    key: "guestPortal", purpose: item("بوابة ويب للنزيل تعرض إقامته وخدمات العقار بعد التحقق الآمن من سياق الإقامة.", "A guest web portal for stay details and property services after secure stay-context verification."),
    workAreas: [item("التحقق من الإقامة", "Stay verification"), item("ملخص الحجز والإقامة", "Reservation and stay summary"), item("طلب الخدمات", "Service requests"), item("تفضيلات ومعلومات النزيل", "Guest preferences and information")],
    workflow: [item("التحقق من رمز أو وسيلة معتمدة", "Verify through an approved code or method"), item("تحميل بيانات الإقامة المصرح بها فقط", "Load only authorized stay information"), item("إرسال طلب مرتبط بالعقار والغرفة والإقامة", "Submit a request linked to property, room and stay"), item("متابعة الحالة وإغلاق الوصول بانتهاء الإقامة", "Track status and end access when the stay ends")],
    records: [item("جلسة بوابة", "Portal session"), item("رمز تحقق", "Verification token"), item("طلب نزيل", "Guest request"), item("موافقة خصوصية", "Privacy consent")],
    dependencies: [item("حجز وإقامة مؤكدة", "Confirmed reservation and stay"), item("خدمات العقار المفعّلة", "Enabled property services"), item("الهوية والخصوصية وسجل الوصول", "Identity, privacy and access audit")],
  },
  guestMessaging: {
    key: "guestMessaging", purpose: item("إدارة محادثات النزيل عبر القنوات المعتمدة مع سجل موافقات وخصوصية واضح.", "Manage guest conversations across approved channels with explicit consent and privacy history."),
    workAreas: [item("صندوق المحادثات", "Conversation inbox"), item("توزيع المحادثات", "Conversation assignment"), item("قوالب الرسائل", "Message templates"), item("سجل القنوات والموافقات", "Channel and consent history")],
    workflow: [item("بدء محادثة من قناة مسموح بها", "Start a conversation through an allowed channel"), item("ربطها بالنزيل أو الإقامة عند التحقق", "Link to a guest or stay when verified"), item("توزيعها ومتابعة الردود", "Assign and track responses"), item("إغلاقها وحفظ سجل الوصول", "Close and retain access history")],
    records: [item("محادثة", "Conversation"), item("رسالة", "Message"), item("قناة", "Channel"), item("سجل موافقة", "Consent record")],
    dependencies: [item("بوابة النزيل وملف النزيل", "Guest portal and guest profile"), item("مزود اتصال معتمد", "Approved communications provider"), item("سياسات الخصوصية والاحتفاظ", "Privacy and retention policies")],
  },
  loyalty: {
    key: "loyalty", purpose: item("إدارة العضويات والمزايا والمكافآت وفق برنامج يتم اعتماده لاحقًا، دون إنشاء قيمة نقاط افتراضية.", "Manage memberships, benefits and rewards under a separately approved programme, without inventing point values."),
    workAreas: [item("ملفات العضوية", "Membership profiles"), item("شرائح ومزايا البرنامج", "Programme tiers and benefits"), item("حركة النقاط", "Points ledger"), item("استبدال المكافآت", "Reward redemption")],
    workflow: [item("تسجيل عضوية بموافقة واضحة", "Enroll with explicit consent"), item("تسجيل حركة نقاط بمصدر قابل للتتبع", "Record points with a traceable source"), item("التحقق من أهلية الميزة", "Validate benefit eligibility"), item("اعتماد الاستبدال وتسجيله", "Approve and record redemption")],
    records: [item("عضوية", "Membership"), item("شريحة", "Tier"), item("حركة نقاط", "Points transaction"), item("استبدال", "Redemption")],
    dependencies: [item("ملف النزيل والموافقات", "Guest profile and consent"), item("سياسة برنامج معتمدة", "Approved programme policy"), item("الحجوزات والفواتير عند احتساب الاستحقاق", "Reservations and folios where earning applies")],
  },
  ownerReports: {
    key: "ownerReports", purpose: item("عرض تقارير المالك المصرح بها فقط مع فصل بيانات العقار عن بيانات الشركة والضيوف.", "Present only authorized owner reports while separating property, company and guest data."),
    workAreas: [item("ملخص الأداء", "Performance summary"), item("تقارير الإيرادات والمصروفات", "Revenue and expense reports"), item("تقارير الإشغال", "Occupancy reports"), item("المستندات والتقارير الدورية", "Statements and periodic reports")],
    workflow: [item("تحديد نطاق الملكية والعقار", "Resolve ownership and property scope"), item("تجميع بيانات معتمدة ومطابقة", "Aggregate approved and reconciled data"), item("مراجعة الصلاحيات قبل العرض", "Authorize before display"), item("تصدير نسخة مؤرخة وموسومة", "Export a dated and labelled copy")],
    records: [item("صلاحية مالك", "Owner entitlement"), item("لقطة تقرير", "Report snapshot"), item("كشف مالي", "Financial statement"), item("سجل تصدير", "Export record")],
    dependencies: [item("بيانات مالية وتقارير موحدة", "Unified finance and reporting data"), item("ملكية ونطاق وصول موثقان", "Verified ownership and access scope"), item("تسوية ومراجعة الأرقام", "Reconciliation and review")],
  },
  auditCompliance: {
    key: "auditCompliance", purpose: item("سجل مركزي للأحداث والضوابط والأدلة، مع عدم الادعاء بالامتثال القانوني قبل مراجعة متخصصة.", "A central record of events, controls and evidence without claiming legal compliance before specialist review."),
    workAreas: [item("سجل الأحداث", "Event register"), item("مراجعات الضوابط", "Control reviews"), item("الأدلة والمرفقات", "Evidence and attachments"), item("الملاحظات والإجراءات التصحيحية", "Findings and corrective actions")],
    workflow: [item("تحديد الضابط ونطاقه", "Define a control and its scope"), item("جمع أدلة مرتبطة بمصدرها", "Collect evidence with source references"), item("تسجيل نتيجة المراجعة", "Record review outcome"), item("متابعة الإجراء التصحيحي وإغلاقه", "Track corrective action to closure")],
    records: [item("حدث تدقيق", "Audit event"), item("ضابط", "Control"), item("دليل", "Evidence"), item("إجراء تصحيحي", "Corrective action")],
    dependencies: [item("سجل أحداث خادمي غير قابل للمحو", "Append-only server audit events"), item("إدارة المستندات", "Document management"), item("سياسات معتمدة ومراجعة قانونية", "Approved policies and legal review")],
  },
  integrations: {
    key: "integrations", purpose: item("كتالوج لإدارة الأنظمة الخارجية ومفاتيحها وحالة المزامنة بأمان، دون كشف الأسرار في المتصفح.", "Catalogue external systems, credentials and sync health securely without exposing secrets in the browser."),
    workAreas: [item("كتالوج الموصلات", "Connector catalogue"), item("إعدادات الربط", "Connection configuration"), item("سجل المزامنة", "Sync history"), item("الأخطاء وإعادة المحاولة", "Failures and retries")],
    workflow: [item("اختيار موصل معتمد", "Select an approved connector"), item("إعداد بيانات الربط على الخادم", "Configure credentials server-side"), item("اختبار الاتصال وتسجيل النتيجة", "Test connection and record the result"), item("مراقبة المزامنة والتعامل مع الفشل", "Monitor sync and handle failures")],
    records: [item("موصل", "Connector"), item("إعداد اتصال", "Connection configuration"), item("دفعة مزامنة", "Sync batch"), item("حدث تكامل", "Integration event")],
    dependencies: [item("خدمة خلفية وأسرار مُدارة", "Backend service and managed secrets"), item("عقود مزودين موثقة", "Documented provider contracts"), item("سجل تدقيق ومراقبة", "Audit and monitoring")],
  },
  analytics: {
    key: "analytics", purpose: item("لوحات تحليلية مشتقة من مصادر تشغيلية ومالية موحدة مع توضيح التعريفات والفترات.", "Provide analytics derived from unified operational and financial sources with explicit metric definitions and periods."),
    workAreas: [item("لوحات المؤشرات", "KPI dashboards"), item("تحليل الاتجاهات", "Trend analysis"), item("المقارنة بين العقارات", "Property comparison"), item("تعريف المقاييس", "Metric definitions")],
    workflow: [item("اختيار نطاق وفترة التقرير", "Select report scope and period"), item("تحميل مؤشرات من مصدر معتمد", "Load metrics from an approved source"), item("عرض تعريف وطريقة احتساب المؤشر", "Show metric definition and calculation"), item("التعمق إلى السجلات المصرح بها", "Drill into authorized source records")],
    records: [item("تعريف مؤشر", "Metric definition"), item("لقطة تحليل", "Analytics snapshot"), item("مرشح تقرير", "Report filter"), item("مصدر بيانات", "Data source")],
    dependencies: [item("مصادر تشغيل ومالية موحدة", "Unified operational and financial sources"), item("تعريفات KPI معتمدة", "Approved KPI definitions"), item("صلاحيات نطاق المحفظة", "Portfolio scope permissions")],
  },
  assetsFacilities: {
    key: "assetsFacilities", purpose: item("تسجيل الأصول والمرافق ومواقعها ودورات الفحص والصيانة طوال عمر الأصل.", "Register assets and facilities, their locations, inspections and maintenance lifecycle."),
    workAreas: [item("سجل الأصول", "Asset register"), item("مواقع الأصول", "Asset locations"), item("الفحوصات الدورية", "Scheduled inspections"), item("دورة حياة الأصل", "Asset lifecycle")],
    workflow: [item("تسجيل الأصل ورقمه وموقعه", "Register an asset, identifier and location"), item("تحديد خطة فحص معتمدة", "Assign an approved inspection plan"), item("تسجيل الحالة والعيوب", "Record condition and defects"), item("فتح أمر صيانة أو إحلال عند الحاجة", "Raise maintenance or replacement when needed")],
    records: [item("أصل", "Asset"), item("موقع", "Location"), item("فحص", "Inspection"), item("تاريخ صيانة", "Maintenance history")],
    dependencies: [item("هيكل العقار والمباني والغرف", "Property, building and room structure"), item("الصيانة والمخزون وقطع الغيار", "Maintenance, inventory and spare parts"), item("سياسة رسملة وإهلاك معتمدة عند الحاجة", "Approved capitalization and depreciation policy when needed")],
  },
  safety: {
    key: "safety", purpose: item("توثيق مخاطر السلامة والحوادث والتفتيش والإجراءات الوقائية، دون التحكم في أنظمة السلامة المادية.", "Document safety risks, incidents, inspections and preventive actions without controlling physical safety systems."),
    workAreas: [item("سجل المخاطر", "Risk register"), item("الحوادث والبلاغات", "Incidents and reports"), item("جولات التفتيش", "Inspections"), item("خطط الإجراءات", "Action plans")],
    workflow: [item("تسجيل خطر أو حادث وموقعه", "Record a risk or incident and location"), item("تحديد درجة وخطة مراجعة معتمدة", "Apply an approved severity and review plan"), item("إسناد إجراء وقائي أو تصحيحي", "Assign preventive or corrective action"), item("توثيق الإغلاق والأدلة", "Document closure and evidence")],
    records: [item("خطر", "Risk"), item("حادث", "Incident"), item("فحص سلامة", "Safety inspection"), item("إجراء", "Action")],
    dependencies: [item("هيكل المرافق والأصول", "Facility and asset structure"), item("سياسات الطوارئ المعتمدة", "Approved emergency policies"), item("مراجعة مسؤول سلامة مختص", "Qualified safety officer review")],
  },
  sustainability: {
    key: "sustainability", purpose: item("متابعة استهلاك الطاقة والمياه والنفايات ومؤشرات الاستدامة بناءً على بيانات موثوقة.", "Track energy, water, waste and sustainability indicators using reliable source data."),
    workAreas: [item("قراءات العدادات", "Meter readings"), item("استهلاك الطاقة والمياه", "Energy and water use"), item("النفايات وإعادة التدوير", "Waste and recycling"), item("مؤشرات الأداء", "Performance indicators")],
    workflow: [item("تعريف مصدر القياس ووحدته", "Define measurement source and unit"), item("استيراد أو تسجيل قراءة مؤرخة", "Import or record a dated reading"), item("التحقق من القيم والشذوذ", "Validate values and anomalies"), item("مراجعة الاتجاهات والإجراءات", "Review trends and actions")],
    records: [item("عداد", "Meter"), item("قراءة", "Reading"), item("فئة نفايات", "Waste category"), item("مؤشر استدامة", "Sustainability metric")],
    dependencies: [item("بيانات المرافق ومصادر القياس", "Facilities and measurement sources"), item("تعريف وحدات القياس", "Measurement unit definitions"), item("مراجعة منهجية المؤشرات", "Metric methodology review")],
  },
  vendorManagement: {
    key: "vendorManagement", purpose: item("إدارة ملفات الموردين وتأهيلهم وعقودهم وتقييمهم وربطهم بالمشتريات.", "Manage vendor profiles, qualification, contracts and performance linked to procurement."),
    workAreas: [item("دليل الموردين", "Vendor directory"), item("التأهيل والمستندات", "Qualification and documents"), item("العقود والتجديد", "Contracts and renewals"), item("تقييم الأداء", "Performance reviews")],
    workflow: [item("تسجيل مورد وبياناته الأساسية", "Register a vendor and core details"), item("جمع مستندات التأهيل ومراجعتها", "Collect and review qualification documents"), item("اعتماد المورد وفق سياسة محددة", "Approve the vendor under a defined policy"), item("متابعة العقد والأداء والتجديد", "Track contract, performance and renewal")],
    records: [item("مورد", "Vendor"), item("ملف تأهيل", "Qualification file"), item("عقد", "Contract"), item("تقييم", "Evaluation")],
    dependencies: [item("المشتريات والموافقات", "Procurement and approvals"), item("إدارة المستندات", "Document management"), item("سياسة تعاقد ومراجعة قانونية", "Contracting policy and legal review")],
  },
  directBooking: {
    key: "directBooking", purpose: item("إدارة صفحات الحجز المباشر ومحتوى العقار والتوافر والعروض المعتمدة.", "Manage direct booking pages, property content, availability and approved offers."),
    workAreas: [item("صفحة العقار والمحتوى", "Property page and content"), item("أنواع الإقامة والصور", "Accommodation types and media"), item("بحث التوافر", "Availability search"), item("طلبات الحجز", "Booking enquiries")],
    workflow: [item("إعداد محتوى منشور للعقار", "Prepare publishable property content"), item("قراءة التوافر وخطط الأسعار المعتمدة", "Read availability and approved rate plans"), item("استقبال طلب حجز", "Receive a booking request"), item("تحويله لمسار الحجز الأساسي", "Route it into the core reservation workflow")],
    records: [item("صفحة عقار", "Property page"), item("محتوى منشور", "Published content"), item("طلب حجز مباشر", "Direct booking request"), item("نسخة عرض", "Offer version")],
    dependencies: [item("العقار والكتالوج والإقامة", "Property, catalogue and accommodation"), item("التوافر وخطط أسعار منشورة", "Availability and published rate plans"), item("سياسة الخصوصية والشروط", "Privacy and terms policy")],
  },
  contactCenter: {
    key: "contactCenter", purpose: item("مساحة عمل لموظفي الاتصال لتسجيل الاستفسارات ومتابعتها وتحويلها للحجز أو القسم المختص.", "An agent workspace to capture enquiries, follow up and route them to reservations or the right team."),
    workAreas: [item("قائمة الاتصالات", "Contact queue"), item("ملف المتصل", "Caller profile"), item("متابعة الطلبات", "Enquiry follow-up"), item("أداء الفريق", "Team performance")],
    workflow: [item("تسجيل اتصال وارد أو صادر", "Record an inbound or outbound contact"), item("التحقق من هوية المتصل بالحد الأدنى", "Verify caller identity with data minimization"), item("تسجيل طلب أو ربطه بحجز", "Capture an enquiry or link a reservation"), item("تحويله ومتابعة النتيجة", "Route it and track the outcome")],
    records: [item("تفاعل اتصال", "Contact interaction"), item("طلب استفسار", "Enquiry"), item("مهمة متابعة", "Follow-up task"), item("تسجيل مكالمة عند السماح", "Call recording where permitted")],
    dependencies: [item("الحجوزات وملف النزيل", "Reservations and guest profile"), item("مزود اتصالات وسياسة تسجيل معتمدة", "Telephony provider and approved recording policy"), item("الصلاحيات والخصوصية", "Access permissions and privacy")],
  },
  privacy: {
    key: "privacy", purpose: item("إدارة تفضيلات الخصوصية والموافقات وطلبات أصحاب البيانات وفترات الاحتفاظ وفق سياسات معتمدة.", "Manage privacy preferences, consent, data-subject requests and retention under approved policies."),
    workAreas: [item("سجل الموافقات", "Consent register"), item("طلبات أصحاب البيانات", "Data-subject requests"), item("قواعد الاحتفاظ", "Retention rules"), item("تقييد الوصول", "Access restrictions")],
    workflow: [item("تسجيل الغرض والأساس المعتمد", "Record purpose and approved basis"), item("التقاط أو تحديث الموافقة عند الحاجة", "Capture or update consent where required"), item("استقبال طلب صاحب البيانات والتحقق منه", "Receive and verify a data-subject request"), item("تنفيذ الطلب بمراجعة موثقة", "Fulfil the request with documented review")],
    records: [item("موافقة", "Consent"), item("طلب خصوصية", "Privacy request"), item("قاعدة احتفاظ", "Retention rule"), item("سجل وصول", "Access log")],
    dependencies: [item("ملفات الضيوف والموظفين", "Guest and employee records"), item("إدارة الهوية وسجل الوصول", "Identity and access audit"), item("سياسات معتمدة ومراجعة قانونية", "Approved policies and legal review")],
  },
  documents: {
    key: "documents", purpose: item("مستودع منظم للمستندات والسياسات والسجلات مع نسخ وإصدارات وصلاحيات وصول.", "A structured repository for documents, policies and records with versions and access controls."),
    workAreas: [item("مكتبة المستندات", "Document library"), item("السياسات والإجراءات", "Policies and procedures"), item("الإصدارات والمراجعات", "Versions and reviews"), item("محاضر الاعتماد", "Approval minutes")],
    workflow: [item("إنشاء سجل مستند وتصنيفه", "Create and classify a document record"), item("رفع نسخة وفحص بياناتها", "Upload and validate a version"), item("مراجعة واعتماد النسخة", "Review and approve the version"), item("توزيعها وتسجيل الاطلاع", "Distribute and record acknowledgement")],
    records: [item("مستند", "Document"), item("نسخة", "Version"), item("تصنيف", "Classification"), item("إقرار اطلاع", "Acknowledgement")],
    dependencies: [item("مخزن ملفات آمن", "Secure file storage"), item("الصلاحيات والخصوصية", "Permissions and privacy"), item("الموافقات وسجل التدقيق", "Approvals and audit trail")],
  },
};

export const CATALOGUE_MODULE_KEYS = MODULES.filter(module=>module.catalogue).map(module=>module.key);
export const PLANNED_MODULE_KEYS = MODULES.filter(module=>module.status==="planned").map(module=>module.key);

/** Explicit navigation relationships between modules; these are not permission grants. */
export const MODULE_RELATIONSHIPS: Partial<Record<ModuleKey, ModuleKey[]>> = {
  approvals: ["peopleAccess", "centralDepartments", "documents", "auditCompliance"],
  attendance: ["peopleAccess", "scheduling", "hr"],
  scheduling: ["peopleAccess", "attendance", "hr"],
  procurement: ["inventory", "vendorManagement", "approvals", "documents"],
  inventory: ["procurement", "foodBeverage", "assetsFacilities", "reports"],
  foodBeverage: ["inventory", "folios", "guestServices", "reservations"],
  groupBookings: ["reservations", "folios", "revenueManagement", "companyPortfolio"],
  guestPortal: ["reservations", "guestServices", "guestMessaging", "privacy"],
  guestMessaging: ["guestPortal", "contactCenter", "privacy", "documents"],
  loyalty: ["guestPortal", "reservations", "guestMessaging"],
  ownerReports: ["reports", "folios", "companyPortfolio", "analytics"],
  auditCompliance: ["privacy", "documents", "peopleAccess", "approvals"],
  integrations: ["platformControl", "analytics", "auditCompliance"],
  analytics: ["reports", "ownerReports", "inventory", "revenueManagement"],
  assetsFacilities: ["maintenance", "inventory", "safety", "sustainability"],
  safety: ["assetsFacilities", "documents", "auditCompliance", "maintenance"],
  sustainability: ["assetsFacilities", "analytics", "reports"],
  vendorManagement: ["procurement", "documents", "approvals"],
  directBooking: ["reservations", "revenueManagement", "guestPortal"],
  contactCenter: ["reservations", "guestMessaging", "guestServices", "peopleAccess"],
  privacy: ["peopleAccess", "guestPortal", "guestMessaging", "documents"],
  documents: ["approvals", "privacy", "auditCompliance", "vendorManagement"],
};
