import { useQuery } from "@tanstack/react-query";
import { Bell } from "lucide-react";

import { SampleBadge } from "@/components/common/sample-badge";
import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { usePreferences } from "@/providers/preferences-provider";
import { notificationsQueryOptions } from "@/services/notifications";
import type { NotificationTone } from "@/types";

const TONE_DOT: Record<NotificationTone, string> = {
  info: "bg-info",
  warning: "bg-warning",
  danger: "bg-danger",
};

export function NotificationsMenu() {
  const { t, pick, format } = usePreferences();
  const { data, isPending, isError, refetch } = useQuery(notificationsQueryOptions());
  const unread = data?.filter((item) => item.unread).length ?? 0;

  return (
    <Popover>
      <PopoverTrigger
        aria-label={
          unread > 0
            ? `${t.topbar.notifications} (${format.number(unread)} ${t.topbar.unreadCount})`
            : t.topbar.notifications
        }
        className="relative flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
      >
        <Bell aria-hidden="true" strokeWidth={1.75} className="size-[18px]" />
        {unread > 0 ? (
          <span
            aria-hidden="true"
            className="num absolute end-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-semibold leading-none text-brand-foreground"
          >
            {format.number(unread)}
          </span>
        ) : null}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between gap-2 border-b px-3 py-2.5">
          <p className="text-sm font-semibold">{t.topbar.notifications}</p>
          <SampleBadge />
        </div>
        {isPending ? (
          <LoadingState rows={2} className="p-3" />
        ) : isError ? (
          <ErrorState compact onRetry={() => void refetch()} />
        ) : data.length === 0 ? (
          <EmptyState compact title={t.topbar.notificationsEmpty} body="" />
        ) : (
          <ul className="max-h-80 divide-y overflow-y-auto">
            {data.map((item) => (
              <li key={item.id} className="flex gap-2.5 px-3 py-2.5">
                <span
                  aria-hidden="true"
                  className={cn("mt-1.5 size-2 shrink-0 rounded-full", TONE_DOT[item.tone])}
                />
                <div className="min-w-0 flex-1">
                  <p className={cn("text-sm", item.unread ? "font-semibold" : "font-medium")}>
                    {pick(item.title)}
                  </p>
                  <p className="text-xs text-muted-foreground">{pick(item.body)}</p>
                </div>
                <span className="num text-[11px] text-muted-foreground">{item.time}</span>
              </li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}