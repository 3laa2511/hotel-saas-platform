import { createFileRoute } from "@tanstack/react-router";
import { ShiftSchedulingPage } from "@/components/property/shift-scheduling-page";
import { moduleHead } from "@/config/head";
export const Route = createFileRoute("/shift-scheduling")({
  head: () => moduleHead("scheduling"),
  component: ShiftSchedulingPage,
});
