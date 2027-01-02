import { createFileRoute } from "@tanstack/react-router";
import { WeeklyWorkspace } from "@/components/property/weekly-workspace";
export const Route = createFileRoute("/team-planner")({
  component: () => <WeeklyWorkspace page="team-planner" />,
});
