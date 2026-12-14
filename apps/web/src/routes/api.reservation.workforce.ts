import {createFileRoute} from "@tanstack/react-router";
import {handleWorkforceRequest} from "@/server/identity.server";
export const Route=createFileRoute("/api/reservation/workforce")({server:{handlers:{POST:({request})=>handleWorkforceRequest(request)}}});
