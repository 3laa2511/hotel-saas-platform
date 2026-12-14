import {createFileRoute} from "@tanstack/react-router";
import {handlePreventiveMaintenanceRequest} from "@/server/identity.server";
export const Route=createFileRoute("/api/reservation/preventive-maintenance")({server:{handlers:{POST:({request})=>handlePreventiveMaintenanceRequest(request)}}});
