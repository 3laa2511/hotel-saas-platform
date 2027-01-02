import { createFileRoute } from "@tanstack/react-router";
import { WeeklyWorkspace } from "@/components/property/weekly-workspace";
export const Route = createFileRoute("/my-week")({
  component: () => <WeeklyWorkspace page="my-week" />,
});
