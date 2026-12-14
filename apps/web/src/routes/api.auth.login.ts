import { createFileRoute } from "@tanstack/react-router";
import { handleTokenExchange, handleInvitedSignup } from "@/server/identity.server";

export const Route = createFileRoute("/api/auth/login")({
  server: {
    handlers: {
      POST: ({ request }) => new URL(request.url).searchParams.get("mode")==="staff-signup" ? handleInvitedSignup(request) : handleTokenExchange(request, "password"),
    },
  },
});
