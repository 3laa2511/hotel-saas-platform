import type { ReactNode } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export type WorkspacePanel = { id: string; label: string; content: ReactNode; allowed?: boolean };

/** Only visible workspaces mount; server permissions still govern every request. */
export function WorkspaceTabs({ panels, label, ar }: { panels: WorkspacePanel[]; label: string; ar: boolean }) {
  const available = panels.filter(panel => panel.allowed !== false);
  const first=available[0];
  if (!first) return null;
  return <Tabs key={available.map(panel => panel.id).join(":")} defaultValue={first.id} dir={ar ? "rtl" : "ltr"} className="min-w-0">
    <TabsList aria-label={label} className="meridian-tabs flex h-auto w-full justify-start gap-1 overflow-x-auto rounded-xl border bg-muted/40 p-1">
      {available.map(panel => <TabsTrigger key={panel.id} value={panel.id} className="min-h-10">{panel.label}</TabsTrigger>)}
    </TabsList>
    {available.map(panel => <TabsContent key={panel.id} value={panel.id} className="min-w-0">{panel.content}</TabsContent>)}
  </Tabs>;
}
