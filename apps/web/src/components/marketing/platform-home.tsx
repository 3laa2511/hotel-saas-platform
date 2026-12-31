import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowUpRight,
  BedDouble,
  Building2,
  CalendarDays,
  CalendarRange,
  ChartNoAxesCombined,
  Check,
  ChevronDown,
  ClipboardCheck,
  ConciergeBell,
  Globe2,
  KeyRound,
  Languages,
  Layers3,
  ListChecks,
  LockKeyhole,
  Menu,
  MessageSquareText,
  Moon,
  PackageCheck,
  ReceiptText,
  ShieldCheck,
  Sparkles,
  Sun,
  UserRound,
  UsersRound,
  Wallet,
  WashingMachine,
  Wrench,
  X,
  Megaphone,
  Coffee,
  type LucideIcon,
} from "lucide-react";
import { BrandMark } from "@/components/common/brand-mark";
import { usePreferences } from "@/providers/preferences-provider";

type Copy = [string, string];
type Module = {
  icon: LucideIcon;
  area: "hotel" | "guest" | "business";
  title: Copy;
  description: Copy;
  features: Copy[];
};
const modules: Module[] = [
  {
    icon: Building2,
    area: "hotel",
    title: ["إعداد الفندق الذكي", "Smart Hotel Builder"],
    description: [
      "جهّز الفندق حسب مبانيه وأدواره ووحداته الفعلية، دون إدخال كل غرفة من الصفر.",
      "Configure buildings, floors and room types around your actual property.",
    ],
    features: [
      ["توزيع الغرف والإضافة الجماعية", "Bulk room distribution"],
      ["تركيبات الأسرة والمرافق", "Bed configurations & amenities"],
      ["استيراد Excel وCSV ومسودات الخادم", "Excel/CSV import & server drafts"],
    ],
  },
  {
    icon: CalendarDays,
    area: "hotel",
    title: ["الحجوزات والاستقبال", "Reservations & front desk"],
    description: [
      "نظّم الحجز من أول استفسار حتى تسجيل الوصول والمغادرة.",
      "Manage the reservation journey from enquiry to check-out.",
    ],
    features: [
      ["حجوزات فردية وجماعية وتقويم الإشغال", "Individual/group booking & occupancy calendar"],
      ["تسجيل الوصول والمغادرة وإدارة الإقامات", "Check-in, check-out & stay management"],
      ["تعديل الحجوزات والإلغاءات وفق الصلاحيات", "Permission-controlled changes & cancellations"],
    ],
  },
  {
    icon: BedDouble,
    area: "hotel",
    title: ["الغرف والأسعار", "Rooms & rates"],
    description: [
      "اعرف حالة كل وحدة وحدد الأسعار المتاحة لكل نوع خلال فترات الإقامة.",
      "See unit availability and manage type rates by stay period.",
    ],
    features: [
      ["مخطط الوحدات وحالات الجاهزية", "Room board & readiness"],
      ["أسعار شاملة الضرائب واعتماد الأسعار", "Tax-inclusive rates & approval"],
      ["حدود إشغال البالغين والأطفال", "Adult & child occupancy limits"],
    ],
  },
  {
    icon: WashingMachine,
    area: "hotel",
    title: ["الإشراف الداخلي", "Housekeeping"],
    description: [
      "وزّع مهام التنظيف وتابع جاهزية الغرف وتسليمها للاستقبال.",
      "Assign cleaning work and follow room readiness through handover.",
    ],
    features: [
      ["توزيع المهام على العاملين أو الفرق", "Individual and team assignments"],
      ["تسجيل الاستلام والإنجاز والتحقق", "Task acceptance, completion & inspection"],
      ["متابعة الأداء وإعادة التنظيف", "Performance and recleaning"],
    ],
  },
  {
    icon: Wrench,
    area: "hotel",
    title: ["الصيانة والتشغيل", "Maintenance & operations"],
    description: [
      "حوّل الأعطال والبلاغات إلى مهام قابلة للمتابعة مع سجل واضح.",
      "Turn faults and incidents into trackable work orders.",
    ],
    features: [
      ["أوامر الصيانة وأولويات البلاغات", "Work orders & priority"],
      ["تعيين المختص ومتابعة الاستجابة", "Technician assignment & response"],
      ["متابعة حالة الغرفة وسجل الأعمال", "Room status & work history"],
    ],
  },
  {
    icon: ConciergeBell,
    area: "guest",
    title: ["خدمات النزلاء", "Guest services"],
    description: [
      "اربط طلبات النزلاء بتشغيل الفندق والفرق المسؤولة عن تنفيذها.",
      "Connect guest requests with hotel teams responsible for fulfilment.",
    ],
    features: [
      ["طلبات الخدمة والنظافة والصيانة", "Service, cleaning & maintenance requests"],
      ["متابعة التسليم والإلغاءات", "Fulfilment and cancellation tracking"],
      ["المستهلكات والأصناف متعددة الطلبات", "Consumables & multi-item orders"],
    ],
  },
  {
    icon: Globe2,
    area: "guest",
    title: ["بوابة الحجز والإقامة", "Guest booking portal"],
    description: [
      "امنح النزيل مساحة مستقلة لاكتشاف الفنادق وإدارة حسابه وإقاماته.",
      "Give guests a separate space to discover hotels and manage stays.",
    ],
    features: [
      ["صور الفنادق والمرافق والعروض", "Hotel galleries, amenities & offers"],
      ["طلبات الحجز والمفضلات والإقامات السابقة", "Booking requests, favourites & past stays"],
      ["الدفع عند الاستقبال أو التحويل البنكي", "Reception payment or bank transfer"],
    ],
  },
  {
    icon: MessageSquareText,
    area: "guest",
    title: ["الرسائل والشكاوى", "Messaging & feedback"],
    description: [
      "تواصل مع النزيل من خلال قنوات خاصة مرتبطة بالجهة المسؤولة.",
      "Communicate with guests through private, destination-specific channels.",
    ],
    features: [
      ["التواصل مع الاستقبال والإدارة", "Reception and management messaging"],
      ["البلاغات والشكاوى الخاصة", "Private complaints and incidents"],
      ["إشعارات الطلبات والرسائل", "Request and message notifications"],
    ],
  },
  {
    icon: Megaphone,
    area: "guest",
    title: ["العروض وعلاقات النزلاء", "Offers & guest CRM"],
    description: [
      "احتفظ بسجل النزلاء المصرح لك بالوصول إليه وقدم عروضًا ذات صلة.",
      "Maintain authorized guest profiles and deliver relevant offers.",
    ],
    features: [
      ["ملف النزيل والإقامات المتكررة", "Guest profiles & returning stays"],
      ["العروض والحملات للمشتركين", "Offers & opt-in campaigns"],
      ["تتبع التفاعل ونسب الإحالة", "Interaction and attribution tracking"],
    ],
  },
  {
    icon: Wallet,
    area: "business",
    title: ["المالية والحسابات", "Finance & accounting"],
    description: [
      "تابع التحصيل والمصروفات وأرصدة التشغيل من نفس المنصة.",
      "Track collections, expenses and operational balances in one platform.",
    ],
    features: [
      ["حسابات النزلاء وورديات الصندوق", "Guest folios & cashier shifts"],
      ["المدفوعات والاستردادات والأرصدة", "Payments, refunds & balances"],
      ["تقارير الإيرادات والمصروفات", "Revenue and expense reports"],
    ],
  },
  {
    icon: UsersRound,
    area: "business",
    title: ["الموارد البشرية", "People & workforce"],
    description: [
      "أدر حسابات الموظفين وأدوارهم وبياناتهم التشغيلية ضمن نطاق الفندق.",
      "Manage workforce accounts, roles and employment records within scope.",
    ],
    features: [
      ["ملفات الموظفين والصلاحيات", "Employee profiles & access"],
      ["الحضور والورديات والإجازات", "Attendance, shifts & leave"],
      ["الرواتب والمهام المسندة", "Payroll & assigned tasks"],
    ],
  },
  {
    icon: PackageCheck,
    area: "business",
    title: ["المشتريات والمخزون", "Procurement & inventory"],
    description: [
      "اربط احتياجات الفندق بالموردين والمخازن وحركة الأصناف.",
      "Connect property needs with suppliers, warehouses and stock movement.",
    ],
    features: [
      ["الموردون وطلبات الشراء وعروض الأسعار", "Suppliers, requisitions & quotations"],
      ["الاستلام والفحص وحركة المخزون", "Receiving, inspection & stock movement"],
      ["الجرد والمرتجعات ومستندات الموردين", "Stocktaking, returns & supplier records"],
    ],
  },
  {
    icon: Coffee,
    area: "business",
    title: ["الأغذية والمشروبات", "Food & beverage"],
    description: [
      "تابع أصناف الضيافة والطلبات المرتبطة بالغرف وحركة المستهلكات.",
      "Track hospitality items, room orders and consumable movements.",
    ],
    features: [
      ["الأصناف والوصفات والتكاليف", "Items, recipes & costs"],
      ["طلبات الغرف والتسليم والإلغاء", "Room orders, delivery & cancellation"],
      ["تقارير الاستهلاك اليومي والشهري", "Daily and monthly consumption reports"],
    ],
  },
  {
    icon: ChartNoAxesCombined,
    area: "business",
    title: ["التقارير والإدارة المركزية", "Reports & head office"],
    description: [
      "احصل على رؤية واضحة على الفنادق والشركات التي تديرها وفق صلاحياتك.",
      "Follow authorized properties and companies from a central workspace.",
    ],
    features: [
      ["التقارير المالية والتشغيلية", "Financial and operational reporting"],
      ["إدارة محفظة الفنادق والفروع", "Property and branch portfolio"],
      ["سجل النشاط والموافقات", "Activity and authorization records"],
    ],
  },
];

