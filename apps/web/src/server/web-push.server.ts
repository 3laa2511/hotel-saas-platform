import {createPrivateKey,createPublicKey,sign} from "node:crypto";
import {Buffer} from "node:buffer";
type Outcome="accepted"|"failed"|"uncertain"|"expired";
// Explicit provider allowlist. Never follow redirects or send to arbitrary customer URLs.
export function validPushEndpoint(endpoint:string){
 if(endpoint.length>1800)return false;
 try{
  const u=new URL(endpoint);
  if(u.protocol!=="https:"||u.username||u.password||u.port||u.hash||u.search)return false;
  return (u.hostname==="fcm.googleapis.com"&&/^\/fcm\/send\/[A-Za-z0-9_:-]+$/.test(u.pathname))
   ||(u.hostname==="updates.push.services.mozilla.com"&&/^\/wpush\/v2\/[A-Za-z0-9_-]+$/.test(u.pathname))
   ||(u.hostname==="web.push.apple.com"&&/^\/[A-Za-z0-9_-]+$/.test(u.pathname));
 }catch{return false;}
}
const encode=(value:unknown)=>Buffer.from(JSON.stringify(value)).toString("base64url");
/** RFC 8292 ES256 VAPID; no payload or customer data leaves the app. */
export function createPushSender(privatePem:string,publicKey:string,contact:string,fetcher:typeof fetch=fetch){
 if(!/^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact))throw new Error("invalid_contact");
 const key=createPrivateKey(privatePem),jwk=createPublicKey(key).export({format:"jwk"});
 if(jwk.kty!=="EC"||jwk.crv!=="P-256"||!jwk.x||!jwk.y)throw new Error("invalid_vapid_key");
 const derived=Buffer.concat([Buffer.from([4]),Buffer.from(jwk.x,"base64url"),Buffer.from(jwk.y,"base64url")]).toString("base64url");
 if(derived!==publicKey)throw new Error("key_mismatch");
 return async(endpoint:string):Promise<Outcome>=>{
  if(!validPushEndpoint(endpoint))return "failed";
  const origin=new URL(endpoint).origin;
  const unsigned=encode({typ:"JWT",alg:"ES256"})+"."+encode({aud:origin,exp:Math.floor(Date.now()/1000)+3600,sub:contact});
  const signature=sign("sha256",Buffer.from(unsigned),{key,dsaEncoding:"ieee-p1363"}).toString("base64url");
  try{
   const response=await fetcher(endpoint,{method:"POST",headers:{Authorization:"vapid t="+unsigned+"."+signature+", k="+derived,TTL:"60","Content-Length":"0"},redirect:"error",cache:"no-store",signal:AbortSignal.timeout(10000)});
   if(response.status===404||response.status===410)return "expired";
   if(response.status===201||response.status===202)return "accepted";
   if(response.status>=400&&response.status<500)return "failed";
   return "uncertain";
  }catch{return "uncertain";}
 };
}
