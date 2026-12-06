import { describe, expect, it } from "vitest";
import { buildGroupReservationDraft, type GroupReservationDraft } from "@/fixtures/group-reservation";
import { createPropertyStructureFixture } from "@/fixtures/property-structure";
import { DEMO_PILOT_PROPERTY_ID } from "@/fixtures/properties";
import { createRoomOperationsPreviewState } from "@/fixtures/room-operations-preview";

import {
  createStayEventId,
  applyRoomReleaseReadinessToStayRoomStates, getActiveDoNotDisturbRoomIds, buildRoomMoveAssignmentHistory, canCheckInStayRooms, canReserveStayRooms, canCheckOutStayRooms, canMoveStayRoom, canTransitionReservation, createStayOperationsFixture, findAvailableStayRooms, mapPhysicalUnitsToStayRoomStates,
  hasRoomConflict, isBlockingReservation, isBlockingReservationAt, isCheckInDateAllowed, isNoShowDateAllowed, isStayDateAmendmentNoop, reservationUsesRoomDuring, RESERVATION_TRANSITIONS, validatePublicStayRequestAllocation, planGroupRoomAllocation,
} from "@/fixtures/stay-operations";

describe("check-in business-date validation", () => {
  it("allows check-in on arrival day and during the stay, but not before arrival or on/after departure", () => {
    const stay = { arrival: "2026-12-01", departure: "2026-12-04" };
    expect(isCheckInDateAllowed({ ...stay, businessDate: "2026-11-30" })).toBe(false);
    expect(isCheckInDateAllowed({ ...stay, businessDate: "2026-12-01" })).toBe(true);
    expect(isCheckInDateAllowed({ ...stay, businessDate: "2026-12-03" })).toBe(true);
    expect(isCheckInDateAllowed({ ...stay, businessDate: "2026-12-04" })).toBe(false);
    expect(isCheckInDateAllowed({ ...stay, businessDate: "2026-12-05" })).toBe(false);
  });

  it("rejects impossible or malformed reservation dates", () => {
    expect(isCheckInDateAllowed({ arrival: "2026-02-30", departure: "2026-03-02", businessDate: "2026-03-01" })).toBe(false);
    expect(isCheckInDateAllowed({ arrival: "2026-12-01", departure: "2026-12-01", businessDate: "2026-12-01" })).toBe(false);
  });
});

describe("no-show business-date validation", () => {
  it("allows no-show during the reserved stay but not before arrival or on/after departure", () => {
    const stay = { arrival: "2026-12-01", departure: "2026-12-04" };
    expect(isNoShowDateAllowed({ ...stay, businessDate: "2026-11-30" })).toBe(false);
    expect(isNoShowDateAllowed({ ...stay, businessDate: "2026-12-01" })).toBe(true);
    expect(isNoShowDateAllowed({ ...stay, businessDate: "2026-12-03" })).toBe(true);
    expect(isNoShowDateAllowed({ ...stay, businessDate: "2026-12-04" })).toBe(false);
    expect(isNoShowDateAllowed({ ...stay, businessDate: "2026-12-05" })).toBe(false);
  });

  it("rejects invalid calendar dates and zero-length stays", () => {
    expect(isNoShowDateAllowed({ arrival: "2026-02-30", departure: "2026-03-02", businessDate: "2026-03-01" })).toBe(false);
    expect(isNoShowDateAllowed({ arrival: "2026-12-01", departure: "2026-12-01", businessDate: "2026-12-01" })).toBe(false);
  });
});

describe("reservation event identifiers", () => {
  it("skips existing event IDs when a reservation event sequence contains gaps", () => {
    const reservation = { events: [{ id: "EV-1", at: "2026-12-01T00:00:00.000Z", action: "Existing event" }, { id: "EV-3", at: "2026-12-02T00:00:00.000Z", action: "Existing event" }] };
    expect(createStayEventId(reservation)).toBe("EV-4");
  });
});

describe("sample reception room mapping", () => {
  it("keeps every assigned sample reservation room linked to one physical unit of the same category", () => {
    const { reservations, roomStates } = createStayOperationsFixture();
    const structure = createPropertyStructureFixture();
    for (const reservation of reservations) {
      for (const roomId of reservation.roomIds) {
        const stateMatches = roomStates.filter((room) => room.id === roomId);
        const unitMatches = structure.units.filter((unit) => unit.id === roomId);
        expect(stateMatches).toHaveLength(1);
        expect(unitMatches).toHaveLength(1);
        expect(stateMatches[0]?.roomTypeId).toBe(reservation.roomTypeId);
        expect(unitMatches[0]?.categoryId).toBe(reservation.roomTypeId);
        expect(unitMatches[0]?.capacity).toBeGreaterThanOrEqual(reservation.guestCount);
      }
    }
  });
});

