import { z } from "zod";
import { floorDraftEntry } from "./floor-draft-contract";
const id = z.string().uuid(),
  date = z.iso.date(),
  str = z.string(),
  name = str.trim().min(1).max(100),
  code = name.max(32),
  capacity = z.number().int().min(1).max(30);
const stay = {
  arrival: date,
  departure: date,
  adults: capacity,
  children: z.number().int().min(0).max(29),
};
const money = z.number().int().nonnegative();
export const stayPolicy = z.object({
  checkIn: z.string().regex(/^\d{2}:\d{2}$/),
  checkOut: z.string().regex(/^\d{2}:\d{2}$/),
  min: z.number().int().min(1).max(14),
  max: z.number().int().min(1).max(14),
  text: z.string().max(1000),
});
const batchRoom = z.strictObject({
  buildingId: id,
  floor: code,
  typeId: id,
  code,
  capacity,
  beds: capacity,
  kind: z.enum(["room", "suite", "apartment", "chalet"]),
  wing: str.trim().max(64),
  amenities: str.trim().max(500),
});
const bulkRoom = z.discriminatedUnion("op", [
  z.strictObject({ op: z.literal("editRoom"), id, revision: money, code, capacity }),
  z.strictObject({
    op: z.literal("editLocation"),
    id,
    revision: money,
    typeId: id,
    buildingId: id,
    floor: code,
  }),
  z.strictObject({ op: z.literal("pauseRoom"), id, revision: money }),
  z.strictObject({ op: z.literal("resumeRoom"), id, revision: money }),
]);
export const unitTypeProfile = z.strictObject({
  nameAr: name,
  nameEn: name,
  kind: z.enum(["room", "suite", "apartment", "chalet"]),
  bedrooms: money.max(20),
  livingRooms: money.max(20),
  bathrooms: money.max(20),
  kitchens: money.max(20),
  area: money.max(10000),
  view: str.max(100),
  amenities: str.max(500),
  description: str.max(1000),
  maxAdults: capacity,
  maxChildren: money.max(29),
  bedLayout: z
    .array(
      z.strictObject({
        area: z.enum(["main", "bedroom", "living"]),
        index: capacity,
        kind: z.enum(["single", "double", "queen", "king", "bunk", "sofa", "crib"]),
        count: capacity,
      }),
    )
    .min(1)
    .max(30),
});
export type UnitTypeProfile = z.infer<typeof unitTypeProfile>;
const operations = z.discriminatedUnion("op", [
  z.strictObject({ op: z.literal("catalog") }),
  z.strictObject({
    op: z.literal("renameFloor"),
    requestId: id,
    buildingId: id,
    floor: code,
    newFloor: code,
    beforeFloors: z.array(code).min(1).max(150),
  }),
  z.strictObject({ op: z.literal("loadFloorDraft"), buildingId: id, floor: code }),
  z.strictObject({
    op: z.literal("saveFloorDraft"),
    buildingId: id,
    floor: code,
    revision: money,
    draft: z.record(id, floorDraftEntry),
  }),
  z.strictObject({
    op: z.literal("createTypeProfile"),
    requestId: id,
    name,
    capacity,
    profile: unitTypeProfile,
    rate: z.strictObject({ amount: money.min(1).max(1e9), start: date, end: date }).optional(),
  }),
  z.strictObject({
    op: z.literal("editTypeProfile"),
    requestId: id,
    name,
    capacity,
    typeId: id,
    profileRevision: money,
    profile: unitTypeProfile,
  }),
  z.strictObject({
    op: z.literal("distributeHotel"),
    requestId: id,
    items: z
      .array(batchRoom)
      .min(1)
      .max(100)
      .refine((items) => new Set(items.map((x) => x.code.toUpperCase())).size === items.length),
  }),
  z.strictObject({
    op: z.literal("bulkRooms"),
    requestId: id,
    items: z
      .array(bulkRoom)
      .min(1)
      .max(100)
      .refine((items) => new Set(items.map((x) => x.id)).size === items.length),
  }),
  z.strictObject({
    op: z.literal("editBuilding"),
    requestId: id,
    buildingId: id,
    beforeName: name,
    beforeFloors: z.array(code).min(1).max(150),
    name,
    floors: z.array(code).min(1).max(150),
  }),
  z.strictObject({
    op: z.literal("distributeRooms"),
    requestId: id,
    draftRevision: money.optional(),
    buildingId: id,
    floor: code,
    groups: z
      .array(
        z.strictObject({
          typeId: id,
          codes: z.array(code).min(1).max(100),
          capacity,
          beds: capacity,
          kind: z.enum(["room", "suite", "apartment", "chalet"]),
          wing: str.trim().max(64),
          amenities: str.trim().max(500),
        }),
      )
      .min(1)
      .max(100)
      .refine((groups) => {
        const codes = groups.flatMap((group) => group.codes.map((value) => value.toUpperCase()));
        return codes.length <= 100 && new Set(codes).size === codes.length;
      }),
  }),
  z.strictObject({
    op: z.literal("roomsBatch"),
    requestId: id,
    typeId: id,
    buildingId: id,
    floor: code,
    capacity,
    codes: z
      .array(code)
      .min(1)
      .max(100)
      .refine((a) => new Set(a.map((x) => x.toUpperCase())).size === a.length),
    beds: capacity,
    kind: z.enum(["room", "suite", "apartment", "chalet"]),
    wing: str.trim().max(64),
    amenities: str.trim().max(500),
  }),
  z.strictObject({
    op: z.enum(["approveCancel", "rejectCancel"]),
    id,
    reason: str.trim().min(1).max(500),
  }),
  z.strictObject({ op: z.literal("policy"), ...stayPolicy.shape }),
  z.strictObject({
    op: z.literal("editLocation"),
    id,
    revision: money,
    typeId: id,
    buildingId: id,
    floor: code,
  }),
  z.strictObject({
    op: z.literal("changeRoom"),
    id,
    allocation: id,
    roomId: id,
    requestId: id,
    reason: str.trim().min(1).max(500),
  }),
  z.strictObject({
    op: z.literal("quoteDates"),
    id,
    allocation: id,
    arrival: date,
    departure: date,
    planId: id,
  }),
  z.strictObject({
    op: z.literal("changeDates"),
    id,
    allocation: id,
    arrival: date,
    departure: date,
    planId: id,
    total: money,
    requestId: id,
    reason: str.trim().min(1).max(500),
  }),
  z.strictObject({ op: z.enum(["acceptWeb", "declineWeb"]), id }),
  z.strictObject({ op: z.enum(["pauseRoom", "resumeRoom"]), id, revision: money }),
  z.strictObject({ op: z.literal("editRoom"), id, revision: money, code, capacity }),
  z.strictObject({ op: z.literal("building"), name, floors: z.array(code).min(1).max(150) }),
  z.strictObject({ op: z.literal("type"), name, code, capacity }),
  z.strictObject({
    op: z.literal("room"),
    typeId: id,
    buildingId: id,
    floor: code,
    code,
    capacity,
  }),
  z.strictObject({
    op: z.enum(["rate", "publishRate"]),
    typeId: id,
    name,
    amount: money.min(1).max(1e9),
    tax: money.max(10000),
    start: date,
    end: date,
  }),
  z.strictObject({ op: z.literal("approve"), id }),
  z.strictObject({ op: z.literal("search"), typeId: id, ...stay }),
  z.strictObject({
    op: z.literal("book"),
    ...stay,
    roomId: id,
    planId: id,
    requestId: id,
    guest: name,
    phone: str.trim().min(3).max(64),
    source: z.enum(["direct", "phone", "walkIn"]),
    initial: z.enum(["hold", "confirmed"]),
    total: money,
  }),
  z.strictObject({ op: z.literal("confirm"), id, allocation: id }),
  z.strictObject({
    op: z.literal("cancel"),
    id,
    allocation: id,
    reason: str.trim().min(1).max(500),
  }),
]);
export const deskCommand = z.strictObject({
  action: z.literal("roomDesk"),
  companyId: id,
  propertyId: id,
  command: operations,
});
export const deskCatalog = z.object({
  today: date,
  currency: str,
  manage: z.boolean(),
  smartDistribution: z.boolean().default(false),
  smartWorkspace: z.boolean().default(false),
  typeProfiles: z.boolean().default(false),
  floorDraftSync: z.boolean().default(false),
  cancellations: z
    .array(
      z.object({
        id,
        reservation: id,
        guest: str,
        reason: str,
        total: money,
        net: z.number().int(),
        currency: str,
        canDecide: z.boolean(),
      }),
    )
    .default([]),
  policy: stayPolicy.optional(),
  plans: z.array(z.object({ id, name: str, typeId: id, start: date, end: date })).default([]),
  pricing: z.boolean(),
  directPricing: z.boolean().default(false),
  buildings: z.array(z.object({ id, name: str, floors: z.array(str) })),
  types: z.array(
    z.object({
      id,
      name: str,
      code: str,
      capacity,
      profile: unitTypeProfile.optional(),
      profileRevision: money.default(0),
    }),
  ),
  requests: z
    .array(
      z.object({
        id,
        ...stay,
        tender: z.enum(["desk", "transfer"]).optional(),
        guest: str,
        category: str,
        plan: str,
        total: money,
        currency: str,
      }),
    )
    .default([]),
  rooms: z.array(
    z.object({
      id: id.optional(),
      typeId: id.optional(),
      buildingId: id.nullable().optional(),
      beds: capacity.optional(),
      kind: str.optional(),
      amenities: str.optional(),
      wing: str.optional(),
      nights: z.array(date).default([]),
      revision: money.optional(),
      paused: z.boolean().optional(),
      code: str,
      type: str,
      capacity,
      building: str.nullable(),
      floor: str.nullable(),
      state: str,
    }),
  ),
  rates: z.array(
    z.object({
      id,
      name: str,
      typeId: id,
      amount: money,
      tax: money,
      start: date,
      end: date,
      approved: z.boolean(),
      canApprove: z.boolean(),
    }),
  ),
  reservations: z.array(
    z.object({
      id,
      guest: str,
      status: z.enum(["confirmed", "hold"]),
      arrival: date,
      departure: date,
      allocation: id,
      roomId: id.optional(),
      typeId: id.optional(),
      adults: capacity.optional(),
      children: z.number().int().optional(),
      planId: id.nullable().optional(),
      code: str,
    }),
  ),
});
export const deskOffers = z.object({
  offers: z.array(
    z.object({
      roomId: id,
      planId: id,
      code: str,
      plan: str,
      quote: z.object({ totalMinor: money, currency: str, taxMinor: money, nights: capacity }),
    }),
  ),
});
export const dateQuote = z.object({
  quote: z.object({ totalMinor: money, currency: str, nights: capacity, taxMinor: money }),
});
export const deskReceipt = z.object({
  created: z.number().int().min(1).max(100).optional(),
  id,
  status: z.enum(["confirmed", "cancelled", "pendingApproval"]).optional(),
});
export type DeskCatalog = z.infer<typeof deskCatalog>;
export type DeskOffer = z.infer<typeof deskOffers>["offers"][number];
