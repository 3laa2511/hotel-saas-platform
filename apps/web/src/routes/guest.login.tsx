import { createFileRoute } from "@tanstack/react-router";
import { GuestEntry } from "./book";
import { z } from "zod";
export const Route = createFileRoute("/guest/login")({
  validateSearch: (q: Record<string, unknown>): { companyId?: string; propertyId?: string } =>
    z.object({ companyId: z.string().uuid(), propertyId: z.string().uuid() }).safeParse(q).data ??
    {},
  component: GuestLogin,
});
function GuestLogin() {
  return <GuestEntry {...Route.useSearch()} />;
}
