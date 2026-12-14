import { createFileRoute } from "@tanstack/react-router";
import { handleStaffOfferRequest } from "@/server/identity.server";
export const Route=createFileRoute("/api/staff/offers")({server:{handlers:{POST:({request})=>handleStaffOfferRequest(request)}}});
