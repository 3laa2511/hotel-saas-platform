import { portalExchange } from "@/server/portal-session.server";
import { createFileRoute } from "@tanstack/react-router";
import { methodNotAllowed, handleInvitedSignup, handleStaffConfirmation } from "@/server/identity.server";

export const Route = createFileRoute("/api/auth/login")({
  server: {
    handlers: {
      ANY: () => methodNotAllowed("POST"),
      POST: ({ request }) =>
        new URL(request.url).searchParams.get("mode") === "staff-signup"
          ? handleInvitedSignup(request)
          : new URL(request.url).searchParams.get("mode") === "staff-confirm"
            ? handleStaffConfirmation(request)
            : portalExchange(request, "password"),
    },
  },
});
