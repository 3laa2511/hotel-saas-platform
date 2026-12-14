import {createFileRoute} from "@tanstack/react-router";
import {handleFrontOfficeRequest} from "@/server/identity.server";
export const Route=createFileRoute("/api/reservation/front-office")({server:{handlers:{POST:({request})=>handleFrontOfficeRequest(request)}}});
