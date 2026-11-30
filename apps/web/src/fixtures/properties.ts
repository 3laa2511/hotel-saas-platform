import type { Property } from "@/types";

/** SAMPLE DATA. One demo pilot property; the real list comes from the backend. */
export const DEMO_PILOT_PROPERTY_ID = "demo-pilot-property";

export const demoProperties: Property[] = [
  {
    id: DEMO_PILOT_PROPERTY_ID,
    code: "PILOT-01",
    name: { ar: "الفندق التجريبي", en: "Pilot Property" },
    location: { ar: "موقع تجريبي", en: "Demo location" },
    totalRooms: 120,
    isPilot: true,
    isSample: true,
  },
];