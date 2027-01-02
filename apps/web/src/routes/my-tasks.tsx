import { createFileRoute } from "@tanstack/react-router";
import { WeeklyWorkspace } from "@/components/property/weekly-workspace";
export const Route = createFileRoute("/my-tasks")({
  component: () => <WeeklyWorkspace page="my-tasks" />,
});
