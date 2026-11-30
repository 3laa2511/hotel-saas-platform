import { queryOptions } from "@tanstack/react-query";

import { demoNotifications } from "@/fixtures/notifications";
import type { AppNotification } from "@/types";

/** TODO(backend): replace with the notifications feed for the signed-in user. */
export async function listNotifications(): Promise<AppNotification[]> {
  return demoNotifications;
}

export const notificationsQueryOptions = () =>
  queryOptions({ queryKey: ["notifications"], queryFn: listNotifications, staleTime: 60_000 });