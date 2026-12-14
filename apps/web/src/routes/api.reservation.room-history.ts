import {createFileRoute} from "@tanstack/react-router";
import {handleRoomHistoryRequest} from "@/server/identity.server";
export const Route=createFileRoute("/api/reservation/room-history")({server:{handlers:{POST:({request})=>handleRoomHistoryRequest(request)}}});
