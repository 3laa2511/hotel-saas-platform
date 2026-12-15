// Conservative PDF admission rules. This is not a proof of absence of malicious content.
const blocked=new Set(["/JavaScript","/JS","/OpenAction","/AA","/Launch","/EmbeddedFiles","/EmbeddedFile","/EF","/Filespec","/RichMedia","/XFA","/AcroForm","/SubmitForm","/ImportData","/URI","/GoToR","/Movie","/Sound","/3D","/Collection","/Rendition"]);
function decodeName(value:string){return value.replace(/#([0-9a-f]{2})/gi,(_match,hex:string)=>String.fromCharCode(parseInt(hex,16)));}
function safeObjects(root:unknown):boolean{
 const stack:unknown[]=[root];let count=0;
 while(stack.length){const value=stack.pop();if(++count>300000)return false;
  if(typeof value==="string"){if(value.startsWith("/")&&blocked.has(decodeName(value)))return false;continue;}
  if(Array.isArray(value)){for(const x of value)stack.push(x);continue;}
  if(value&&typeof value==="object")for(const [k,v] of Object.entries(value)){if(blocked.has(decodeName(k)))return false;stack.push(v);}
 }
 return true;
}
export function inspectPdfJson(raw:string):boolean{
 try{
  const q=JSON.parse(raw) as {version?:unknown;encrypt?:{encrypted?:unknown};attachments?:unknown;qpdf?:unknown};
  if(q.version!==2||q.encrypt?.encrypted!==false||!q.attachments||typeof q.attachments!=="object"||Array.isArray(q.attachments)||Object.keys(q.attachments).length||!Array.isArray(q.qpdf)||q.qpdf.length<2)return false;
  return safeObjects(q.qpdf);
 }catch{return false;}
}
export function currentClamVersion(raw:string,now:number):string|null{
 const line=raw.trim(),m=/^ClamAV [^\s/]+\/[0-9]+\/(.+)$/.exec(line);
 if(!m?.[1]||line.length>160)return null;
 const stamp=Date.parse(m[1].trim()+" UTC");
 if(!Number.isFinite(stamp)||stamp>now+300000||now-stamp>48*3600000)return null;
 return line;
}
