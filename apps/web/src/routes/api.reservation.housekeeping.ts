import {createFileRoute} from "@tanstack/react-router";
import {handleHousekeepingRequest} from "@/server/identity.server";
export const Route=createFileRoute("/api/reservation/housekeeping")({server:{handlers:{POST:({request})=>handleHousekeepingRequest(request)}}});
