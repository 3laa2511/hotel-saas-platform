import { createFileRoute, useRouterState } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { PageHeader } from "@/components/common/page-header";
import { EmptyState, ErrorState, LoadingState, PermissionDenied } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { pageHead } from "@/config/head";
import { usePreferences } from "@/providers/preferences-provider";
import { GovernanceWorkspace } from "@/components/modules/governance-workspace";
import { VendorSustainabilityWorkspace } from "@/components/modules/vendor-sustainability-workspace";
import { ContactWorkspace } from "@/components/modules/contact-workspace";
import { LoyaltyWorkspace } from "@/components/modules/loyalty-workspace";
import { RiskIntegrationWorkspace } from "@/components/modules/risk-integration-workspace";
import { SessionAnalyticsWorkspace } from "@/components/modules/session-analytics-workspace";
import { DirectBookingWorkspace } from "@/components/modules/direct-booking-workspace";
import { GuestServicesPage } from "@/routes/guest-services";
import { useWorkspace } from "@/providers/workspace-provider";
import { GroupSalesWorkspace } from "@/components/modules/group-sales-workspace";
import { FoodBeverageWorkspace } from "@/components/modules/food-beverage-workspace";
import { ApprovalInboxPreview } from "@/components/modules/approval-inbox-preview";
import { PlannedModuleBlueprintView } from "@/components/modules/planned-module-blueprint-view";
import { CATALOGUE_MODULE_KEYS } from "@/config/module-blueprints";
import type { ModuleKey } from "@/types";

export const Route = createFileRoute("/ui-states")({
  validateSearch: (search: Record<string,unknown>): { module?: string } => typeof search["module"] === "string" ? {module:search["module"]} : {},
  head: () =>
    pageHead(
      "حالات الواجهة",
      "Interface states",
      "Reference examples of the shared loading, empty, error, disabled, focus and permission-denied states.",
    ),
  component: UiStatesPage,
});

function Example({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="panel flex flex-col">
      <h2 className="border-b px-4 py-3 text-[15px] font-semibold">{title}</h2>
      <div className="flex flex-1 flex-col justify-center p-4">{children}</div>
    </section>
  );
}

/** Developer reference: every shared state component in one place. Not part of the product navigation. */
function UiStatesPage() {
  const { t } = usePreferences();
  const {canAccess,workspace}=useWorkspace();
  const routeSearch = useRouterState({ select: (state) => state.location.search as Record<string, unknown> });
  const requestedModule = routeSearch["module"];
  const moduleKey = typeof requestedModule === "string" && CATALOGUE_MODULE_KEYS.some((key) => key === requestedModule) ? requestedModule as ModuleKey : null;
  const copy = t.uiStates;
  if(requestedModule!==undefined&&(!moduleKey||!canAccess(moduleKey)))return <div className="panel"><PermissionDenied/></div>;
  if (moduleKey === "safety" || moduleKey === "assetsFacilities" || moduleKey === "integrations") return <RiskIntegrationWorkspace mode={moduleKey}/>;
  if (moduleKey === "loyalty") return <LoyaltyWorkspace/>;
  if (moduleKey === "guestMessaging" || moduleKey === "contactCenter") return <ContactWorkspace key={workspace+moduleKey} mode={moduleKey}/>;
  if (moduleKey === "vendorManagement" || moduleKey === "sustainability") return <VendorSustainabilityWorkspace key={moduleKey} mode={moduleKey}/>;
  if (moduleKey === "documents" || moduleKey === "privacy" || moduleKey === "auditCompliance") return <GovernanceWorkspace key={workspace+moduleKey} mode={moduleKey}/>;
  if (moduleKey === "approvals") return <ApprovalInboxPreview />;
  if (moduleKey === "foodBeverage") return <FoodBeverageWorkspace />;
  if (moduleKey === "groupBookings") return <GroupSalesWorkspace />;
  if (moduleKey === "directBooking") return <DirectBookingWorkspace />;
  if (moduleKey === "analytics" || moduleKey === "ownerReports") return <SessionAnalyticsWorkspace mode={moduleKey}/>;
  if (moduleKey === "guestPortal") return workspace==="guest"&&canAccess("guestPortal")?<GuestServicesPage/>:<div className="panel"><PermissionDenied/></div>;
  if (moduleKey) return <PlannedModuleBlueprintView moduleKey={moduleKey} />;

  return (
    <>
      <PageHeader crumb={copy.title} title={copy.title} subtitle={copy.subtitle} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Example title={copy.loading}>
          <LoadingState rows={3} />
        </Example>
        <Example title={copy.empty}>
          <EmptyState compact />
        </Example>
        <Example title={copy.error}>
          {/* Retry is intentionally a no-op here: this is a visual example, nothing is being loaded. */}
          <ErrorState compact body={copy.sampleError} onRetry={() => undefined} />
        </Example>
        <Example title={copy.denied}>
          <PermissionDenied compact showHomeLink={false} />
        </Example>
        <Example title={copy.disabled}>
          <p className="mb-3 text-sm text-muted-foreground">{copy.disabledHint}</p>
          <div className="flex flex-wrap items-center gap-2">
            <Button disabled>{copy.sampleButton}</Button>
            <Button variant="outline" disabled>
              {copy.sampleSecondary}
            </Button>
            <span className="text-xs text-muted-foreground">{t.common.notConnected}</span>
          </div>
          <div className="mt-4 max-w-xs space-y-1.5">
            <Label htmlFor="disabled-field">{copy.sampleDisabledInput}</Label>
            <Input id="disabled-field" disabled placeholder={copy.sampleInputPlaceholder} />
          </div>
        </Example>
        <Example title={copy.focus}>
          <p className="mb-3 text-sm text-muted-foreground">{copy.focusHint}</p>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button">{copy.sampleButton}</Button>
            <Button type="button" variant="outline">
              {copy.sampleSecondary}
            </Button>
          </div>
          <div className="mt-4 max-w-xs space-y-1.5">
            <Label htmlFor="focus-field">{copy.sampleInput}</Label>
            <Input id="focus-field" placeholder={copy.sampleInputPlaceholder} />
          </div>
        </Example>
      </div>
    </>
  );
}