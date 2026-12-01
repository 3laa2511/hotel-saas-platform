/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useMemo, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";

import { sampleRatePlan, type RatePlanDraft } from "@/fixtures/revenue-management";

interface RatePlanPreviewContextValue {
  ratePlans: RatePlanDraft[];
  setRatePlans: Dispatch<SetStateAction<RatePlanDraft[]>>;
}

const RatePlanPreviewContext = createContext<RatePlanPreviewContextValue | null>(null);

/** Shared in-memory rate-plan state for connected frontend journey previews only. */
export function RatePlanPreviewProvider({ children }: { children: ReactNode }) {
  const [ratePlans, setRatePlans] = useState<RatePlanDraft[]>(() => [{ ...sampleRatePlan }]);
  const value = useMemo(() => ({ ratePlans, setRatePlans }), [ratePlans]);
  return <RatePlanPreviewContext.Provider value={value}>{children}</RatePlanPreviewContext.Provider>;
}

export function useRatePlanPreview() {
  const context = useContext(RatePlanPreviewContext);
  if (!context) throw new Error("useRatePlanPreview must be used inside RatePlanPreviewProvider");
  return context;
}
