import {createFileRoute} from "@tanstack/react-router";
import {handleOperationalTeamRequest} from "@/server/identity.server";
export const Route=createFileRoute("/api/reservation/operational-teams")({server:{handlers:{POST:({request})=>handleOperationalTeamRequest(request)}}});
