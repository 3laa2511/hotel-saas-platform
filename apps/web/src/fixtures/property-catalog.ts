/**
 * Illustrative pilot-property catalogue. These fixtures are not live property records.
 * Replace with API-backed data only after the property/room domain contracts are approved.
 */
export const samplePropertyProfile = {
  name: { ar: "الفندق التجريبي", en: "Pilot Property" },
  code: "PILOT-01",
  address: { ar: "عنوان توضيحي — يحتاج إدخالًا واعتمادًا", en: "Illustrative address — requires entry and approval" },
  timeZone: "Africa/Cairo",
  currency: "EGP",
  operatingDayStart: "06:00",
  checkInTime: "14:00",
  checkOutTime: "12:00",
  setupStatus: "Draft",
} as const;

export const sampleBuildings = [
  { id: "BLD-A", name: { ar: "المبنى الرئيسي", en: "Main Building" }, floors: [0, 1, 2, 3, 4, 5, 6] },
  { id: "BLD-B", name: { ar: "المبنى الملحق", en: "Annex Building" }, floors: [0, 1, 2] },
] as const;

export const sampleRoomTypes = [
  { id: "RT-STD-K", name: { ar: "ستاندرد كينج", en: "Standard King" }, baseOccupancy: 2, maxOccupancy: 2, beds: { ar: "سرير كينج", en: "1 king bed" }, amenities: ["Wi-Fi", "TV", "Safe"], sampleCount: 42 },
  { id: "RT-DLX-T", name: { ar: "ديلوكس توأم", en: "Deluxe Twin" }, baseOccupancy: 2, maxOccupancy: 3, beds: { ar: "سريران منفصلان", en: "2 twin beds" }, amenities: ["Wi-Fi", "TV", "Safe", "Balcony"], sampleCount: 38 },
  { id: "RT-DLX-K", name: { ar: "ديلوكس كينج", en: "Deluxe King" }, baseOccupancy: 2, maxOccupancy: 3, beds: { ar: "سرير كينج", en: "1 king bed" }, amenities: ["Wi-Fi", "TV", "Safe", "Balcony"], sampleCount: 28 },
  { id: "RT-SUITE", name: { ar: "جناح", en: "Suite" }, baseOccupancy: 2, maxOccupancy: 4, beds: { ar: "سرير كينج + أريكة سرير", en: "1 king bed + sofa bed" }, amenities: ["Wi-Fi", "TV", "Safe", "Living area"], sampleCount: 12 },
] as const;

export type RoomOccupancy = "vacant" | "occupied" | "blocked";
export type RoomHousekeeping = "clean" | "dirty" | "inspection" | "in_progress";
export type RoomMaintenance = "clear" | "reported" | "out_of_order";

export const sampleRooms: {
  id: string;
  buildingId: string;
  floor: number;
  roomTypeId: string;
  occupancy: RoomOccupancy;
  housekeeping: RoomHousekeeping;
  maintenance: RoomMaintenance;
  maxOccupancy: number;
}[] = [
  { id: "0101", buildingId: "BLD-A", floor: 1, roomTypeId: "RT-STD-K", occupancy: "vacant", housekeeping: "clean", maintenance: "clear", maxOccupancy: 2 },
  { id: "0102", buildingId: "BLD-A", floor: 1, roomTypeId: "RT-DLX-T", occupancy: "occupied", housekeeping: "clean", maintenance: "clear", maxOccupancy: 3 },
  { id: "0103", buildingId: "BLD-A", floor: 1, roomTypeId: "RT-DLX-K", occupancy: "vacant", housekeeping: "dirty", maintenance: "clear", maxOccupancy: 3 },
  { id: "0201", buildingId: "BLD-A", floor: 2, roomTypeId: "RT-STD-K", occupancy: "occupied", housekeeping: "inspection", maintenance: "reported", maxOccupancy: 2 },
  { id: "0202", buildingId: "BLD-A", floor: 2, roomTypeId: "RT-SUITE", occupancy: "blocked", housekeeping: "in_progress", maintenance: "out_of_order", maxOccupancy: 4 },
  { id: "A001", buildingId: "BLD-B", floor: 0, roomTypeId: "RT-DLX-T", occupancy: "vacant", housekeeping: "clean", maintenance: "clear", maxOccupancy: 3 },
  { id: "A101", buildingId: "BLD-B", floor: 1, roomTypeId: "RT-DLX-K", occupancy: "occupied", housekeeping: "dirty", maintenance: "clear", maxOccupancy: 3 },
  { id: "A201", buildingId: "BLD-B", floor: 2, roomTypeId: "RT-SUITE", occupancy: "blocked", housekeeping: "inspection", maintenance: "out_of_order", maxOccupancy: 4 },
];
