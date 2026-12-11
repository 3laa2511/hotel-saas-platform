import {describe,it,expect} from "vitest";
import {createInventoryPreview,createInventoryPortfolioState,replacePropertyInventory,postInventoryMovement} from "@/services/inventory-preview";
describe("shared property and portfolio inventory",()=>{
 it("keeps local movements visible centrally without changing other properties",()=>{
  const a=createInventoryPreview("A"),b=createInventoryPreview("B");
  const portfolio=createInventoryPortfolioState("company",[{id:"A",type:"property_warehouse",inventory:a},{id:"B",type:"property_warehouse",inventory:b}]);
  const result=postInventoryMovement(a,{type:"receipt",itemId:"ITM-HSK-002",locationId:"LOC-MAIN",quantity:1,unitCode:"litre",actorEmployeeId:"EMP",reason:"Sample receipt"});
  if(!result.ok)throw Error(result.error);
  const next=replacePropertyInventory(portfolio,"A",result.state);
  expect(next?.nodes[0]?.inventory.movements).toHaveLength(a.movements.length+1);
  expect(next?.nodes[1]?.inventory).toBe(b);
  expect(next?.transfers).toBe(portfolio.transfers);
  expect(portfolio.nodes[0]?.inventory).toBe(a);
  expect(replacePropertyInventory(portfolio,"B",result.state)).toBeNull();
  expect(replacePropertyInventory(portfolio,"missing",result.state)).toBeNull();
 });
});
