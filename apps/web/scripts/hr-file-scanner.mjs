// One-shot scanner. Run in a dedicated, resource-limited Linux worker, never in the web runtime.
import process from "node:process";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {mkdtemp,writeFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createHash} from "node:crypto";
import {inspectPdfJson,currentClamVersion} from "../src/server/hr-scan-policy.ts";
const exec=promisify(execFile),uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,hash=/^[0-9a-f]{64}$/;
const run=(command,args,dir,timeout=30000,maxBuffer=8*1024*1024)=>exec(command,args,{cwd:dir,timeout,maxBuffer,encoding:"utf8",env:{PATH:"/usr/bin:/bin",LANG:"C",LC_ALL:"C",TZ:"UTC",HOME:dir}});
async function readPdf(r,limit){
 if(!r.ok||!r.body||r.headers.get("content-type")?.split(";")[0]!=="application/pdf")throw Error("file_unavailable");
 const length=r.headers.get("content-length");if(length!==null&&(!/^\d+$/.test(length)||Number(length)>limit))throw Error("size");
 const reader=r.body.getReader(),buffer=Buffer.alloc(limit);let size=0;
 try{while(true){const q=await reader.read();if(q.done)break;if(size+q.value.byteLength>limit){await reader.cancel();throw Error("size");}buffer.set(q.value,size);size+=q.value.byteLength;}}finally{reader.releaseLock();}
 return buffer.subarray(0,size);
}
async function scan(bytes,dir){
 if(bytes.subarray(0,5).toString("ascii")!=="%PDF-")return "rejected";
 const path=join(dir,"document.pdf");await writeFile(path,bytes,{mode:0o600,flag:"wx"});
 try{await run("/usr/bin/clamscan",["--no-summary","--stdout","--alert-exceeds-max=yes","--alert-encrypted=yes",path],dir,45000);}catch(e){return e?.code===1?"rejected":"failed";}
 try{await run("/usr/bin/qpdf",["--check",path],dir,25000);const r=await run("/usr/bin/qpdf",["--json=2","--json-stream-data=none",path],dir,25000);return inspectPdfJson(r.stdout)?"clean":"rejected";}catch(e){return e?.code===2||e?.code===3?"rejected":"failed";}
}
async function main(){
 const mode=process.argv[2];if(process.argv.length!==3||!["--check","--scan"].includes(mode))throw Error("mode");
 if(mode==="--scan"&&process.env.HOTEL_HR_FILE_SCANNER_ENABLED!=="true")throw Error("disabled");
 const ref=process.env.HOTEL_HR_FILE_SCANNER_PROJECT_REF??"",key=process.env.HOTEL_HR_FILE_SCANNER_PUBLISHABLE_KEY??"",email=process.env.HOTEL_HR_FILE_SCANNER_EMAIL??"",password=process.env.HOTEL_HR_FILE_SCANNER_PASSWORD??"";
 if(!/^[a-z0-9]{10,64}$/.test(ref)||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)||!email||!password)throw Error("configuration");
 const root="https://"+ref+".supabase.co";
 const tmp=await mkdtemp(join(tmpdir(),"hotel-hr-scan-"));let token="";
 try{
  const version=currentClamVersion((await run("/usr/bin/clamscan",["--version"],tmp,10000)).stdout,Date.now());if(!version)throw Error("signature_database_stale");
  const qpdf=(await run("/usr/bin/qpdf",["--version"],tmp,10000)).stdout.split("\n")[0]?.trim();if(!qpdf||!/^qpdf version [0-9]+\./.test(qpdf))throw Error("qpdf_unavailable");
  const engine=(version+"; "+qpdf).slice(0,160);
  async function request(path,method,body){
   return fetch(root+path,{method,headers:{apikey:key,...(token?{Authorization:"Bearer "+token}:{}),...(body!==undefined?{"Content-Type":"application/json"}:{})},...(body!==undefined?{body:JSON.stringify(body)}:{}),redirect:"error",cache:"no-store",signal:AbortSignal.timeout(20000)});
  }
  const login=await request("/auth/v1/token?grant_type=password","POST",{email,password});if(!login.ok)throw Error("scanner_auth");
  const auth=await login.json();if(typeof auth?.access_token!=="string"||!/^[-A-Za-z0-9_]+\.[-A-Za-z0-9_]+\.[-A-Za-z0-9_]+$/.test(auth.access_token)||auth.user?.is_anonymous!==false)throw Error("scanner_auth");
  token=auth.access_token;
  const rpc=async(name,args)=>{const r=await request("/rest/v1/rpc/"+name,"POST",args);if(!r.ok)throw Error("scanner_rpc");return r.json();};
  if(await rpc("hotel_hr_file_scanner_ready",{})!==true)throw Error("scanner_role");
  if(mode==="--check"){process.stdout.write("Scanner identity and signature freshness verified; no files claimed.\n");return;}
  const counts={clean:0,rejected:0,failed:0};
  for(let i=0;i<3;i++){
   const job=await rpc("hotel_hr_file_claim",{});if(job===null)break;
   if(!uuid.test(job?.id??"")||!uuid.test(job?.claimId??"")||!hash.test(job?.sha256??"")||!Number.isInteger(job?.size)||job.size<5||job.size>4194304)throw Error("invalid_claim");
   let verdict="failed",digest=null,bytesCount=0;const dir=await mkdtemp(join(tmp,"job-"));
   try{const response=await request("/storage/v1/object/authenticated/hotel-hr-private-v1/"+job.id+".pdf","GET");const bytes=await readPdf(response,job.size);bytesCount=bytes.byteLength;digest=createHash("sha256").update(bytes).digest("hex");verdict=bytesCount!==job.size||digest!==job.sha256?"rejected":await scan(bytes,dir);}catch{verdict="failed";}finally{await rm(dir,{recursive:true,force:true});}
   if(await rpc("hotel_hr_file_finish",{item:job.id,claim:job.claimId,verdict,digest,bytes:bytesCount,engine})!==true)throw Error("finish_failed");
   counts[verdict]++;
  }
  process.stdout.write(JSON.stringify(counts)+"\n");
 }finally{
  if(token)try{await fetch(root+"/auth/v1/logout?scope=local",{method:"POST",headers:{apikey:key,Authorization:"Bearer "+token},redirect:"error",signal:AbortSignal.timeout(5000)});}catch{/* token expires; no logs */}
  await rm(tmp,{recursive:true,force:true});
 }
}
try{await main();}catch{process.stderr.write("HR file scanner stopped; check isolated worker configuration, fresh signatures and claim state.\n");process.exitCode=1;}
