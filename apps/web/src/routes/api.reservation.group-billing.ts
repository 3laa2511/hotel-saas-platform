import {createFileRoute} from "@tanstack/react-router";
import {handleGroupBillingRequest} from "@/server/identity.server";
export const Route=createFileRoute("/api/reservation/group-billing")({server:{handlers:{POST:({request})=>handleGroupBillingRequest(request)}}});