describe("reservation room allocation readiness", () => {
  const rooms = [
    { id: "R-201", roomTypeId: "STD", capacity: 2, occupancy: "vacant" as const, housekeeping: "clean" as const, maintenance: "clear" as const, inventory: "active" as const },
    { id: "R-202", roomTypeId: "STD", capacity: 3, occupancy: "vacant" as const, housekeeping: "clean" as const, maintenance: "clear" as const, inventory: "active" as const },
  ];
  const base = { roomIds: ["R-201", "R-202"], roomTypeId: "STD", guestCount: 5, roomStates: rooms };

  it("checks guest capacity across all assigned rooms rather than requiring every room to hold the whole party", () => {
    expect(canReserveStayRooms(base)).toBe(true);
    expect(canReserveStayRooms({ ...base, guestCount: 6 })).toBe(false);
  });

  it("rejects duplicate, missing, mismatched, ambiguous or unready room inventory", () => {
    expect(canReserveStayRooms({ ...base, roomIds: ["R-201", "R-201"] })).toBe(false);
    expect(canReserveStayRooms({ ...base, roomIds: ["MISSING"] })).toBe(false);
    expect(canReserveStayRooms({ ...base, roomTypeId: "DLX" })).toBe(false);
    expect(canReserveStayRooms({ ...base, roomStates: [...rooms, { ...rooms[0]! }] })).toBe(false);
    expect(canReserveStayRooms({ ...base, roomStates: rooms.map((room) => ({ ...room, releaseBlocked: true })) })).toBe(false);
  });

  it("rejects unsafe guest counts and aggregate capacity overflow", () => {
    expect(canReserveStayRooms({ ...base, guestCount: Number.MAX_SAFE_INTEGER + 1 })).toBe(false);
    expect(canReserveStayRooms({
      ...base, guestCount: 1,
      roomStates: [
        { ...rooms[0]!, capacity: Number.MAX_SAFE_INTEGER },
        { ...rooms[1]!, capacity: 1 },
      ],
    })).toBe(false);
  });
});

describe("room move target validation", () => {
  const base = {
    assignedRoomIds: ["ROOM-A"],
    fromRoomId: "ROOM-A",
    toRoomId: "ROOM-B",
    fromRoomTypeId: "STD",
    toRoomTypeId: "STD",
    fromRoomOccupancy: "occupied" as const,
    fromRoomMatchCount: 1,
    toRoomMatchCount: 1,
    toRoomCapacity: 2,
    guestCount: 2,
    toRoomOccupancy: "vacant" as const,
    toRoomHousekeeping: "clean" as const,
    toRoomMaintenance: "clear" as const,
    toRoomInventory: "active" as const,
    toRoomReleaseBlocked: false,
  };

  it("allows a unique, ready replacement room with sufficient integer capacity", () => {
    expect(canMoveStayRoom(base)).toBe(true);
  });

  it("rejects ambiguous inventory, unavailable rooms and unsafe capacity", () => {
    expect(canMoveStayRoom({ ...base, fromRoomMatchCount: 2 })).toBe(false);
    expect(canMoveStayRoom({ ...base, toRoomMatchCount: 2 })).toBe(false);
    expect(canMoveStayRoom({ ...base, toRoomCapacity: Number.NaN })).toBe(false);
    expect(canMoveStayRoom({ ...base, toRoomCapacity: 2.5 })).toBe(false);
    expect(canMoveStayRoom({ ...base, toRoomCapacity: 1 })).toBe(false);
    expect(canMoveStayRoom({ ...base, toRoomOccupancy: "occupied" })).toBe(false);
    expect(canMoveStayRoom({ ...base, toRoomHousekeeping: "dirty" })).toBe(false);
    expect(canMoveStayRoom({ ...base, toRoomMaintenance: "reported" })).toBe(false);
    expect(canMoveStayRoom({ ...base, toRoomInventory: "outOfService" })).toBe(false);
    expect(canMoveStayRoom({ ...base, toRoomReleaseBlocked: true })).toBe(false);
  });
});

