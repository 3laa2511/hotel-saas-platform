import {createFileRoute} from "@tanstack/react-router";
import {moduleHead} from "@/config/head";
import {LiveWorkforcePage} from "@/components/property/live-workforce-page";
export const Route=createFileRoute("/attendance")({head:()=>moduleHead("attendance"),component:()=> <LiveWorkforcePage section="attendance"/>});
