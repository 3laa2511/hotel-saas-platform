import {createFileRoute} from "@tanstack/react-router";
import {handleStayChangeRequest} from "@/server/identity.server";
export const Route=createFileRoute("/api/reservation/stay-changes")({server:{handlers:{POST:({request})=>handleStayChangeRequest(request)}}});
