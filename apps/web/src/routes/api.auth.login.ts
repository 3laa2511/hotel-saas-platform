import { createFileRoute } from "@tanstack/react-router";
import {
  methodNotAllowed,
  handleTokenExchange,
  handleInvitedSignup,
} from "@/server/identity.server";

export const Route = createFileRoute("/api/auth/login")({
  server: {
    handlers: {
      ANY: () => methodNotAllowed("POST"),
      POST: ({ request }) =>
        new URL(request.url).searchParams.get("mode") === "staff-signup"
          ? handleInvitedSignup(request)
          : handleTokenExchange(request, "password"),
    },
  },
});
