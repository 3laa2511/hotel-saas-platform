import {createFileRoute} from "@tanstack/react-router";
import {moduleHead} from "@/config/head";
import {LiveWorkforcePage} from "@/components/property/live-workforce-page";
export const Route=createFileRoute("/shift-scheduling")({head:()=>moduleHead("scheduling"),component:()=> <LiveWorkforcePage section="scheduling"/>});
