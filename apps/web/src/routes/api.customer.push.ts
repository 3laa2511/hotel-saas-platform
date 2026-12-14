import { createFileRoute } from "@tanstack/react-router";
import { handlePushRequest } from "@/server/identity.server";
export const Route = createFileRoute("/api/customer/push")({
 server:{handlers:{POST:({request})=>handlePushRequest(request)}},
});
