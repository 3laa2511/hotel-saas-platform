import {createFileRoute} from "@tanstack/react-router";
import {handleCorporateAccountRequest} from "@/server/identity.server";
export const Route=createFileRoute("/api/reservation/corporate")({server:{handlers:{POST:({request})=>handleCorporateAccountRequest(request)}}});
