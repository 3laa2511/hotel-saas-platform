import {createFileRoute} from "@tanstack/react-router";
import {handleMaintenanceAnalyticsRequest} from "@/server/identity.server";
export const Route=createFileRoute("/api/reservation/maintenance-analytics")({server:{handlers:{POST:({request})=>handleMaintenanceAnalyticsRequest(request)}}});
