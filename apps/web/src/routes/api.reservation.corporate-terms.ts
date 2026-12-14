import {createFileRoute} from "@tanstack/react-router";
import {handleCorporateTermsRequest} from "@/server/identity.server";
export const Route=createFileRoute("/api/reservation/corporate-terms")({server:{handlers:{POST:({request})=>handleCorporateTermsRequest(request)}}});
