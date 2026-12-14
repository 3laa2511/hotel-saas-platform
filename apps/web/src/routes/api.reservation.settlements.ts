import {createFileRoute} from "@tanstack/react-router";
import {handleReservationSettlementRequest} from "@/server/identity.server";
export const Route=createFileRoute("/api/reservation/settlements")({server:{handlers:{POST:({request})=>handleReservationSettlementRequest(request)}}});
