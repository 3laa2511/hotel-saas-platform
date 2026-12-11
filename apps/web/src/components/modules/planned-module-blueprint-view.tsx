import { ArrowLeftRight, CheckCircle2, CircleDot, Database, GitBranch, Layers3, ShieldCheck } from "lucide-react";
import { Link } from "@tanstack/react-router";

import { PageHeader } from "@/components/common/page-header";
import { PermissionDenied } from "@/components/states";
import { MODULES, type ModuleDefinition } from "@/config/navigation";
import { MODULE_BLUEPRINTS, MODULE_RELATIONSHIPS } from "@/config/module-blueprints";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";
import type { ModuleKey } from "@/types";

export function PlannedModuleBlueprintView({ moduleKey }: { moduleKey: ModuleKey }) {
  const { locale, t } = usePreferences();
  const { canAccess } = useWorkspace();
  const ar = locale === "ar";
  const module = MODULES.find((item) => item.key === moduleKey);
  const blueprint = MODULE_BLUEPRINTS[moduleKey];
  if (!module || !blueprint) return <div className="panel p-6">{ar ? "القسم غير موجود." : "Module not found."}</div>;
  if (!canAccess(moduleKey)) return <div className="panel"><PermissionDenied /></div>;
  const Icon = module.icon;
  const title = t.nav.modules[moduleKey];
  const localized = (value: { ar: string; en: string }) => value[locale];
  const relatedModules = (MODULE_RELATIONSHIPS[moduleKey] ?? []).map((key) => MODULES.find((item) => item.key === key)).filter((item): item is ModuleDefinition => item !== undefined && canAccess(item.key));
  const sections = [
    { title: ar ? "مساحات العمل" : "Work areas", icon: Layers3, items: blueprint.workAreas },
    { title: ar ? "دورة العمل المقترحة" : "Proposed workflow", icon: GitBranch, items: blueprint.workflow },
    { title: ar ? "سجلات وكيانات البيانات" : "Data records & entities", icon: Database, items: blueprint.records },
    { title: ar ? "الاعتماديات والربط" : "Dependencies & integration", icon: ArrowLeftRight, items: blueprint.dependencies },
  ];

  return <div className="space-y-5">
    <PageHeader crumb={ar ? "كتالوج الأقسام" : "Module catalogue"} title={title} subtitle={t.nav.moduleSummaries[moduleKey]} meta={<span className="rounded-full border border-dashed px-3 py-1.5 text-xs text-muted-foreground">{ar ? "مخطط للواجهة" : "Frontend blueprint"}</span>} />
    <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
      <div className="flex items-start gap-3"><Icon className="mt-0.5 size-5 shrink-0 text-amber-700" /><div className="min-w-0"><p className="font-semibold">{ar ? "القسم أصبح له هيكل واجهة ونطاق واضح" : "This module now has a defined frontend structure"}</p><p className="mt-1 text-sm leading-6 text-muted-foreground">{localized(blueprint.purpose)}</p><p className="mt-2 text-xs text-muted-foreground">{ar ? "هذه خريطة تصميم وتجهيز وليست شاشة تشغيل فعلية. لن تظهر بيانات أو معاملات وهمية، ولن يتم تفعيل أي إجراء قبل اعتماد قواعده وربطه بالخدمات." : "This is a design and readiness blueprint, not an operational screen. No fake records or transactions are shown; actions remain disabled until their rules and service contracts are approved."}</p></div></div>
    </div>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {sections.map((section) => { const SectionIcon = section.icon; return <section key={section.title} className="panel min-w-0 p-4"><div className="mb-3 flex items-center gap-2"><SectionIcon className="size-4 text-muted-foreground" /><h2 className="font-semibold">{section.title}</h2></div><ul className="space-y-2">{section.items.map((entry, index) => <li key={entry.en} className="flex items-start gap-2 text-sm"><span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-muted text-[10px] tabular-nums">{index + 1}</span><span>{localized(entry)}</span></li>)}</ul></section>; })}
    </div>
    <section className="panel p-4 sm:p-5"><div className="mb-3 flex items-center gap-2"><ArrowLeftRight className="size-4 text-muted-foreground"/><h2 className="font-semibold">{ar ? "الأقسام المرتبطة" : "Connected modules"}</h2></div><div className="flex flex-wrap gap-2">{relatedModules.map((related) => { const RelatedIcon = related.icon; const label = t.nav.modules[related.key]; const className = "inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors hover:bg-accent"; return related.catalogue ? <Link key={related.key} to="/ui-states" search={{module:related.key}} className={className}><RelatedIcon className="size-4"/>{label}</Link> : related.to ? <Link key={related.key} to={related.to} className={className}><RelatedIcon className="size-4"/>{label}</Link> : null; })}</div><p className="mt-2 text-xs text-muted-foreground">{ar ? "الروابط توضّح علاقات التنقل الوظيفية فقط ولا تمنح صلاحيات وصول." : "Links describe functional navigation only and do not grant access permissions."}</p></section>
    <section className="panel p-4 sm:p-5"><div className="mb-3 flex items-center gap-2"><ShieldCheck className="size-4 text-muted-foreground"/><h2 className="font-semibold">{ar ? "ضوابط التجهيز قبل الربط" : "Readiness gates before integration"}</h2></div><div className="grid gap-3 md:grid-cols-2"><div className="flex items-start gap-2 text-sm"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600"/><span>{ar ? "تحديد الكيانات والعلاقات ونطاق الشركة والعقار." : "Define entities, relationships and company/property scope."}</span></div><div className="flex items-start gap-2 text-sm"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600"/><span>{ar ? "تحديد دورة الحالات والأحداث وسجل التغييرات." : "Define lifecycle states, events and change history."}</span></div><div className="flex items-start gap-2 text-sm"><CircleDot className="mt-0.5 size-4 shrink-0 text-muted-foreground"/><span>{ar ? "اعتماد السياسات والقواعد التجارية الخاصة بالقسم." : "Approve module-specific policies and business rules."}</span></div><div className="flex items-start gap-2 text-sm"><CircleDot className="mt-0.5 size-4 shrink-0 text-muted-foreground"/><span>{ar ? "تحديد عقود API والصلاحيات والاختبارات قبل التفعيل." : "Define API contracts, permissions and tests before activation."}</span></div></div></section>
  </div>;
}
