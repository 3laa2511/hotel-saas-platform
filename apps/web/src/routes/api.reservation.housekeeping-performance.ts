import {createFileRoute} from "@tanstack/react-router";
import {handleHousekeepingPerformanceRequest} from "@/server/identity.server";
export const Route=createFileRoute("/api/reservation/housekeeping-performance")({server:{handlers:{POST:({request})=>handleHousekeepingPerformanceRequest(request)}}});
