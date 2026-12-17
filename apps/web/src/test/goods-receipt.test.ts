import { describe, it, expect, vi } from "vitest";
import { handleGoodsReceipt } from "@/server/identity.server";
import { receiptCommand } from "@/lib/goods-receipt";

const id = (n: number) => "10000000-0000-4000-8000-" + String(n).padStart(12,"0");
const scope = {companyId:id(1), propertyId:id(2), orderId:id(3)};
const cmd = {...scope, action:"receive", requestId:id(4), lines:[{
  lineId:id(5),locationId:id(6),accepted:"3.125",rejected:"1",reason:"Damaged carton",batch:null,expiry:null,
}]};
const config = {url:"https://hoteltest.supabase.co",publishableKey:"sb_publishable_test"};
const req = (data: unknown, headers: Record<string,string> = {}) => new Request("https://hotel.example/api/procurement/receipts", {
  method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer abc.def.xyz",...headers},
  body:JSON.stringify(data),
});
const mock = (data: unknown,status=200,live=true) => vi.fn<typeof fetch>()
  .mockResolvedValueOnce(Response.json({id:id(9),is_anonymous:false}))
  .mockResolvedValueOnce(Response.json(live))
  .mockResolvedValueOnce(Response.json(data,{status}));
describe("PI-06 boundary", () => {
  it("disabled by default at explicit gate", async () => {
    const f=vi.fn<typeof fetch>();
    expect((await handleGoodsReceipt(req(cmd),config,f,false)).status).toBe(503);
    expect(f).not.toHaveBeenCalled();
  });
  it("rejects injection, invalid quantities, repeated lines and fake approval", async () => {
    const f=vi.fn<typeof fetch>();
    for(const data of [
      {...cmd,actorId:id(9)}, {...cmd,approved:true},
      {...cmd,lines:[cmd.lines[0],cmd.lines[0]]},
      ...["-1","1e3","1.0001","NaN","0"].map(accepted=>({...cmd,lines:[{...cmd.lines[0],accepted,rejected:"0"}]})),
    ]) expect((await handleGoodsReceipt(req(data),config,f,true)).status).toBe(400);
    expect((await handleGoodsReceipt(req(cmd,{Origin:"https://other.example"}),config,f,true)).status).toBe(403);
    expect(f).not.toHaveBeenCalled();
  });
  it("passes signed request and exact decimal strings once; validates acknowledgement", async () => {
    const f=mock({id:id(4)});
    const res=await handleGoodsReceipt(req(cmd),config,f,true);
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toContain("no-store");
    expect(f).toHaveBeenCalledTimes(3);
    expect(JSON.parse(String(f.mock.calls[2]![1]?.body))).toEqual({
      c:id(1),p:id(2),req:id(4),body:{action:"receive",orderId:id(3),lines:cmd.lines},
    });
    expect((await handleGoodsReceipt(req(cmd),config,mock({id:id(8)}),true)).status).toBe(503);
  });
  it("rejects revoked session and masks upstream failures", async () => {
    const f=mock({},200,false);
    expect((await handleGoodsReceipt(req(cmd),config,f,true)).status).toBe(401);
    expect(f).toHaveBeenCalledTimes(2);
    for (const [upstream,status] of [[403,403],[409,409],[500,503]]) {
      const call=mock({detail:"private"},upstream);
      const result=await handleGoodsReceipt(req(cmd),config,call,true);
      expect(result.status).toBe(status);
      expect(await result.text()).not.toContain("private");
      expect(call).toHaveBeenCalledTimes(3);
    }
  });
  it("rejects cross-scope reports and invalid return source", async () => {
    const report={...scope,action:"report",lineId:id(5),skip:0};
    const totals={ordered:"5",delivered:"0",accepted:"0",rejected:"0",returnedAccepted:"0",returnedRejected:"0",remaining:"5"};
    const response={...scope,lineId:id(5),totals,events:[],more:false};
    expect((await handleGoodsReceipt(req(report),config,mock(response),true)).status).toBe(200);
    expect((await handleGoodsReceipt(req(report),config,mock({...response,propertyId:id(8)}),true)).status).toBe(503);
    expect(receiptCommand.safeParse({...scope,action:"return",requestId:id(4),lineId:id(5),sourceId:"invalid",quantity:"1",kind:"return_accepted",reason:"damage"}).success).toBe(false);
  });
});
