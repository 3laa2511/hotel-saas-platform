import {createFileRoute} from "@tanstack/react-router";
import {handleGroupDocumentRequest} from "@/server/identity.server";
export const Route=createFileRoute("/api/reservation/group-documents")({server:{handlers:{POST:({request})=>handleGroupDocumentRequest(request)}}});
