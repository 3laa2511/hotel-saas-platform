import { describe, expect, it, vi } from "vitest";
import { movementCommand, validateMovementResponse } from "@/lib/stock-movements";
import { handleStockMovement } from "@/server/identity.server";

const c = "10000000-0000-4000-8000-000000000001";
const p = "20000000-0000-4000-8000-000000000001";
const i = "30000000-0000-4000-8000-000000000001";
const l = "40000000-0000-4000-8000-000000000001";
const request = {companyId:c, propertyId:p, action:"submit", kind:"reserve", requestId:i, itemId:i, locationId:l,
  destinationId:null, lotKey:"", departmentId:null, quantity:"1.123456", reason:"Testing"};
describe("PI-07 boundary contract", () => {
  it("accepts exact decimal strings", () => expect(movementCommand.safeParse(request).success).toBe(true));
  it.each(["0", "-1", "1e2", "1.1234567", "1000000000000"] )("rejects invalid quantity %s", (quantity) =>
    expect(movementCommand.safeParse({...request, quantity}).success).toBe(false));
  it("rejects caller-selected actor and self-destination", () => {
    expect(movementCommand.safeParse({...request, actor:i}).success).toBe(false);
    expect(movementCommand.safeParse({...request, kind:"transfer", destinationId:l}).success).toBe(false);
  });
  it("permits zero count, not zero reservation", () => expect(movementCommand.safeParse({...request, kind:"count", quantity:"0"}).success).toBe(true));
  it("rejects another property's response", () => {
    const q = movementCommand.parse({companyId:c, propertyId:p, action:"read", kind:"balances", term:"", page:0});
    expect(() => validateMovementResponse({companyId:c, propertyId:i, kind:"balances", page:0, more:false, items:[]}, q)).toThrow();
  });
  it("disabled by default when flag is false; no provider call", async () => {
    const fetcher = vi.fn<typeof fetch>();
    const result = await handleStockMovement(new Request("https://example.test/api/inventory/movements",{method:"POST"}), {url:"https://example.test", publishableKey:"unused"}, fetcher, false);
    expect(result.status).toBe(503); expect(fetcher).not.toHaveBeenCalled();
  });
});