const portals = [
  {
    icon: Layers3,
    title: ["صاحب المنصة", "Platform owner"],
    body: [
      "إنشاء الشركات والفنادق وإدارة حسابات وصلاحيات المنصة.",
      "Provision companies and hotels, manage platform accounts and access.",
    ],
    to: "/platform/login",
    label: ["دخول صاحب المنصة", "Platform login"],
  },
  {
    icon: Building2,
    title: ["إدارة الفندق والشركة", "Hotel & company management"],
    body: [
      "إدارة التشغيل اليومي والموظفين والأسعار والمالية بحسب الصلاحية.",
      "Manage operations, staff, rates and finance within assigned scope.",
    ],
    to: "/management/login",
    label: ["دخول الإدارة", "Management login"],
  },
  {
    icon: UsersRound,
    title: ["فريق العمل", "Hotel team"],
    body: [
      "مساحة للموظف لمتابعة المهام والطلبات والورديات حسب دوره.",
      "A role-based workspace for tasks, requests and shifts.",
    ],
    to: "/staff/login",
    label: ["دخول الموظفين", "Staff login"],
  },
  {
    icon: UserRound,
    title: ["النزيل", "Guest"],
    body: [
      "اكتشف الفنادق والعروض وتابع طلبات الحجز والإقامة والخدمات.",
      "Discover hotels and offers, manage booking requests, stays and services.",
    ],
    to: "/guest/login",
    label: ["دخول النزلاء", "Guest login"],
  },
] as const;

