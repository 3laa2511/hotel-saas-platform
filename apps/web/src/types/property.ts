import type { LocalizedText } from "./common";

export interface Property {
  id: string;
  /** Short operational code shown next to the name, e.g. on room lists and reports. */
  code: string;
  name: LocalizedText;
  /** Free-text location label. Never assume a specific city or country in the UI. */
  location: LocalizedText;
  totalRooms: number;
  /** Property master data shared with portfolio and setup screens. */
  currency?: string;
  timeZone?: string;
  accommodationType?: string;
  status?: string;
  isPilot: boolean;
  /** True for fixture records, so the UI can label them as sample data. */
  isSample: boolean;
}