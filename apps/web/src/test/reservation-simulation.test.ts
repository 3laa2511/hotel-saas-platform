import { describe, expect, it } from "vitest";

import {
  countNights,
  datesOverlap,
  isBookingArrivalAllowed,
  findSampleAvailableRooms,
  SAMPLE_NIGHTLY_RATES,
  SAMPLE_STAY_RESTRICTIONS,
  validatePayerDetails,
} from "@/fixtures/reservation-simulation";
import { getPropertyLocalDate } from "@/services/reservation-booking";

describe("reservation availability simulation", () => {
  it("allows arrivals today or later and rejects past or malformed booking dates", () => {
    expect(isBookingArrivalAllowed({ arrival: "2026-12-06", businessDate: "2026-12-06" })).toBe(true);
    expect(isBookingArrivalAllowed({ arrival: "2026-12-07", businessDate: "2026-12-06" })).toBe(true);
    expect(isBookingArrivalAllowed({ arrival: "2026-12-05", businessDate: "2026-12-06" })).toBe(false);
    expect(isBookingArrivalAllowed({ arrival: "2026-02-30", businessDate: "2026-02-28" })).toBe(false);
    expect(isBookingArrivalAllowed({ arrival: "2026-12-06", businessDate: "invalid" })).toBe(false);
  });

  it("derives booking calendar dates from the property's timezone and offsets calendar days safely", () => {
    const instant = new Date("2026-12-04T23:30:00.000Z");
    expect(getPropertyLocalDate(instant, "Asia/Riyadh")).toBe("2026-12-05");
    expect(getPropertyLocalDate(instant, "America/Los_Angeles")).toBe("2026-12-04");
    expect(getPropertyLocalDate(instant, "Asia/Riyadh", 1)).toBe("2026-12-06");
    expect(getPropertyLocalDate(new Date("2026-12-31T12:00:00.000Z"), "UTC", 1)).toBe("2027-01-01");
  });

  it("counts nights using arrival-inclusive and departure-exclusive dates", () => {
    expect(countNights("2026-12-01", "2026-12-04")).toBe(3);
    expect(countNights("2026-12-01", "2026-12-01")).toBe(0);
    expect(countNights("2026-12-04", "2026-12-01")).toBe(0);
    expect(countNights("2026-02-30", "2026-03-02")).toBe(0);
    expect(countNights("2026-13-01", "2026-13-03")).toBe(0);
    expect(countNights("2026-2-01", "2026-02-03")).toBe(0);
    expect(countNights("2024-02-28", "2024-03-01")).toBe(2);
  });

  it("treats checkout and next arrival on the same date as non-overlapping", () => {
    expect(datesOverlap("2026-12-01", "2026-12-03", "2026-12-03", "2026-12-05")).toBe(false);
    expect(datesOverlap("2026-12-01", "2026-12-04", "2026-12-03", "2026-12-05")).toBe(true);
    expect(datesOverlap("2026-02-30", "2026-03-02", "2026-03-01", "2026-03-03")).toBe(false);
    expect(datesOverlap("2026-12-01", "2026-12-04", "2026-13-01", "2026-13-03")).toBe(false);
  });

  it("excludes rooms with overlapping sample reservations", () => {
    const rooms = findSampleAvailableRooms({
      roomTypeId: "RT-DLX-T",
      checkIn: "2026-12-01",
      checkOut: "2026-12-03",
      adults: 2,
      children: 0,
    });
    expect(rooms.map((room) => room.id)).toEqual(["A001"]);
  });

  it("allows a room after the prior guest checkout when readiness conditions pass", () => {
    const rooms = findSampleAvailableRooms({
      roomTypeId: "RT-DLX-T",
      checkIn: "2026-12-03",
      checkOut: "2026-12-05",
      adults: 2,
      children: 0,
    });
    expect(rooms.map((room) => room.id)).toEqual(["A001"]);
  });

  it("never offers an occupied physical unit even when no sample reservation overlaps", () => {
    const rooms = findSampleAvailableRooms({
      roomTypeId: "RT-DLX-T",
      checkIn: "2026-12-05",
      checkOut: "2026-12-06",
      adults: 2,
      children: 0,
    });
    expect(rooms.map((room) => room.id)).toEqual(["A001"]);
    expect(rooms.some((room) => room.id === "0102")).toBe(false);
  });

  it("rejects guest counts above room-type capacity and invalid stay lengths", () => {
    expect(findSampleAvailableRooms({
      roomTypeId: "RT-STD-K",
      checkIn: "2026-12-01",
      checkOut: "2026-12-02",
      adults: 3,
      children: 0,
    })).toEqual([]);
    expect(findSampleAvailableRooms({
      roomTypeId: "RT-STD-K",
      checkIn: "2026-12-01",
      checkOut: "2026-12-20",
      adults: 2,
      children: 0,
    })).toEqual([]);
  });

  it("excludes rooms that are not clean or have maintenance blocks", () => {
    expect(findSampleAvailableRooms({
      roomTypeId: "RT-DLX-K",
      checkIn: "2026-12-05",
      checkOut: "2026-12-06",
      adults: 2,
      children: 0,
    })).toEqual([]);
    expect(findSampleAvailableRooms({
      roomTypeId: "RT-SUITE",
      checkIn: "2026-12-05",
      checkOut: "2026-12-06",
      adults: 2,
      children: 0,
    })).toEqual([]);
  });

  it("requires third-party payer identity and contact without confusing payer and guest", () => {
    expect(validatePayerDetails({ sameAsPrimaryGuest: true, payerType: "individual", payerName: "", payerContact: "" })).toEqual([]);
    expect(validatePayerDetails({ sameAsPrimaryGuest: false, payerType: "company", payerName: "", payerContact: "" })).toEqual(["payer_name_required", "payer_contact_required"]);
    expect(validatePayerDetails({ sameAsPrimaryGuest: false, payerType: "individual", payerName: "Alaa", payerContact: "+201000000000" })).toEqual([]);
  });

  it("keeps sample rate and stay limits explicit", () => {
    expect(SAMPLE_NIGHTLY_RATES["RT-STD-K"]).toBeGreaterThan(0);
    expect(SAMPLE_STAY_RESTRICTIONS.minimumNights).toBe(1);
    expect(SAMPLE_STAY_RESTRICTIONS.maximumNights).toBe(14);
  });
});
