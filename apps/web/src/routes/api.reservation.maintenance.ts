import {createFileRoute} from "@tanstack/react-router";
import {handleMaintenanceRequest} from "@/server/identity.server";
export const Route=createFileRoute("/api/reservation/maintenance")({server:{handlers:{POST:({request})=>handleMaintenanceRequest(request)}}});
