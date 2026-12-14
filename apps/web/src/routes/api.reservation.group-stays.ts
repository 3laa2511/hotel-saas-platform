import {createFileRoute} from "@tanstack/react-router";
import {handleGroupStayRequest} from "@/server/identity.server";
export const Route=createFileRoute("/api/reservation/group-stays")({server:{handlers:{POST:({request})=>handleGroupStayRequest(request)}}});
