// Shared scanner execution. Production never passes a test signature database.
import {writeFile} from "node:fs/promises";
import {join} from "node:path";
import {inspectPdfJson} from "../src/server/hr-scan-policy.ts";
export async function scan(bytes,dir,run){
 if(bytes.subarray(0,5).toString("ascii")!=="%PDF-")return "rejected";
 const path=join(dir,"document.pdf");await writeFile(path,bytes,{mode:0o600,flag:"wx"});
 try{await run("/usr/bin/clamscan",["--no-summary","--stdout","--alert-exceeds-max=yes","--alert-encrypted=yes",path],dir,45000);}catch(e){return e?.code===1?"rejected":"failed";}
 try{await run("/usr/bin/qpdf",["--check",path],dir,25000);const r=await run("/usr/bin/qpdf",["--json=2","--json-stream-data=none",path],dir,25000);return inspectPdfJson(r.stdout)?"clean":"rejected";}catch(e){return e?.code===2||e?.code===3?"rejected":"failed";}
}

