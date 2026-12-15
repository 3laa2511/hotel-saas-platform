// Synthetic data only. Exercises real CLI engines, with a private test signature DB.
import assert from "node:assert/strict";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {mkdtemp,writeFile,rm,readFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {scan} from "./hr-file-scan-core.mjs";
const exec=promisify(execFile),root=await mkdtemp(join(tmpdir(),"hotel-hr-cli-test-")),db=join(root,"test.ndb");
const marker="HOTEL_HR_SYNTHETIC_SIGNATURE_TEST_2026";
function pdf(extra="",comment=""){
 const objects=["<< /Type /Catalog /Pages 2 0 R "+extra+" >>","<< /Type /Pages /Kids [3 0 R] /Count 1 >>","<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << >> /Contents 4 0 R >>","<< /Length 0 >>\nstream\nendstream"];
 let text="%PDF-1.4\n"+(comment?"% "+comment+"\n":""),offsets=[];
 for(let i=0;i<objects.length;i++){offsets.push(Buffer.byteLength(text));text+=(i+1)+" 0 obj\n"+objects[i]+"\nendobj\n";}
 const xref=Buffer.byteLength(text);text+="xref\n0 "+(objects.length+1)+"\n0000000000 65535 f \n"+offsets.map(x=>String(x).padStart(10,"0")+" 00000 n \n").join("")+"trailer\n<< /Size "+(objects.length+1)+" /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF\n";
 return Buffer.from(text);
}
const run=(command,args,dir,timeout=30000,maxBuffer=8*1024*1024)=>exec(command,command==="/usr/bin/clamscan"?["--database="+db,...args]:args,{cwd:dir,timeout,maxBuffer,encoding:"utf8",env:{PATH:"/usr/bin:/bin",LANG:"C",LC_ALL:"C",TZ:"UTC",HOME:dir}});
async function check(name,bytes,expected,runner=run){const dir=await mkdtemp(join(root,"case-"));const actual=await scan(bytes,dir,runner);assert.equal(actual,expected,name);console.log(name+": "+actual);}
try{
 await writeFile(db,"HotelHrSyntheticMarker:0:*:"+Buffer.from(marker).toString("hex")+"\n");
 await check("clean synthetic PDF",pdf(),"clean");
 await check("synthetic signature detection",pdf("",marker),"rejected");
 await check("active document action",pdf("/OpenAction << /S /JavaScript /JS (void 0) >>"),"rejected");
 await check("malformed PDF",Buffer.from("%PDF-1.4\ninvalid\n"),"rejected");
 await check("non PDF",Buffer.from("not a PDF"),"rejected");
 const plain=join(root,"plain.pdf"),encrypted=join(root,"encrypted.pdf");await writeFile(plain,pdf());
 await run("/usr/bin/qpdf",["--encrypt","test-password","owner-password","256","--",plain,encrypted],root);
 await check("encrypted PDF",await readFile(encrypted),"rejected");
 await check("engine unavailable fails closed",pdf(),"failed",async()=>{throw Error("fixture engine unavailable");});
 console.log("Real ClamAV and qpdf CLI checks passed; synthetic signatures only.");
}finally{await rm(root,{recursive:true,force:true});}
