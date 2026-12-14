import {createFileRoute} from "@tanstack/react-router";
import {handleWorkforceRequest,handleHrFileRequest} from "@/server/identity.server";
export const Route=createFileRoute("/api/reservation/workforce")({server:{handlers:{POST:({request})=>new URL(request.url).searchParams.has("file")?handleHrFileRequest(request):handleWorkforceRequest(request)}}});
