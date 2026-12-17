import { describe, expect, it } from "vitest";
import { stockCommand } from "@/lib/stock-master";
const companyId="10000000-0000-4000-8000-000000000041", propertyId="20000000-0000-4000-8000-000000000041", requestId="50000000-0000-4000-8000-000000000041";
const scope={companyId,propertyId,requestId,action:"write",kind:"category",data:{code:"LINEN",name_ar:"مفروشات",name_en:"Linen"}};
describe("stock master boundary",()=>{
 it("accepts bilingual catalogue data",()=>expect(stockCommand.safeParse(scope).success).toBe(true));
 it("rejects direct balance mutation",()=>expect(stockCommand.safeParse({...scope,kind:"balance",data:{available:100}}).success).toBe(false));
 it("rejects extra fields",()=>expect(stockCommand.safeParse({...scope,data:{...scope.data,on_hand:100}}).success).toBe(false));
 it("rejects floating-point or over-precision conversion factors",()=>{
 const d={...scope,kind:"conversion",data:{item_id:requestId,unit_id:propertyId,factor:"1.0000001"}};
 expect(stockCommand.safeParse(d).success).toBe(false);
 expect(stockCommand.safeParse({...d,data:{...d.data,factor:1}}).success).toBe(false);
 expect(stockCommand.safeParse({...d,data:{...d.data,factor:"1.25"}}).success).toBe(true);
 });
 it("rejects unscoped reads",()=>expect(stockCommand.safeParse({action:"read",kind:"item",term:"",page:0}).success).toBe(false));
});