describe("reservation-to-stay lifecycle", () => {
  it("models separate inquiry, hold, confirmation, stay and terminal states", () => {
    expect(canTransitionReservation("hold", "confirmed")).toBe(true);
    expect(canTransitionReservation("confirmed", "checkedIn")).toBe(true);
    expect(canTransitionReservation("checkedIn", "checkedOut")).toBe(true);
    expect(canTransitionReservation("checkedOut", "confirmed")).toBe(false);
  });
  it("requires every check-in room to match type, guest capacity and release readiness", () => {
    const base = [
      { id: "R-101", roomTypeId: "STD", capacity: 2, occupancy: "vacant" as const, housekeeping: "clean" as const, maintenance: "clear" as const, inventory: "active" as const },
      { id: "R-102", roomTypeId: "STD", capacity: 4, occupancy: "vacant" as const, housekeeping: "clean" as const, maintenance: "clear" as const, inventory: "active" as const },
    ];
    const input = { roomIds: ["R-102"], roomTypeId: "STD", guestCount: 3, roomStates: base };
    expect(canCheckInStayRooms(input)).toBe(true);
    expect(canCheckInStayRooms({ ...input, guestCount: 5 })).toBe(false);
    expect(canCheckInStayRooms({ ...input, roomTypeId: "DLX" })).toBe(false);
    expect(canCheckInStayRooms({ ...input, roomIds: ["MISSING"] })).toBe(false);
    expect(canCheckInStayRooms({ ...input, roomIds: ["R-102", "R-102"] })).toBe(false);
    expect(canCheckInStayRooms({ ...input, roomStates: base.map((room) => ({ ...room, releaseBlocked: true })) })).toBe(false);
    expect(canCheckInStayRooms({ ...input, guestCount: Number.MAX_SAFE_INTEGER + 1 })).toBe(false);
    expect(canCheckInStayRooms({ ...input, roomStates: [...base, { ...base[1]!, capacity: 1 }] })).toBe(false);
    expect(canCheckInStayRooms({ ...input, roomStates: base.map((room) => ({ ...room, capacity: Number.MAX_SAFE_INTEGER + 1 })) })).toBe(false);
    expect(canCheckInStayRooms({ ...input, roomIds: [" "] })).toBe(false);
  });

  it("allows checkout only when all unique assigned rooms exist and are occupied, regardless of housekeeping or maintenance", () => {
    const roomStates = [
      { id: "R-101", roomTypeId: "STD", capacity: 2, occupancy: "occupied" as const, housekeeping: "dirty" as const, maintenance: "out_of_order" as const, inventory: "outOfService" as const },
      { id: "R-102", roomTypeId: "STD", capacity: 2, occupancy: "occupied" as const, housekeeping: "clean" as const, maintenance: "clear" as const, inventory: "active" as const },
    ];
    expect(canCheckOutStayRooms({ roomIds: ["R-101", "R-102"], roomStates })).toBe(true);
    expect(canCheckOutStayRooms({ roomIds: ["R-101", "MISSING"], roomStates })).toBe(false);
    expect(canCheckOutStayRooms({ roomIds: ["R-101", "R-101"], roomStates })).toBe(false);
    expect(canCheckOutStayRooms({ roomIds: [], roomStates })).toBe(false);
    expect(canCheckOutStayRooms({ roomIds: ["R-102"], roomStates: roomStates.map((room) => ({ ...room, occupancy: "vacant" as const })) })).toBe(false);
    expect(canCheckOutStayRooms({ roomIds: ["R-101"], roomStates: [...roomStates, { ...roomStates[0]!, occupancy: "vacant" }] })).toBe(false);
    expect(canCheckOutStayRooms({ roomIds: [" "], roomStates })).toBe(false);
  });

  it("only permits room moves from a room assigned to the selected stay", () => {
    const assignedRoomIds = ["ROOM-101", "ROOM-102"];
    expect(canMoveStayRoom({ assignedRoomIds, fromRoomId: "ROOM-101", toRoomId: "ROOM-201" })).toBe(true);
    expect(canMoveStayRoom({ assignedRoomIds, fromRoomId: "ROOM-999", toRoomId: "ROOM-201" })).toBe(false);
    expect(canMoveStayRoom({ assignedRoomIds, fromRoomId: "ROOM-101", toRoomId: "ROOM-102" })).toBe(false);
    expect(canMoveStayRoom({ assignedRoomIds, fromRoomId: "ROOM-101", toRoomId: "ROOM-101" })).toBe(false);
    expect(canMoveStayRoom({ assignedRoomIds, fromRoomId: "ROOM-101", toRoomId: "ROOM-201", fromRoomTypeId: "STANDARD", toRoomTypeId: "DELUXE" })).toBe(false);
    expect(canMoveStayRoom({ assignedRoomIds, fromRoomId: "ROOM-101", toRoomId: "ROOM-201", fromRoomTypeId: "STANDARD", toRoomTypeId: "STANDARD" })).toBe(true);
    expect(canMoveStayRoom({ assignedRoomIds, fromRoomId: "ROOM-101", toRoomId: "ROOM-201", fromRoomOccupancy: "vacant" })).toBe(false);
    expect(canMoveStayRoom({ assignedRoomIds, fromRoomId: "ROOM-101", toRoomId: "ROOM-201", fromRoomOccupancy: "occupied" })).toBe(true);
  });

  it("keeps room assignment history across a move using an exclusive effective-night boundary", () => {
    const history = buildRoomMoveAssignmentHistory({
      assignedRoomIds: ["ROOM-101", "ROOM-102"],
      fromRoomId: "ROOM-101",
      toRoomId: "ROOM-201",
      arrival: "2026-12-01",
      departure: "2026-12-04",
      effectiveNight: "2026-12-03",
    });
    expect(history).toEqual([
      { physicalUnitId: "ROOM-101", fromDate: "2026-12-01", toDate: "2026-12-03" },
      { physicalUnitId: "ROOM-102", fromDate: "2026-12-01" },
      { physicalUnitId: "ROOM-201", fromDate: "2026-12-03" },
    ]);
  });

  it("rejects room moves outside the stay or when history has no unique source assignment", () => {
    const input = { assignedRoomIds: ["ROOM-101"], fromRoomId: "ROOM-101", toRoomId: "ROOM-201", arrival: "2026-12-01", departure: "2026-12-04" };
    expect(buildRoomMoveAssignmentHistory({ ...input, effectiveNight: "2026-12-04" })).toBeNull();
    expect(buildRoomMoveAssignmentHistory({ ...input, effectiveNight: "2026-02-30" })).toBeNull();
    expect(buildRoomMoveAssignmentHistory({ ...input, arrival: "2026-02-30", effectiveNight: "2026-03-01" })).toBeNull();
    expect(buildRoomMoveAssignmentHistory({ ...input, effectiveNight: "2026-12-02", history: [{ physicalUnitId: "ROOM-101", fromDate: "2026-12-01", toDate: "2026-12-02" }] })).toBeNull();
  });

  it("rejects a room move when historical assignments contain a gap before the effective night", () => {
    const input = {
      assignedRoomIds: ["ROOM-NEW"],
      fromRoomId: "ROOM-NEW",
      toRoomId: "ROOM-301",
      arrival: "2026-12-01",
      departure: "2026-12-05",
      effectiveNight: "2026-12-03",
      history: [
        { physicalUnitId: "ROOM-OLD", fromDate: "2026-12-01", toDate: "2026-12-02" },
        { physicalUnitId: "ROOM-NEW", fromDate: "2026-12-03" },
      ],
    };
    expect(buildRoomMoveAssignmentHistory(input)).toBeNull();
  });

  it("rejects malformed, out-of-stay and overlapping historical room assignment periods", () => {
    const input = { assignedRoomIds: ["ROOM-201"], fromRoomId: "ROOM-201", toRoomId: "ROOM-301", arrival: "2026-12-01", departure: "2026-12-05", effectiveNight: "2026-12-03" };
    expect(buildRoomMoveAssignmentHistory({ ...input, history: [{ physicalUnitId: "ROOM-101", fromDate: "2026-11-30", toDate: "2026-12-02" }, { physicalUnitId: "ROOM-201", fromDate: "2026-12-02" }] })).toBeNull();
    expect(buildRoomMoveAssignmentHistory({ ...input, history: [{ physicalUnitId: "ROOM-101", fromDate: "2026-12-01", toDate: "2026-12-04" }, { physicalUnitId: "ROOM-101", fromDate: "2026-12-03" }, { physicalUnitId: "ROOM-201", fromDate: "2026-12-01" }] })).toBeNull();
    expect(buildRoomMoveAssignmentHistory({ ...input, history: [{ physicalUnitId: "ROOM-101", fromDate: "2026-12-01", toDate: "2026-02-30" }, { physicalUnitId: "ROOM-201", fromDate: "2026-12-01" }] })).toBeNull();
  });

  it("requires the active history assignments to match the reservation's current room allocation", () => {
    const input = { assignedRoomIds: ["ROOM-101", "ROOM-201"], fromRoomId: "ROOM-101", toRoomId: "ROOM-301", arrival: "2026-12-01", departure: "2026-12-05", effectiveNight: "2026-12-03" };
    expect(buildRoomMoveAssignmentHistory({ ...input, history: [{ physicalUnitId: "ROOM-101", fromDate: "2026-12-01" }] })).toBeNull();
  });

  it("treats active holds, pending confirmations, confirmed and in-house reservations as inventory blockers", () => {
    expect(isBlockingReservation("hold")).toBe(true);
    expect(isBlockingReservation("pendingConfirmation")).toBe(true);
    expect(isBlockingReservation("confirmed")).toBe(true);
    expect(isBlockingReservation("checkedIn")).toBe(true);
    expect(isBlockingReservation("cancelled")).toBe(false);
  });
  it("blocks overlapping reservations but permits checkout-day turnover", () => {
    const { reservations } = createStayOperationsFixture();
    expect(hasRoomConflict({ roomIds: ["0101"], arrival: "2026-12-02", departure: "2026-12-04", reservations })).toBe(true);
    expect(hasRoomConflict({ roomIds: ["0101"], arrival: "2026-12-03", departure: "2026-12-05", reservations })).toBe(false);
  });
  it("uses historical room assignments when checking reservation conflicts", () => {
    const reservation = {
      ...createStayOperationsFixture().reservations[0]!,
      status: "checkedIn" as const,
      arrival: "2026-12-01",
      departure: "2026-12-05",
      roomIds: ["ROOM-NEW"],
      roomAssignmentHistory: [
        { physicalUnitId: "ROOM-OLD", fromDate: "2026-12-01", toDate: "2026-12-03" },
        { physicalUnitId: "ROOM-NEW", fromDate: "2026-12-03" },
      ],
    };
    expect(reservationUsesRoomDuring({ reservation, roomId: "ROOM-OLD", arrival: "2026-12-01", departure: "2026-12-03" })).toBe(true);
    expect(reservationUsesRoomDuring({ reservation, roomId: "ROOM-OLD", arrival: "2026-12-03", departure: "2026-12-05" })).toBe(false);
    expect(reservationUsesRoomDuring({ reservation, roomId: "ROOM-NEW", arrival: "2026-12-01", departure: "2026-12-03" })).toBe(false);
    expect(reservationUsesRoomDuring({ reservation, roomId: "ROOM-NEW", arrival: "2026-12-03", departure: "2026-12-05" })).toBe(true);
    expect(hasRoomConflict({ roomIds: ["ROOM-NEW"], arrival: "2026-12-01", departure: "2026-12-03", reservations: [reservation] })).toBe(false);
    expect(hasRoomConflict({ roomIds: ["ROOM-NEW"], arrival: "2026-12-03", departure: "2026-12-05", reservations: [reservation] })).toBe(true);
    expect(hasRoomConflict({ roomIds: ["ROOM-OLD"], arrival: "2026-12-03", departure: "2026-12-05", reservations: [reservation] })).toBe(false);
  });

  it("checks historical room periods when finding available units", () => {
    const reservation = {
      ...createStayOperationsFixture().reservations[0]!,
      status: "checkedIn" as const,
      arrival: "2026-12-01",
      departure: "2026-12-05",
      roomIds: ["ROOM-NEW"],
      roomAssignmentHistory: [
        { physicalUnitId: "ROOM-OLD", fromDate: "2026-12-01", toDate: "2026-12-03" },
        { physicalUnitId: "ROOM-NEW", fromDate: "2026-12-03" },
      ],
    };
    const room = { id: "ROOM-OLD", roomTypeId: "STD", capacity: 2, occupancy: "vacant" as const, housekeeping: "clean" as const, maintenance: "clear" as const, inventory: "active" as const };
    expect(findAvailableStayRooms({ roomTypeId: "STD", arrival: "2026-12-03", departure: "2026-12-05", count: 1, reservations: [reservation], roomStates: [room] })).toEqual([room]);
    expect(findAvailableStayRooms({ roomTypeId: "STD", arrival: "2026-12-01", departure: "2026-12-03", count: 1, reservations: [reservation], roomStates: [room] })).toEqual([]);
  });

  it("finds ready rooms and supports multi-room allocation", () => {
    const { reservations, roomStates } = createStayOperationsFixture();
    expect(findAvailableStayRooms({ roomTypeId: "RT-STD-K", arrival: "2026-12-01", departure: "2026-12-03", count: 1, reservations, roomStates })).toHaveLength(0);
    expect(findAvailableStayRooms({ roomTypeId: "RT-STD-K", arrival: "2026-12-04", departure: "2026-12-06", count: 1, reservations, roomStates }).map((room) => room.id)).toContain("0101");
  });
  it("filters available physical rooms by the requested guest capacity", () => {
    const rooms = [
      { id: "SMALL", roomTypeId: "STD", capacity: 2, occupancy: "vacant" as const, housekeeping: "clean" as const, maintenance: "clear" as const, inventory: "active" as const },
      { id: "LARGE", roomTypeId: "STD", capacity: 4, occupancy: "vacant" as const, housekeeping: "clean" as const, maintenance: "clear" as const, inventory: "active" as const },
    ];
    expect(findAvailableStayRooms({ roomTypeId: "STD", arrival: "2026-12-10", departure: "2026-12-11", count: 2, minCapacity: 3, reservations: [], roomStates: rooms }).map((room) => room.id)).toEqual(["LARGE"]);
    expect(findAvailableStayRooms({ roomTypeId: "STD", arrival: "2026-12-10", departure: "2026-12-11", count: 2, reservations: [], roomStates: rooms }).map((room) => room.id)).toEqual(["SMALL", "LARGE"]);
  });

  it("adapts physical units as the source of truth for stay room states", () => {
    const structure = createPropertyStructureFixture();
    const mapped = mapPhysicalUnitsToStayRoomStates(structure.units);
    expect(mapped.map((room) => room.id)).toEqual(structure.units.map((unit) => unit.id));
    expect(mapped.find((room) => room.id === "0101")?.roomTypeId).toBe(structure.units.find((unit) => unit.id === "0101")?.categoryId);
    expect(mapped.find((room) => room.id === "0101")?.occupancy).toBe(structure.units.find((unit) => unit.id === "0101")?.occupancy);
  });

  it("applies guest DND only to rooms of an active checked-in stay", () => {
    const { reservations } = createStayOperationsFixture();
    const checkedInWithDnd = { ...reservations.find((item) => item.status === "checkedIn")!, doNotDisturb: true };
    const checkedOutWithDnd = { ...reservations.find((item) => item.status === "checkedOut")!, doNotDisturb: true };
    expect(getActiveDoNotDisturbRoomIds([checkedInWithDnd, checkedOutWithDnd])).toEqual(["0102"]);
    expect(getActiveDoNotDisturbRoomIds([{ ...checkedInWithDnd, status: "checkedOut" }])).toEqual([]);
  });
  it("blocks room release for active guest DND and clears it after checkout", () => {
    const structure = createPropertyStructureFixture();
    const operations = createRoomOperationsPreviewState(DEMO_PILOT_PROPERTY_ID);
    const { reservations } = createStayOperationsFixture();
    const checkedInDnd = { ...reservations[2]!, roomIds: ["A001"], doNotDisturb: true };
    const blocked = applyRoomReleaseReadinessToStayRoomStates({
      roomStates: mapPhysicalUnitsToStayRoomStates(structure.units),
      reservations: [checkedInDnd],
      verificationRound: operations.verificationRound,
      housekeepingTasks: operations.housekeepingTasks.filter((task) => task.roomId === "A001"),
      maintenanceOrders: [],
    });
    expect(blocked.find((room) => room.id === "A001")?.releaseBlockers).toContain("do_not_disturb_active");
    // The same release projection must feed booking availability, not just the room register.
    expect(findAvailableStayRooms({
      roomTypeId: "RT-DLX-T",
      arrival: "2026-12-04",
      departure: "2026-12-05",
      count: 5,
      reservations: [checkedInDnd],
      roomStates: blocked,
    }).some((room) => room.id === "A001")).toBe(false);

    const checkedOut = { ...checkedInDnd, status: "checkedOut" as const };
    const released = applyRoomReleaseReadinessToStayRoomStates({
      roomStates: mapPhysicalUnitsToStayRoomStates(structure.units),
      reservations: [checkedOut],
      verificationRound: operations.verificationRound,
      housekeepingTasks: operations.housekeepingTasks.filter((task) => task.roomId === "A001"),
      maintenanceOrders: [],
    });
    expect(released.find((room) => room.id === "A001")?.releaseBlockers).not.toContain("do_not_disturb_active");
    // Once checkout is recorded, the historical DND flag no longer blocks a later stay.
    expect(findAvailableStayRooms({
      roomTypeId: "RT-DLX-T",
      arrival: "2026-12-04",
      departure: "2026-12-05",
      count: 5,
      reservations: [checkedOut],
      roomStates: released,
    }).some((room) => room.id === "A001")).toBe(true);
  });
  it("applies the room-register release gate to reservation availability", () => {
    const structure = createPropertyStructureFixture();
    const operations = createRoomOperationsPreviewState(DEMO_PILOT_PROPERTY_ID);
    const roomStates = applyRoomReleaseReadinessToStayRoomStates({
      roomStates: mapPhysicalUnitsToStayRoomStates(structure.units),
      reservations: createStayOperationsFixture().reservations,
      verificationRound: operations.verificationRound,
      housekeepingTasks: operations.housekeepingTasks,
      maintenanceOrders: operations.maintenanceOrders,
    });
    expect(roomStates.find((room) => room.id === "0101")?.releaseBlocked).toBe(true);
    expect(roomStates.find((room) => room.id === "A001")?.releaseBlocked).toBe(false);
    const { reservations } = createStayOperationsFixture();
    expect(findAvailableStayRooms({ roomTypeId: "RT-STD-K", arrival: "2026-12-04", departure: "2026-12-06", count: 5, reservations, roomStates })).toEqual([]);
    expect(findAvailableStayRooms({ roomTypeId: "RT-DLX-T", arrival: "2026-12-04", departure: "2026-12-06", count: 5, reservations, roomStates }).map((room) => room.id)).toContain("A001");
  });

  it("rejects duplicate conversion of a website request", () => {
    const { reservations, roomStates } = createStayOperationsFixture();
    const request = { id: "WEB-1", status: "new", kind: "stay", arrival: "2026-12-04", departure: "2026-12-06", rooms: [{ roomTypeId: "RT-STD-K", adults: 2, children: 0 }] };
    expect(validatePublicStayRequestAllocation({ request: { ...request, status: "converted" }, reservations, roomStates, roomTypes: [{ id: "RT-STD-K", maxOccupancy: 3 }] })).toEqual({ ok: false, reason: "alreadyConverted" });
    const linked = [...reservations, { ...reservations[0]!, sourceRequestId: "WEB-1" }];
    expect(validatePublicStayRequestAllocation({ request, reservations: linked, roomStates, roomTypes: [{ id: "RT-STD-K", maxOccupancy: 3 }] })).toEqual({ ok: false, reason: "alreadyConverted" });
  });
  it("rejects an unavailable physical unit for the requested dates", () => {
    const { reservations, roomStates } = createStayOperationsFixture();
    const request = { id: "WEB-2", status: "new", kind: "stay", arrival: "2026-12-02", departure: "2026-12-04", rooms: [{ roomTypeId: "RT-STD-K", adults: 2, children: 0 }] };
    expect(validatePublicStayRequestAllocation({ request, reservations, roomStates, roomTypes: [{ id: "RT-STD-K", maxOccupancy: 3 }] })).toEqual({ ok: false, reason: "unavailable" });
  });
  it("rejects guest capacity that exceeds the room category or the selected physical unit", () => {
    const { reservations, roomStates } = createStayOperationsFixture();
    const categoryMismatch = { id: "WEB-3", status: "new", kind: "stay", arrival: "2026-12-04", departure: "2026-12-06", rooms: [{ roomTypeId: "RT-STD-K", adults: 4, children: 0 }] };
    expect(validatePublicStayRequestAllocation({ request: categoryMismatch, reservations, roomStates, roomTypes: [{ id: "RT-STD-K", maxOccupancy: 3 }] })).toEqual({ ok: false, reason: "invalidGuests" });
    const lowCapacity = roomStates.map((room) => room.id === "0101" ? { ...room, capacity: 1 } : room);
    const request = { ...categoryMismatch, id: "WEB-4", rooms: [{ roomTypeId: "RT-STD-K", adults: 2, children: 0 }] };
    expect(validatePublicStayRequestAllocation({ request, reservations, roomStates: lowCapacity, roomTypes: [{ id: "RT-STD-K", maxOccupancy: 3 }] })).toEqual({ ok: false, reason: "unavailable" });
  });
  it("allocates a ready matching unit and preserves room identity", () => {
    const { reservations, roomStates } = createStayOperationsFixture();
    const request = { id: "WEB-5", status: "new", kind: "stay", arrival: "2026-12-04", departure: "2026-12-06", rooms: [{ roomTypeId: "RT-STD-K", adults: 2, children: 0 }] };
    const result = validatePublicStayRequestAllocation({ request, reservations, roomStates, roomTypes: [{ id: "RT-STD-K", maxOccupancy: 3 }] });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.room.id).toBe("0101");
  });
  it("supports website-origin reservations linked to one public request and retains guest/rate provenance", () => {
    const reservation = { ...createStayOperationsFixture().reservations[0]!, source: "website" as const, sourceRequestId: "WEB-ABC", guestEmail: "guest@example.com", selectedRatePlanId: "RATE-1" };
    expect(reservation.source).toBe("website");
    expect(reservation.sourceRequestId).toBe("WEB-ABC");
    expect(reservation.guestEmail).toBe("guest@example.com");
    expect(reservation.selectedRatePlanId).toBe("RATE-1");
  });
  it("keeps cancelled, no-show, expired and checked-out reservations from blocking inventory", () => {
    expect(RESERVATION_TRANSITIONS.cancelled).toEqual([]);
    expect(isBlockingReservation("noShow")).toBe(false);
    expect(isBlockingReservation("expired")).toBe(false);
    expect(isBlockingReservation("checkedOut")).toBe(false);
  });

  it("releases an expired temporary hold from availability and conflict checks", () => {
    const hold = {
      ...createStayOperationsFixture().reservations[1]!,
      id: "HOLD-EXPIRING",
      status: "hold" as const,
      roomIds: ["R-101"],
      arrival: "2026-12-10",
      departure: "2026-12-12",
      holdExpiresAt: "2026-12-03T12:00:00.000Z",
    };
    const roomStates = [{
      id: "R-101", roomTypeId: "STD", capacity: 2, occupancy: "vacant" as const,
      housekeeping: "clean" as const, maintenance: "clear" as const, inventory: "active" as const,
    }];
    const query = {
      roomTypeId: "STD", arrival: "2026-12-10", departure: "2026-12-12",
      count: 1, reservations: [hold], roomStates,
    };
    expect(isBlockingReservationAt(hold, "2026-12-03T11:59:59.000Z")).toBe(true);
    expect(findAvailableStayRooms({ ...query, asOf: "2026-12-03T11:59:59.000Z" })).toHaveLength(0);
    expect(hasRoomConflict({ roomIds: ["R-101"], arrival: query.arrival, departure: query.departure, reservations: [hold], asOf: "2026-12-03T11:59:59.000Z" })).toBe(true);

    expect(isBlockingReservationAt(hold, "2026-12-03T12:00:00.000Z")).toBe(false);
    expect(findAvailableStayRooms({ ...query, asOf: "2026-12-03T12:00:00.000Z" }).map((room) => room.id)).toEqual(["R-101"]);
    expect(hasRoomConflict({ roomIds: ["R-101"], arrival: query.arrival, departure: query.departure, reservations: [hold], asOf: "2026-12-03T12:00:00.000Z" })).toBe(false);
  });

  it("fails closed when a temporary hold has an invalid expiry timestamp", () => {
    const hold = { ...createStayOperationsFixture().reservations[1]!, holdExpiresAt: "not-a-date" };
    expect(isBlockingReservationAt(hold, "2026-12-04T00:00:00.000Z")).toBe(true);
  });
  it("keeps an optional guest profile reference separate from the payer identity", () => {
    const reservation = { ...createStayOperationsFixture().reservations[0]!, guestProfileId: "GUEST-PREVIEW-0001", payerKind: "company" as const, payerName: "Corporate Payer" };
    expect(reservation.guestProfileId).toBe("GUEST-PREVIEW-0001");
    expect(reservation.payerKind).toBe("company");
    expect(reservation.payerName).toBe("Corporate Payer");
  });
  it("preserves third-party payer and payment state separately from reservation state", () => {
    const { reservations } = createStayOperationsFixture();
    const thirdParty = reservations.find((item) => item.id === "RSV-26003");
    expect(thirdParty?.payerKind).toBe("company");
    expect(thirdParty?.status).toBe("checkedIn");
    expect(thirdParty?.paymentState).toBe("partial");
    expect(thirdParty?.folioBalance).toBeGreaterThan(0);
  });
  it("plans every room in a group without assigning one physical unit twice", () => {
    const roomStates = ["R-101", "R-102", "R-103"].map((id) => ({
      id, roomTypeId: "STD", capacity: 3, occupancy: "vacant" as const,
      housekeeping: "clean" as const, maintenance: "clear" as const, inventory: "active" as const,
    }));
    const result = planGroupRoomAllocation({
      rooms: [{ roomTypeId: "STD", adults: 2, children: 0 }, { roomTypeId: "STD", adults: 1, children: 1 }],
      arrival: "2026-12-10", departure: "2026-12-12", reservations: [], roomStates,
      roomTypes: [{ id: "STD", maxOccupancy: 3 }],
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.allocations).toHaveLength(2);
      expect(new Set(result.allocations.map((item) => item.room.id)).size).toBe(2);
      expect(result.allocations.map((item) => item.requestIndex)).toEqual([0, 1]);
    }
  });

  it("rejects the entire group when every requested room cannot be allocated", () => {
    const roomStates = [{
      id: "ONLY-ROOM", roomTypeId: "STD", capacity: 3, occupancy: "vacant" as const,
      housekeeping: "clean" as const, maintenance: "clear" as const, inventory: "active" as const,
    }];
    const result = planGroupRoomAllocation({
      rooms: [{ roomTypeId: "STD", adults: 2, children: 0 }, { roomTypeId: "STD", adults: 2, children: 0 }],
      arrival: "2026-12-10", departure: "2026-12-12", reservations: [], roomStates,
      roomTypes: [{ id: "STD", maxOccupancy: 3 }],
    });
    expect(result).toEqual({ ok: false, reason: "unavailable" });
  });

  it("rejects invalid group dates, empty groups and invalid guest counts", () => {
    const roomStates = [{
      id: "R-101", roomTypeId: "STD", capacity: 3, occupancy: "vacant" as const,
      housekeeping: "clean" as const, maintenance: "clear" as const, inventory: "active" as const,
    }];
    const base = { arrival: "2026-12-10", departure: "2026-12-12", reservations: [], roomStates, roomTypes: [{ id: "STD", maxOccupancy: 3 }] };
    expect(planGroupRoomAllocation({ ...base, rooms: [] })).toEqual({ ok: false, reason: "emptyGroup" });
    expect(planGroupRoomAllocation({ ...base, arrival: "2026-12-12", rooms: [{ roomTypeId: "STD", adults: 1, children: 0 }] })).toEqual({ ok: false, reason: "invalidDates" });
    expect(planGroupRoomAllocation({ ...base, rooms: [{ roomTypeId: "STD", adults: 0, children: 1 }] })).toEqual({ ok: false, reason: "invalidGuests" });
  });

  it("allocates constrained high-occupancy rooms before flexible lower-occupancy requests", () => {
    const roomStates = [
      { id: "SMALL", roomTypeId: "STD", capacity: 2, occupancy: "vacant" as const, housekeeping: "clean" as const, maintenance: "clear" as const, inventory: "active" as const },
      { id: "LARGE", roomTypeId: "STD", capacity: 4, occupancy: "vacant" as const, housekeeping: "clean" as const, maintenance: "clear" as const, inventory: "active" as const },
    ];
    const result = planGroupRoomAllocation({
      rooms: [{ roomTypeId: "STD", adults: 2, children: 0 }, { roomTypeId: "STD", adults: 4, children: 0 }],
      arrival: "2026-12-10", departure: "2026-12-12", reservations: [], roomStates,
      roomTypes: [{ id: "STD", maxOccupancy: 4 }],
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.allocations.map((item) => [item.requestIndex, item.room.id])).toEqual([[0, "SMALL"], [1, "LARGE"]]);
    }
  });

});


