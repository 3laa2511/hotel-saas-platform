import { Clock } from "lucide-react";

import { Panel } from "@/components/common/panel";
import { StatusBadge, type StatusTone } from "@/components/common/status-badge";
import { EmptyState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { usePreferences } from "@/providers/preferences-provider";
import type { ServiceTask, TaskPriority } from "@/types";

const PRIORITY_TONES: Record<TaskPriority, StatusTone> = {
  critical: "danger",
  high: "warning",
  normal: "neutral",
};

export function UrgentTasks({ tasks, sample }: { tasks: ServiceTask[]; sample: boolean }) {
  const { t, pick } = usePreferences();
  const copy = t.dashboard.tasks;

  return (
    <Panel title={copy.title} subtitle={copy.subtitle} sample={sample} bodyClassName="flex flex-col p-0">
      {tasks.length === 0 ? (
        <EmptyState compact title={copy.empty} body="" />
      ) : (
        <ul className="divide-y">
          {tasks.map((task) => {
            const overdue = task.status === "overdue";
            return (
              <li key={task.id} className="px-4 py-3">
                <div className="flex items-start justify-between gap-3">
                  <p className="min-w-0 text-sm font-medium leading-5">{pick(task.title)}</p>
                  <StatusBadge tone={PRIORITY_TONES[task.priority]}>
                    {copy.priorities[task.priority]}
                  </StatusBadge>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {copy.departments[task.department]}
                  {task.roomNumber ? (
                    <>
                      {" · "}
                      {t.common.room} <span className="num font-medium text-foreground">{task.roomNumber}</span>
                    </>
                  ) : null}
                  {" · "}
                  {task.assignee ? pick(task.assignee) : t.common.unassigned}
                </p>
                <p
                  className={`mt-1.5 flex items-center gap-1.5 text-xs ${
                    overdue ? "font-medium text-danger" : "text-muted-foreground"
                  }`}
                >
                  <Clock aria-hidden="true" className="size-3.5" />
                  {copy.due} <span className="num">{task.dueAt}</span>
                  {" · "}
                  {copy.statuses[task.status]}
                </p>
              </li>
            );
          })}
        </ul>
      )}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3">
        <Button variant="outline" size="sm" disabled aria-describedby="tasks-not-connected">
          {copy.viewAll}
        </Button>
        <span id="tasks-not-connected" className="text-xs text-muted-foreground">
          {t.common.notConnected}
        </span>
      </div>
    </Panel>
  );
}