import {describe,it,expect,vi} from "vitest";
import {generateKeyPairSync,verify} from "node:crypto";
import {Buffer} from "node:buffer";
import {createPushSender,validPushEndpoint} from "@/server/web-push.server";
const {privateKey,publicKey}=generateKeyPairSync("ec",{namedCurve:"P-256"});
const jwk=publicKey.export({format:"jwk"});
const vapid=Buffer.concat([Buffer.from([4]),Buffer.from(jwk.x??"","base64url"),Buffer.from(jwk.y??"","base64url")]).toString("base64url");
const pem=privateKey.export({format:"pem",type:"pkcs8"}).toString();
const endpoint="https://fcm.googleapis.com/fcm/send/synthetic";
describe("payload-free Web Push",()=>{
 it("signs the expected audience and sends no private payload",async()=>{
  const f=vi.fn<typeof fetch>().mockResolvedValue(new Response(null,{status:201}));
  expect(await createPushSender(pem,vapid,"mailto:ops@example.test",f)(endpoint)).toBe("accepted");
  const init=f.mock.calls[0]?.[1];
  const header=new Headers(init?.headers).get("Authorization")??"";
  const jwt=header.split("t=")[1]?.split(",")[0]??"";
  const [h,p,s]=jwt.split(".");
  expect(verify("sha256",Buffer.from(h+"."+p),{key:publicKey,dsaEncoding:"ieee-p1363"},Buffer.from(s??"","base64url"))).toBe(true);
  expect(JSON.parse(Buffer.from(p??"","base64url").toString()).aud).toBe("https://fcm.googleapis.com");
  expect(init?.body).toBeUndefined();
  expect(init?.redirect).toBe("error");
 });
 it("rejects unsafe endpoints and mismatched signing keys",async()=>{
  const f=vi.fn<typeof fetch>();
  const send=createPushSender(pem,vapid,"mailto:ops@example.test",f);
  for(const ep of ["http://fcm.googleapis.com/fcm/send/a","https://127.0.0.1/a","https://fcm.googleapis.com.evil.test/fcm/send/a","https://fcm.googleapis.com@evil.test/fcm/send/a","https://fcm.googleapis.com/v1/projects/a"]){
   expect(validPushEndpoint(ep)).toBe(false);expect(await send(ep)).toBe("failed");
  }
  expect(f).not.toHaveBeenCalled();
  expect(()=>createPushSender(pem,"wrong","mailto:ops@example.test",f)).toThrow();
 });
 it("expires removed devices and does not retry ambiguous delivery",async()=>{
  const f=vi.fn<typeof fetch>().mockResolvedValueOnce(new Response(null,{status:410})).mockResolvedValueOnce(new Response(null,{status:503})).mockRejectedValueOnce(new Error("network"));
  const send=createPushSender(pem,vapid,"mailto:ops@example.test",f);
  expect(await send(endpoint)).toBe("expired");
  expect(await send(endpoint)).toBe("uncertain");
  expect(await send(endpoint)).toBe("uncertain");
  expect(f).toHaveBeenCalledTimes(3);
 });
});
