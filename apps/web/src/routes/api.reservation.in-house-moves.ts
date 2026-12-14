import {createFileRoute} from "@tanstack/react-router";
import {handleInHouseMoveRequest} from "@/server/identity.server";
export const Route=createFileRoute("/api/reservation/in-house-moves")({server:{handlers:{POST:({request})=>handleInHouseMoveRequest(request)}}});
