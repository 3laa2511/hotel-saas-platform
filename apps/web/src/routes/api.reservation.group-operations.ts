import {createFileRoute} from "@tanstack/react-router";
import {handleGroupOperationRequest} from "@/server/identity.server";
export const Route=createFileRoute("/api/reservation/group-operations")({server:{handlers:{POST:({request})=>handleGroupOperationRequest(request)}}});