export function PlatformHome() {
  const { locale, toggleLocale, theme, toggleTheme } = usePreferences();
  const ar = locale === "ar";
  const t = (a: string, b: string) => (ar ? a : b);
  const pick = (v: Copy | readonly [string, string]) => v[ar ? 0 : 1];
  const [navOpen, setNavOpen] = useState(false);
  const [filter, setFilter] = useState<"all" | Module["area"]>("all");
  const filtered = filter === "all" ? modules : modules.filter((x) => x.area === filter);
  const sections = [
    ["#platform", t("النظام", "Platform")],
    ["#features", t("المزايا", "Features")],
    ["#workflow", t("رحلة التشغيل", "Workflow")],
    ["#portals", t("البوابات", "Portals")],
  ] as const;
  return (
    <div className="marketing-home" dir={ar ? "rtl" : "ltr"}>
      <a className="mh-skip" href="#main-content">
        {t("انتقل إلى المحتوى", "Skip to content")}
      </a>
      <header className="mh-header">
        <div className="mh-container mh-nav">
          <Link to="/" className="mh-brand" aria-label="HospitalityOS">
            <BrandMark className="mh-mark" />
            <span dir="ltr">
              Hospitality<span className="mh-brand-accent">OS</span>
            </span>
          </Link>
          <nav className="mh-desktop-nav" aria-label={t("القائمة الرئيسية", "Main navigation")}>
            {sections.map(([href, label]) => (
              <a key={href} href={href}>
                {label}
              </a>
            ))}
          </nav>
          <div className="mh-nav-actions">
            <button
              type="button"
              className="mh-icon-button mh-language"
              onClick={toggleLocale}
              aria-label={t("تغيير اللغة إلى الإنجليزية", "Switch language to Arabic")}
            >
              <Languages size={18} />
              <span dir="ltr">{ar ? "EN" : "ع"}</span>
            </button>
            <button
              type="button"
              className="mh-icon-button mh-theme"
              onClick={toggleTheme}
              aria-label={t("تغيير المظهر", "Toggle theme")}
            >
              {theme === "dark" ? <Sun size={19} /> : <Moon size={19} />}
            </button>
            <Link className="mh-btn mh-btn-primary mh-header-cta" to="/management/login">
              {t("دخول الإدارة", "Management login")}
              <ArrowUpRight size={16} />
            </Link>
            <button
              type="button"
              className="mh-icon-button mh-menu-toggle"
              aria-expanded={navOpen}
              aria-controls="mh-mobile-nav"
              aria-label={t("قائمة التنقل", "Navigation menu")}
              onClick={() => setNavOpen((v) => !v)}
            >
              {navOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
        {navOpen && (
          <nav
            id="mh-mobile-nav"
            className="mh-mobile-nav"
            aria-label={t("التنقل على الهاتف", "Mobile navigation")}
          >
            {sections.map(([href, label]) => (
              <a key={href} href={href} onClick={() => setNavOpen(false)}>
                {label}
              </a>
            ))}
            <Link to="/management/login" onClick={() => setNavOpen(false)}>
              {t("دخول الإدارة", "Management login")}
            </Link>
            <Link to="/book" onClick={() => setNavOpen(false)}>
              {t("استكشف الفنادق", "Explore hotels")}
            </Link>
          </nav>
        )}
      </header>
      <main id="main-content" tabIndex={-1}>
        <section id="platform" className="mh-hero mh-container">
          <div className="mh-hero-copy">
            <span className="mh-eyebrow">
              <span className="mh-dot" />
              {t("منصة إدارة الضيافة المتكاملة", "Integrated hospitality management")}
            </span>
            <h1>
              {t("أدر فندقك.", "Run your hotel.")}
              <br />
              <span>{t("ارتقِ بتجربة ضيوفك.", "Elevate every stay.")}</span>
            </h1>
            <p>
              {t(
                "من إعداد المباني والغرف إلى الاستقبال والحجوزات وخدمات النزلاء والمالية. اربط كل أقسام الفندق في منصة واحدة، مع وصول مخصص لكل فريق.",
                "From property setup and reservations to front desk, guest services and finance. Connect every part of your hotel in one platform, with dedicated access for each team.",
              )}
            </p>
            <div className="mh-hero-actions">
              <a href="#features" className="mh-btn mh-btn-primary">
                {t("استكشف إمكانيات النظام", "Explore the platform")}
                <ArrowDown size={19} />
              </a>
              <Link to="/book" className="mh-btn mh-btn-outline">
                {t("استكشف الفنادق والعروض", "Discover hotels & offers")}
                <ArrowUpRight size={18} />
              </Link>
            </div>
            <div className="mh-meta">
              <span>
                <Check size={16} />
                {t("عربي وإنجليزي", "Arabic & English")}
              </span>
              <span>
                <Check size={16} />
                {t("فنادق مستقلة ومجموعات", "Independent & multi-property")}
              </span>
              <span>
                <Check size={16} />
                {t("أدوار وصلاحيات مخصصة", "Role-based access")}
              </span>
            </div>
          </div>
          <div className="mh-hero-visual">
            <img
              src="/hospitality-lobby.webp"
              alt={t(
                "تصوير توضيحي لردهة فندق معاصر",
                "Illustrative photograph of a contemporary hotel lobby",
              )}
              width={1280}
              height={832}
              fetchPriority="high"
            />
            <div className="mh-photo-shade" />
            <div className="mh-visual-caption">
              <span className="mh-visual-icon">
                <Building2 size={23} />
              </span>
              <div>
                <strong>{t("الضيافة تبدأ من هنا", "Hospitality starts here")}</strong>
                <p>
                  {t(
                    "إدارة موحدة من الاستقبال إلى الإدارة المركزية",
                    "Unified management from front desk to head office",
                  )}
                </p>
              </div>
            </div>
          </div>
        </section>
        <div
          className="mh-container mh-quick-rail"
          aria-label={t("مكونات المنصة الأساسية", "Core platform capabilities")}
        >
          {[
            [Building2, t("إعداد الفنادق", "Property setup")],
            [CalendarRange, t("الحجوزات والإقامات", "Reservations & stays")],
            [ConciergeBell, t("تجربة النزيل", "Guest experience")],
            [ReceiptText, t("التشغيل والحسابات", "Operations & finance")],
          ].map(([Icon, label]) => {
            const I = Icon as LucideIcon;
            return (
              <div key={String(label)}>
                <I size={22} />
                <span>{String(label)}</span>
              </div>
            );
          })}
        </div>

        <section id="features" className="mh-section mh-container">
          <div className="mh-section-heading">
            <div>
              <span className="mh-eyebrow">{t("إمكانيات النظام", "Platform capabilities")}</span>
              <h2>
                {t("كل ما يحتاجه الفندق،", "Everything your hotel needs,")}
                <br />
                <span>{t("في مكان واحد.", "in one place.")}</span>
              </h2>
            </div>
            <p>
              {t(
                "استكشف الأقسام التي تخدم رحلات العمل اليومية، من تجهيز الوحدة وإدارة الحجز إلى متابعة الأداء والإيرادات.",
                "Explore modules that support daily work, from configuring units and managing reservations to tracking performance and revenue.",
              )}
            </p>
          </div>
          <div
            className="mh-feature-tabs"
            role="group"
            aria-label={t("تصفية المزايا", "Filter features")}
          >
            {(
              [
                ["all", t("جميع المزايا", "All features")],
                ["hotel", t("تشغيل الفندق", "Hotel operations")],
                ["guest", t("خدمات وتجربة النزيل", "Guest experience")],
                ["business", t("الإدارة والأعمال", "Business management")],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={filter === id}
                onClick={() => setFilter(id)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="mh-feature-grid">
            {filtered.map((m) => (
              <article key={m.title[1]} className={"mh-feature-card mh-area-" + m.area}>
                <div className="mh-module-icon">
                  <m.icon size={23} strokeWidth={1.75} />
                </div>
                <h3>{pick(m.title)}</h3>
                <p>{pick(m.description)}</p>
                <ul>
                  {m.features.map((f) => (
                    <li key={f[1]}>
                      <Check size={15} />
                      <span>{pick(f)}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>

        <section className="mh-builder-band">
          <div className="mh-container mh-builder-grid">
            <div>
              <span className="mh-eyebrow mh-on-dark">
                <Sparkles size={19} />
                <span dir="ltr">Smart Hotel Builder</span>
              </span>
              <h2>
                {t("من المخطط إلى فندق جاهز للتشغيل.", "From layout to an operational hotel.")}
              </h2>
              <p>
                {t(
                  "ابدأ بمبنى واحد أو عدة مبانٍ، وأنشئ أنواع الوحدات مرة واحدة، ثم وزّع الأرقام على الأدوار. راجع البيانات قبل اعتمادها.",
                  "Start with one or more buildings, define unit types once, then distribute room numbers across floors. Review before committing your changes.",
                )}
              </p>
              <Link className="mh-btn mh-btn-light" to="/management/login">
                {t("افتح مساحة الإدارة", "Open management workspace")}
                <ArrowUpRight size={18} />
              </Link>
            </div>
            <div
              className="mh-builder-steps"
              aria-label={t("خطوات إعداد الفندق", "Property configuration steps")}
            >
              {[
                [
                  Building2,
                  t("المباني والأدوار", "Buildings & floors"),
                  t("هيكل يناسب فندقك", "A layout that fits your hotel"),
                ],
                [
                  BedDouble,
                  t("أنواع الوحدات", "Unit types"),
                  t("المساحات والأسرة والمرافق", "Space, bedding and amenities"),
                ],
                [
                  Layers3,
                  t("توزيع الغرف", "Room distribution"),
                  t("إضافة جماعية أو استيراد ملف", "Bulk setup or file import"),
                ],
                [
                  ClipboardCheck,
                  t("مراجعة الجاهزية", "Readiness review"),
                  t("تحقق من الوحدات والأسعار", "Review units and rates"),
                ],
              ].map(([Icon, title, detail], index) => {
                const I = Icon as LucideIcon;
                return (
                  <div key={String(title)} className="mh-builder-step">
                    <span className="mh-step-icon">
                      <I size={22} />
                    </span>
                    <div>
                      <strong>{String(title)}</strong>
                      <p>{String(detail)}</p>
                    </div>
                    <span className="mh-step-no">{String(index + 1).padStart(2, "0")}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section id="workflow" className="mh-section mh-container">
          <div className="mh-section-heading">
            <div>
              <span className="mh-eyebrow">
                {t("رحلة تشغيل مترابطة", "Connected hotel workflow")}
              </span>
              <h2>{t("من أول حجز إلى آخر لحظة.", "From first booking to check-out.")}</h2>
            </div>
            <p>
              {t(
                "يتابع كل فريق الجزء المسؤول عنه، بينما تظل البيانات مرتبطة بالحجز والإقامة.",
                "Each team follows its responsibilities while records remain connected to the reservation and stay.",
              )}
            </p>
          </div>
          <div className="mh-journey">
            {[
              [
                CalendarDays,
                t("قبل الوصول", "Before arrival"),
                t(
                  "العروض، طلبات الحجز، الإتاحة، السعر.",
                  "Offers, booking requests, availability and rates.",
                ),
              ],
              [
                KeyRound,
                t("تسجيل الوصول", "Check-in"),
                t(
                  "تأكيد الحجز، تجهيز الوحدة والتحصيل.",
                  "Confirmation, room readiness and collection.",
                ),
              ],
              [
                ConciergeBell,
                t("أثناء الإقامة", "During the stay"),
                t(
                  "طلبات النزيل، النظافة، الصيانة والرسائل.",
                  "Guest requests, housekeeping, maintenance and messaging.",
                ),
              ],
              [
                ReceiptText,
                t("المغادرة والمتابعة", "Check-out & follow-up"),
                t(
                  "مراجعة الحساب، إنهاء الإقامة وسجل النزيل.",
                  "Review folio, complete stay and retain guest history.",
                ),
              ],
            ].map(([Icon, title, detail], index) => {
              const I = Icon as LucideIcon;
              return (
                <article key={String(title)}>
                  <div className="mh-journey-icon">
                    <I size={26} />
                  </div>
                  <span className="mh-journey-number">
                    {t("المرحلة", "Stage")} {index + 1}
                  </span>
                  <h3>{String(title)}</h3>
                  <p>{String(detail)}</p>
                </article>
              );
            })}
          </div>
        </section>

        <section id="portals" className="mh-portals">
          <div className="mh-container mh-section">
            <div className="mh-section-heading">
              <div>
                <span className="mh-eyebrow">{t("مداخل مستقلة", "Dedicated workspaces")}</span>
                <h2>{t("كل شخص في مساحة عمله.", "A workspace for every role.")}</h2>
              </div>
              <p>
                {t(
                  "اختر مدخل الحساب المناسب لدورك. تظهر البيانات والوظائف طبقًا للصلاحيات الممنوحة على مستوى الشركة والفندق.",
                  "Choose the login for your role. Data and functions follow the permissions granted at company and property level.",
                )}
              </p>
            </div>
            <div className="mh-portal-grid">
              {portals.map((p) => (
                <article key={p.to} className="mh-portal-card">
                  <p.icon size={28} />
                  <h3>{pick(p.title)}</h3>
                  <p>{pick(p.body)}</p>
                  <Link to={p.to} className="mh-portal-link">
                    {pick(p.label)}
                    <ArrowUpRight size={19} />
                  </Link>
                </article>
              ))}
            </div>
            <div className="mh-security">
              <span className="mh-security-icon">
                <ShieldCheck size={25} />
              </span>
              <div>
                <strong>{t("مصمم لحماية حدود الوصول", "Designed around access boundaries")}</strong>
                <p>
                  {t(
                    "حسابات مستقلة، صلاحيات مبنية على الأدوار، وعزل بيانات الفنادق والشركات.",
                    "Separate accounts, role-based permissions and isolation between companies and properties.",
                  )}
                </p>
              </div>
              <div className="mh-security-labels">
                <span>
                  <LockKeyhole size={15} />
                  {t("جلسات موثقة", "Authenticated sessions")}
                </span>
                <span>
                  <ListChecks size={15} />
                  {t("سجلات تدقيق", "Audit records")}
                </span>
              </div>
            </div>
          </div>
        </section>

        <section className="mh-section mh-container mh-faq">
          <div>
            <span className="mh-eyebrow">{t("الأسئلة الشائعة", "Frequently asked questions")}</span>
            <h2>{t("تعرّف أكثر على المنصة.", "Get to know the platform.")}</h2>
            <p>
              {t(
                "معلومات عملية قبل البدء في إعداد الفندق.",
                "Practical information before configuring your hotel.",
              )}
            </p>
          </div>
          <div className="mh-faq-list">
            {[
              [
                t(
                  "هل يصلح النظام لفندق واحد أو مجموعة فنادق؟",
                  "Does it support independent hotels and hotel groups?",
                ),
                t(
                  "نعم، تدعم المنصة الفنادق المستقلة والشركات التي تدير أكثر من فندق، مع نطاق بيانات وصلاحيات لكل فندق وشركة.",
                  "Yes. It supports standalone properties and companies managing multiple hotels, with company- and property-scoped access.",
                ),
              ],
              [
                t(
                  "هل يمكن إعداد أنواع وطرق ترقيم مختلفة للوحدات؟",
                  "Can I configure different unit types and room identifiers?",
                ),
                t(
                  "يمكن إنشاء أنواع مخصصة وتوزيع أرقام الوحدات على أدوار مختلفة، بما في ذلك الأرقام التي تبدأ بصفر والمعرفات التي تحتوي على حروف.",
                  "Custom unit types can be distributed across floors using identifiers including leading zeroes and letters.",
                ),
              ],
              [
                t("كيف يتم الدفع مقابل إقامة النزيل؟", "How can guests pay for their stays?"),
                t(
                  "تدعم رحلات الحجز الدفع عند الاستقبال أو التحويل البنكي بعد التأكيد، وفق الخيارات التي يتيحها الفندق.",
                  "Booking journeys support payment at reception or bank transfer after confirmation, according to the hotel's available options.",
                ),
              ],
              [
                t("كيف يمكنني البدء في إدارة فندقي؟", "How do I start managing my hotel?"),
                t(
                  "يتم تجهيز الفندق وحسابات الإدارة من خلال صاحب المنصة. بعد تفعيل حسابك، ادخل إلى بوابة الإدارة باستخدام بياناتك المعتمدة.",
                  "Properties and management accounts are provisioned by the platform owner. Once activated, sign in through management using your authorized account.",
                ),
              ],
            ].map(([question, answer]) => (
              <details key={question}>
                <summary>
                  {question}
                  <ChevronDown size={20} />
                </summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>
        <section className="mh-container mh-bottom-wrap">
          <div className="mh-bottom-cta">
            <div>
              <h2>
                {t(
                  "الضيافة المتكاملة تبدأ بمساحة عمل واحدة.",
                  "Connected hospitality starts with one workspace.",
                )}
              </h2>
              <p>
                {t(
                  "ادخل إلى حسابك وأدر فندقك، أو استكشف الفنادق المتاحة للحجز.",
                  "Sign in to manage your hotel, or discover properties available for booking.",
                )}
              </p>
            </div>
            <div className="mh-hero-actions">
              <Link className="mh-btn mh-btn-light" to="/management/login">
                {t("دخول الإدارة", "Management login")}
                <ArrowUpRight size={17} />
              </Link>
              <Link className="mh-btn mh-btn-ghost-light" to="/book">
                {t("استكشف الفنادق", "Explore hotels")}
                <ArrowUpRight size={17} />
              </Link>
            </div>
          </div>
        </section>
      </main>
      <footer className="mh-footer">
        <div className="mh-container mh-footer-inner">
          <div>
            <Link to="/" className="mh-brand" aria-label="HospitalityOS">
              <BrandMark className="mh-mark" />
              <span dir="ltr">
                Hospitality<span className="mh-brand-accent">OS</span>
              </span>
            </Link>
            <p>
              {t(
                "منصة تشغيل وإدارة الفنادق والضيافة.",
                "Hotel and hospitality operations platform.",
              )}
            </p>
          </div>
          <nav aria-label={t("روابط الموقع", "Site links")}>
            <a href="#features">{t("المزايا", "Features")}</a>
            <a href="#portals">{t("البوابات", "Portals")}</a>
            <Link to="/about">{t("عن إقامة النزيل", "About your stay")}</Link>
            <Link to="/book">{t("الفنادق والعروض", "Hotels & offers")}</Link>
          </nav>
          <span className="mh-copyright" dir="ltr">
            © {new Date().getUTCFullYear()} HospitalityOS
          </span>
        </div>
      </footer>
    </div>
  );
}
