import { createFileRoute } from "@tanstack/react-router";
import { AttendancePage } from "@/components/property/attendance-page";
import { moduleHead } from "@/config/head";
export const Route = createFileRoute("/attendance")({
  head: () => moduleHead("attendance"),
  component: AttendancePage,
});
