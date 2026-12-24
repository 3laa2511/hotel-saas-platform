import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { AppShell } from "@/components/shell/app-shell";
import { StateFrame } from "@/components/states";
import { bootScript } from "@/i18n/boot-script";
import { PreferencesProvider, usePreferences } from "@/providers/preferences-provider";
import { WorkspaceProvider } from "@/providers/workspace-provider";
import { WorkforceSessionProvider } from "@/providers/workforce-session-provider";
import { RatePlanPreviewProvider } from "@/providers/rate-plan-preview-provider";
import { PropertyChargePolicyProvider } from "@/providers/property-charge-policy-provider";
import { PropertyAccommodationPreviewProvider } from "@/providers/property-accommodation-preview-provider";
import { FolioPreviewProvider } from "@/providers/folio-preview-provider";
import { InventoryPortfolioPreviewProvider } from "@/providers/inventory-portfolio-preview-provider";
import { ProcurementPreviewProvider } from "@/providers/procurement-preview-provider";
import { LocalFinanceLedgerProvider } from "@/providers/local-finance-ledger-provider";
import { CashierShiftPreviewProvider } from "@/providers/cashier-shift-preview-provider";
import { AccountsReceivablePreviewProvider } from "@/providers/accounts-receivable-preview-provider";
import { RoomOperationsPreviewProvider } from "@/providers/room-operations-preview-provider";
import { StaffWorkPreviewProvider } from "@/providers/staff-work-preview-provider";
import { ShiftSchedulingPreviewProvider } from "@/providers/shift-scheduling-preview-provider";
import { LeaveManagementPreviewProvider } from "@/providers/leave-management-preview-provider";
import { PeopleAccessPreviewProvider } from "@/providers/people-access-preview-provider";
import { GuestOperationsPreviewProvider } from "@/providers/guest-operations-preview-provider";
import { GuestDirectoryPreviewProvider } from "@/providers/guest-directory-preview-provider";
import { BookingRequestPreviewProvider } from "@/providers/booking-request-preview-provider";
import { StayOperationsPreviewProvider } from "@/providers/stay-operations-preview-provider";
import { GroupSalesPreviewProvider } from "@/providers/group-sales-preview-provider";
import { GroupDraftPreviewProvider } from "@/providers/group-draft-preview-provider";
import { HrDevelopmentPreviewProvider } from "@/providers/hr-development-preview-provider";
import { GovernancePreviewProvider } from "@/providers/governance-preview-provider";
import { VendorSustainabilityProvider } from "@/providers/vendor-sustainability-provider";
import { ContactPreviewProvider } from "@/providers/contact-preview-provider";
import { GuestRelationshipPreviewProvider } from "@/providers/guest-relationship-preview-provider";
import { PropertyRiskPreviewProvider } from "@/providers/property-risk-preview-provider";
import { IntegrationPreviewProvider } from "@/providers/integration-preview-provider";
import { FoodBeveragePreviewProvider } from "@/providers/food-beverage-preview-provider";
import { GroupExperiencePreviewProvider } from "@/providers/group-experience-preview-provider";
import { listProperties } from "@/services/properties";
import { Compass } from "lucide-react";

// Rendered inside the shell (in place of <Outlet />), so it can use the shared providers.
function NotFoundComponent() {
  const { t } = usePreferences();
  return (
    <div className="panel">
      <StateFrame icon={Compass} title={t.states.notFoundTitle} body={t.states.notFoundBody}>
        <Link
          to="/"
          className="inline-flex h-8 items-center justify-center rounded-md border border-input bg-background px-3 text-xs font-medium shadow-sm transition-colors hover:bg-accent"
        >
          {t.common.backToOverview}
        </Link>
      </StateFrame>
    </div>
  );
}

