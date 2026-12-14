import {createFileRoute} from "@tanstack/react-router";
import {handleCleaningDispatchRequest} from "@/server/identity.server";
export const Route=createFileRoute("/api/reservation/cleaning-dispatch")({server:{handlers:{POST:({request})=>handleCleaningDispatchRequest(request)}}});
