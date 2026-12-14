import {createFileRoute} from "@tanstack/react-router";
import {handleReservationGroupRequest} from "@/server/identity.server";
export const Route=createFileRoute("/api/reservation/groups")({server:{handlers:{POST:({request})=>handleReservationGroupRequest(request)}}});