// Rendered instead of the shell when the app itself fails, so it cannot rely on the providers
// and shows both languages.
function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          تعذّر تحميل هذه الصفحة
          <span className="mt-1 block text-base font-medium" lang="en" dir="ltr">
            This page didn't load
          </span>
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          حدث خطأ غير متوقَّع. حاول مرة أخرى أو عُد إلى الصفحة الرئيسية.
          <span className="mt-1 block" lang="en" dir="ltr">
            Something went wrong on our end. You can try again or head back home.
          </span>
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            إعادة المحاولة · Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            الرئيسية · Home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Each content route sets its own head(). Never add og:image or twitter:image here:
    // every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "عمليات الفنادق · Hotel Operations" },
      {
        name: "description",
        content: "Hotel operations platform for head office and property-level teams.",
      },
      { property: "og:title", content: "عمليات الفنادق · Hotel Operations" },
      {
        property: "og:description",
        content: "Hotel operations platform for head office and property-level teams.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=Inter:wght@400;500;600;700&display=swap",
      },
    ],
  }),
  // Shell-wide data. TODO(backend): becomes the signed-in user's properties.
  loader: () => listProperties(),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    // Server markup is always Arabic/RTL; the boot script and PreferencesProvider apply saved choices.
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <HeadContent />
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const properties = Route.useLoaderData();
  const workerPortal = useRouterState({ select: state => state.location.pathname === "/worker-cleaning" });
  if (workerPortal) return <QueryClientProvider client={queryClient}><Outlet /></QueryClientProvider>;

  return (
    <QueryClientProvider client={queryClient}>
      <PreferencesProvider>
        <WorkforceSessionProvider>
        <RatePlanPreviewProvider>
          <PropertyChargePolicyProvider>
          <PropertyAccommodationPreviewProvider>
          <BookingRequestPreviewProvider>
            <WorkspaceProvider properties={properties}>
              <LeaveManagementPreviewProvider>
              <PeopleAccessPreviewProvider>
              <HrDevelopmentPreviewProvider>
              <GovernancePreviewProvider>
              <StayOperationsPreviewProvider>
              <GroupDraftPreviewProvider>
              <GroupSalesPreviewProvider>
              <GroupExperiencePreviewProvider>
              <FoodBeveragePreviewProvider>
              <FolioPreviewProvider>
              <CashierShiftPreviewProvider>
              <LocalFinanceLedgerProvider>
              <ProcurementPreviewProvider>
              <VendorSustainabilityProvider>
              <InventoryPortfolioPreviewProvider>
              <AccountsReceivablePreviewProvider>
              <PropertyRiskPreviewProvider>
              <IntegrationPreviewProvider>
              <RoomOperationsPreviewProvider>
                <GuestOperationsPreviewProvider>
                <ContactPreviewProvider>
                  <GuestDirectoryPreviewProvider>
                  <GuestRelationshipPreviewProvider>
                  <StaffWorkPreviewProvider>
                    <ShiftSchedulingPreviewProvider>
                    <AppShell>
                      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
                      <Outlet />
                    </AppShell>
                    </ShiftSchedulingPreviewProvider>
                  </StaffWorkPreviewProvider>
                  </GuestRelationshipPreviewProvider>
                  </GuestDirectoryPreviewProvider>
                </ContactPreviewProvider>
                </GuestOperationsPreviewProvider>
              </RoomOperationsPreviewProvider>
              </IntegrationPreviewProvider>
              </PropertyRiskPreviewProvider>
              </AccountsReceivablePreviewProvider>
              </InventoryPortfolioPreviewProvider>
              </VendorSustainabilityProvider>
              </ProcurementPreviewProvider>
              </LocalFinanceLedgerProvider>
              </CashierShiftPreviewProvider>
              </FolioPreviewProvider>
              </FoodBeveragePreviewProvider>
              </GroupExperiencePreviewProvider>
              </GroupSalesPreviewProvider>
              </GroupDraftPreviewProvider>
              </StayOperationsPreviewProvider>
              </GovernancePreviewProvider>
              </HrDevelopmentPreviewProvider>
              </PeopleAccessPreviewProvider>
              </LeaveManagementPreviewProvider>
            </WorkspaceProvider>
          </BookingRequestPreviewProvider>
          </PropertyAccommodationPreviewProvider>
          </PropertyChargePolicyProvider>
          </RatePlanPreviewProvider>
        </WorkforceSessionProvider>
      </PreferencesProvider>
    </QueryClientProvider>
  );
}