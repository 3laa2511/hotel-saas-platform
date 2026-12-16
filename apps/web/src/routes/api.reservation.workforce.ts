import { createFileRoute } from "@tanstack/react-router";
import {
  methodNotAllowed,
  handleWorkforceRequest,
  handleHrFileRequest,
} from "@/server/identity.server";
export const Route = createFileRoute("/api/reservation/workforce")({
  server: {
    handlers: {
      ANY: () => methodNotAllowed("POST"),
      POST: ({ request }) =>
        new URL(request.url).searchParams.has("file")
          ? handleHrFileRequest(request)
          : handleWorkforceRequest(request),
    },
  },
});
