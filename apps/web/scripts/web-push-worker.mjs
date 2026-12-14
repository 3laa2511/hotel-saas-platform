// Explicit one-shot worker; no automatic scheduler or public endpoint.
import {SQL} from "bun";
import process from "node:process";
import {createPushSender} from "../src/server/web-push.server.ts";
async function main(){
 const mode=process.argv[2];
 if(process.argv.length!==3||!["--check","--send"].includes(mode))throw new Error("invalid_mode");
 if(mode==="--send"&&process.env.HOTEL_WEB_PUSH_WORKER_ENABLED!=="true")throw new Error("disabled");
 const url=new URL(process.env.HOTEL_PUSH_WORKER_DATABASE_URL??"");
 if(!["postgres:","postgresql:"].includes(url.protocol)||url.username!=="hotel_push_worker_login"||!/^db\.[a-z0-9]+\.supabase\.co$/.test(url.hostname)||url.hostname!=="db."+process.env.HOTEL_PUSH_WORKER_PROJECT_REF+".supabase.co"||url.port!=="5432"||url.pathname!=="/postgres"||!url.password||url.hash||url.searchParams.size!==1||url.searchParams.get("sslmode")!=="verify-full")throw new Error("unsafe_database");
 const sql=new SQL({url:url.toString(),max:1,connectionTimeout:10,idleTimeout:5});
 try{
  const [identity]=await sql`select current_user::text as name,pg_has_role(current_user,'hotel_push_worker','USAGE') as worker,(rolsuper or rolcreaterole or rolcreatedb or rolreplication or rolbypassrls) as elevated from pg_catalog.pg_roles where rolname=current_user`;
  if(identity?.name!=="hotel_push_worker_login"||identity.worker!==true||identity.elevated!==false)throw new Error("wrong_role");
  if(mode==="--check"){process.stdout.write("Push worker connection and role verified; no notifications sent.\n");return;}
  const send=createPushSender(process.env.HOTEL_WEB_PUSH_PRIVATE_PEM??"",process.env.HOTEL_WEB_PUSH_PUBLIC_KEY??"",process.env.HOTEL_WEB_PUSH_CONTACT??"");
  const counts={accepted:0,failed:0,expired:0,uncertain:0};
  const stop=Date.now()+45000;
  for(let i=0;i<10&&Date.now()<stop;i++){
   const [job]=await sql`select * from hotel_push_delivery.take_one()`;
   if(!job)break;
   const outcome=await send(job.endpoint);
   const [result]=await sql`select hotel_push_delivery.finish(${job.attempt_id}::uuid,${outcome}::text) as ok`;
   if(result?.ok!==true)throw new Error("finish_failed");
   counts[outcome]++;
  }
  process.stdout.write(JSON.stringify(counts)+"\n");
 }finally{await sql.close({timeout:5});}
}
try{await main();}catch{process.stderr.write("Push worker stopped; check configuration and attempt states.\n");process.exitCode=1;}
