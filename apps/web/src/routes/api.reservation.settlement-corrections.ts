import {createFileRoute} from "@tanstack/react-router";
import {handleSettlementCorrectionRequest} from "@/server/identity.server";
export const Route=createFileRoute("/api/reservation/settlement-corrections")({server:{handlers:{POST:({request})=>handleSettlementCorrectionRequest(request)}}});
