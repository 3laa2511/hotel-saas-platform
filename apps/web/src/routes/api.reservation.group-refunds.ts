import {createFileRoute} from "@tanstack/react-router";
import {handleGroupRefundRequest} from "@/server/identity.server";
export const Route=createFileRoute("/api/reservation/group-refunds")({server:{handlers:{POST:({request})=>handleGroupRefundRequest(request)}}});