describe("stay date amendment no-op detection", () => {
  const current = { arrival: "2026-12-01", departure: "2026-12-04" };

  it("recognizes an unchanged arrival and departure", () => {
    expect(isStayDateAmendmentNoop(current, { ...current })).toBe(true);
  });

  it("recognizes a change to either stay boundary", () => {
    expect(isStayDateAmendmentNoop(current, { arrival: "2026-12-02", departure: current.departure })).toBe(false);
    expect(isStayDateAmendmentNoop(current, { arrival: current.arrival, departure: "2026-12-05" })).toBe(false);
  });
});


describe("group reservation guest profile assignments", () => {
  const makeDraft = (): GroupReservationDraft => ({
    propertyId: "property-a",
    groupName: "Conference group",
    arrival: "2026-12-10",
    departure: "2026-12-12",
    contactName: "Group coordinator",
    payerScope: "room",
    source: "direct",
    rooms: [
      {
        roomTypeId: "standard",
        adults: 1,
        children: 0,
        assignedGuests: [{ draftId: "guest-1", displayName: "Ahmed Ali", profileId: "profile-1", occupantType: "adult" }],
        payerScope: "room",
        payerId: "guest-1",
      },
      {
        roomTypeId: "standard",
        adults: 1,
        children: 0,
        assignedGuests: [{ draftId: "guest-2", displayName: "Mohamed Ali", profileId: "profile-1", occupantType: "adult" }],
        payerScope: "room",
        payerId: "guest-2",
      },
    ],
  });

  it("rejects assigning the same guest profile to different guests", () => {
    expect(buildGroupReservationDraft(makeDraft())).toEqual({ ok: false, reason: "duplicateGuest" });
  });

  it("accepts distinct guest profiles across rooms", () => {
    const draft = makeDraft();
    draft.rooms[1]!.assignedGuests[0]!.profileId = "profile-2";
    expect(buildGroupReservationDraft(draft).ok).toBe(true);
  });

  it("rejects blank profile references", () => {
    const draft = makeDraft();
    draft.rooms[0]!.assignedGuests[0]!.profileId = "   ";
    draft.rooms[1]!.assignedGuests[0]!.profileId = "profile-2";
    expect(buildGroupReservationDraft(draft)).toEqual({ ok: false, reason: "duplicateGuest" });
  });
});

