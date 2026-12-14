import {createFileRoute} from "@tanstack/react-router";
import {handleDailyRoomBoardRequest} from "@/server/identity.server";
export const Route=createFileRoute("/api/reservation/daily-room-board")({server:{handlers:{POST:({request})=>handleDailyRoomBoardRequest(request)}}});
