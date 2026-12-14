import {createFileRoute} from "@tanstack/react-router";
import {handleTechnicianAssignmentRequest} from "@/server/identity.server";
export const Route=createFileRoute("/api/reservation/maintenance-assignments")({server:{handlers:{POST:({request})=>handleTechnicianAssignmentRequest(request)}}});