describe("group room allocation defensive validation", () => {
  const request = [{ roomTypeId: "STD", adults: 2, children: 0 }];
  const room = {
    id: "R-101", roomTypeId: "STD", capacity: 2, occupancy: "vacant" as const,
    housekeeping: "clean" as const, maintenance: "clear" as const, inventory: "active" as const,
  };
  const base = {
    rooms: request,
    arrival: "2026-12-10",
    departure: "2026-12-12",
    reservations: [],
    roomStates: [room],
    roomTypes: [{ id: "STD", maxOccupancy: 2 }],
    asOf: "2026-12-03T12:00:00.000Z",
  };

  it("rejects malformed room-category capacities", () => {
    expect(planGroupRoomAllocation({ ...base, roomTypes: [{ id: "STD", maxOccupancy: Number.NaN }] }))
      .toEqual({ ok: false, reason: "invalidGuests" });
    expect(planGroupRoomAllocation({ ...base, roomTypes: [{ id: "STD", maxOccupancy: 2.5 }] }))
      .toEqual({ ok: false, reason: "invalidGuests" });
  });

  it("does not allocate a physical unit with a malformed capacity", () => {
    expect(planGroupRoomAllocation({
      ...base,
      roomStates: [{ ...room, capacity: Number.NaN }],
    })).toEqual({ ok: false, reason: "unavailable" });
    expect(planGroupRoomAllocation({
      ...base,
      roomStates: [{ ...room, capacity: 2.5 }],
    })).toEqual({ ok: false, reason: "unavailable" });
  });

  it("fails closed when the same physical room ID appears more than once", () => {
    expect(findAvailableStayRooms({
      roomTypeId: "STD",
      arrival: base.arrival,
      departure: base.departure,
      count: 5,
      reservations: [],
      roomStates: [room, { ...room, housekeeping: "clean" }],
      asOf: base.asOf,
    })).toEqual([]);
    expect(planGroupRoomAllocation({
      ...base,
      roomStates: [room, { ...room }],
    })).toEqual({ ok: false, reason: "unavailable" });
  });

  it("uses an explicit reference time when evaluating temporary holds", () => {
    const hold = {
      ...createStayOperationsFixture().reservations[1]!,
      id: "HOLD-R-101",
      status: "hold" as const,
      roomIds: ["R-101"],
      arrival: base.arrival,
      departure: base.departure,
      holdExpiresAt: "2026-12-03T12:00:00.000Z",
    };
    const withHold = { ...base, reservations: [hold] };
    expect(planGroupRoomAllocation({ ...withHold, asOf: "2026-12-03T11:59:59.000Z" }))
      .toEqual({ ok: false, reason: "unavailable" });
    const released = planGroupRoomAllocation({ ...withHold, asOf: "2026-12-03T12:00:00.000Z" });
    expect(released.ok).toBe(true);
    if (released.ok) expect(released.allocations[0]?.room.id).toBe("R-101");
  });

  it("rejects non-integer availability limits instead of silently truncating them", () => {
    expect(findAvailableStayRooms({
      roomTypeId: "STD",
      arrival: base.arrival,
      departure: base.departure,
      count: 1.5,
      reservations: [],
      roomStates: [room],
      asOf: base.asOf,
    })).toEqual([]);
  });
});


describe("temporary reservation hold expiry policy", () => {
  it("keeps a hold inventory-blocking when no configured expiry exists", () => {
    const hold = {
      ...createStayOperationsFixture().reservations[1]!,
      status: "hold" as const,
      holdExpiresAt: undefined,
    };
    expect(isBlockingReservationAt(hold, "2026-12-06T12:00:00.000Z")).toBe(true);
  });
  it("releases a hold only after an explicit valid expiry timestamp", () => {
    const hold = {
      ...createStayOperationsFixture().reservations[1]!,
      status: "hold" as const,
      holdExpiresAt: "2026-12-06T12:00:00.000Z",
    };
    expect(isBlockingReservationAt(hold, "2026-12-06T11:59:59.000Z")).toBe(true);
    expect(isBlockingReservationAt(hold, "2026-12-06T12:00:00.000Z")).toBe(false);
  });
});
