// Standalone one-shot runner. Not imported by any web route or automatically scheduled.
import { SQL } from "bun";
import process from "node:process";
import { createResendBookingSender, dispatchOneEmail } from "../src/server/email-dispatch.server.ts";

async function main(){
 const mode=process.argv[2];
 if(process.argv.length!==3||!["--check","--send"].includes(mode))throw new Error("invalid_mode");
 if(mode==="--send"&&process.env.HOTEL_BOOKING_EMAIL_WORKER_ENABLED!=="true")throw new Error("worker_disabled");
 const raw=process.env.HOTEL_EMAIL_WORKER_DATABASE_URL;
 if(!raw)throw new Error("missing_database");
 const url=new URL(raw);
 if(!["postgres:","postgresql:"].includes(url.protocol)||url.username!=="hotel_email_worker_login"||
    !/^db\.[a-z0-9]+\.supabase\.co$/.test(url.hostname)||url.port!=="5432"||
    url.pathname!=="/postgres"||!url.password||url.hash||url.searchParams.size!==1||url.searchParams.get("sslmode")!=="verify-full")
  throw new Error("invalid_database_configuration");
 // Explicit project pin prevents accidental cross-project dispatch.
 const project=process.env.HOTEL_EMAIL_WORKER_PROJECT_REF;
 if(!project||url.hostname!=="db."+project+".supabase.co")throw new Error("project_mismatch");
 const sql=new SQL({url:url.toString(),max:1,connectionTimeout:10,idleTimeout:5});
 try{
  const [identity]=await sql`select current_user::text as name, pg_has_role(current_user,'hotel_email_worker','USAGE') as worker,
    (rolsuper or rolcreaterole or rolcreatedb or rolreplication or rolbypassrls) as elevated
    from pg_catalog.pg_roles where rolname=current_user`;
  if(identity?.name!=="hotel_email_worker_login"||identity.worker!==true||identity.elevated!==false)throw new Error("wrong_database_role");
  if(mode==="--check"){process.stdout.write("Booking email worker connection and role verified; no messages sent.\n");return;}
  const send=createResendBookingSender({apiKey:process.env.HOTEL_RESEND_API_KEY,from:process.env.HOTEL_EMAIL_FROM,accountUrl:process.env.HOTEL_CUSTOMER_ACCOUNT_URL,enabled:true});
  // Each statement commits independently before an external side effect.
  await sql`select hotel_delivery.prepare()`;
  const store={
   async leaseOne(){
    const [row]=await sql`select job_id::text as "jobId",token::text as token from hotel_delivery.lease_booking()`;
    return row??null;
   },
   async begin(lease){
    const [row]=await sql`select hotel_delivery.begin_booking(${lease.jobId}::uuid,${lease.token}::uuid) as payload`;
    return row?.payload??null;
   },
   async finish(lease,outcome){
    const reference=outcome.kind==="accepted"?outcome.reference:null;
    const [row]=await sql`select hotel_delivery.finish_booking(${lease.jobId}::uuid,${lease.token}::uuid,${outcome.kind}::text,${reference}::text) as ok`;
    return row?.ok===true;
   },
  };
  const stats={recorded:0,skipped:0,unconfirmed:0};
  const stop=Date.now()+45000;
  for(let i=0;i<10&&Date.now()<stop;i++){
   const result=await dispatchOneEmail(store,send);
   if(result==="empty")break;
   stats[result]++;
   if(result==="unconfirmed")break;
  }
  process.stdout.write(JSON.stringify(stats)+"\n");
  if(stats.unconfirmed)process.exitCode=1;
 }finally{await sql.close({timeout:5});}
}
try{await main();}catch{
 // Never output provider payloads, URLs, addresses or credentials to process logs.
 process.stderr.write("Booking email worker stopped: check configuration, connection and job state.\n");
 process.exitCode=1;
}
