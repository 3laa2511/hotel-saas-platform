import { describe, expect, it } from "vitest";
import { createGuestProfilePreview, findGuestProfileNameMatches, findGuestProfilePotentialMatches, normalizeGuestProfileName } from "@/fixtures/guest-profiles";
describe("guest profile preview", () => {
 it("normalizes Arabic marks, punctuation and spacing", () => expect(normalizeGuestProfileName(" مُحَمَّد، علي ")).toBe(normalizeGuestProfileName("محمد علي")));
 it("flags normalized name candidates without merging profiles", () => {
  const a=createGuestProfilePreview({propertyId:"p",displayName:"Alaa Mohamed",email:"",phone:"",preferredLanguage:"ar"},1);
  const b=createGuestProfilePreview({propertyId:"p",displayName:"alaa-mohamed",email:"",phone:"",preferredLanguage:"en"},2);
  expect(findGuestProfileNameMatches([a,b],"ALAA Mohamed")).toHaveLength(2); expect(a.id).not.toBe(b.id);
 });
 it("ignores blank search names", () => expect(findGuestProfileNameMatches([],"  ")).toEqual([]));
});


describe("guest profile potential duplicate detection", () => {
  const profiles = [
    { id: "G1", propertyId: "P1", displayName: "Mariam Hassan", email: "mariam@example.test", phone: "+20 100-222-3333", preferredLanguage: "ar" as const, createdAt: "2026-12-01T00:00:00Z" },
  ];
  it("matches normalized name, email and phone without merging records", () => {
    expect(findGuestProfilePotentialMatches(profiles, { displayName: "  MARIAM   HASSAN " })).toMatchObject([{ profile: { id: "G1" }, matchedOn: ["name"] }]);
    expect(findGuestProfilePotentialMatches(profiles, { displayName: "Different Name", email: " MARIAM@EXAMPLE.TEST " })).toMatchObject([{ profile: { id: "G1" }, matchedOn: ["email"] }]);
    expect(findGuestProfilePotentialMatches(profiles, { displayName: "Different Name", phone: "201002223333" })).toMatchObject([{ profile: { id: "G1" }, matchedOn: ["phone"] }]);
  });
  it("reports all matching signals and ignores empty contact fields", () => {
    expect(findGuestProfilePotentialMatches(profiles, { displayName: "Mariam Hassan", email: "mariam@example.test", phone: "+20 100 222 3333" })[0]?.matchedOn).toEqual(["name", "email", "phone"]);
    expect(findGuestProfilePotentialMatches(profiles, { displayName: "Another Person" })).toEqual([]);
  });
});
