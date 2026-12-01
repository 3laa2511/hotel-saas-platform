import { describe, expect, it } from "vitest";
import { createGuestProfilePreview, findGuestProfileNameMatches, normalizeGuestProfileName } from "@/fixtures/guest-profiles";
describe("guest profile preview", () => {
 it("normalizes Arabic marks, punctuation and spacing", () => expect(normalizeGuestProfileName(" مُحَمَّد، علي ")).toBe(normalizeGuestProfileName("محمد علي")));
 it("flags normalized name candidates without merging profiles", () => {
  const a=createGuestProfilePreview({propertyId:"p",displayName:"Alaa Mohamed",email:"",phone:"",preferredLanguage:"ar"},1);
  const b=createGuestProfilePreview({propertyId:"p",displayName:"alaa-mohamed",email:"",phone:"",preferredLanguage:"en"},2);
  expect(findGuestProfileNameMatches([a,b],"ALAA Mohamed")).toHaveLength(2); expect(a.id).not.toBe(b.id);
 });
 it("ignores blank search names", () => expect(findGuestProfileNameMatches([],"  ")).toEqual([]));
});
