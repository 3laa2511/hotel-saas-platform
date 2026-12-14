import {createFileRoute} from "@tanstack/react-router";
import {handleCleaningTaskRequest} from "@/server/identity.server";
export const Route=createFileRoute("/api/reservation/cleaning-tasks")({server:{handlers:{POST:({request})=>handleCleaningTaskRequest(request)}}});
