import {describe,it,expect} from "vitest";
import {inspectPdfJson,currentClamVersion} from "@/server/hr-scan-policy";
const pdf=(obj:unknown,encrypt=false,attachments:object={})=>JSON.stringify({version:2,encrypt:{encrypted:encrypt},attachments,qpdf:[{jsonversion:2},{"obj:1 0 R":{value:obj}}]});
describe("HR scanner admission policy",()=>{
 it("requires fresh dated ClamAV signatures",()=>{
  const now=Date.parse("2026-12-15T12:00:00Z");
  expect(currentClamVersion("ClamAV 1.4.3/28000/Mon Dec 14 12:00:00 2026",now)).not.toBeNull();
  expect(currentClamVersion("ClamAV 1.4.3/28000/Fri Dec 11 12:00:00 2026",now)).toBeNull();
  expect(currentClamVersion("ClamAV 1.4.3",now)).toBeNull();
 });
 it("rejects unknown structure, encryption, attachments and active PDF names",()=>{
  expect(inspectPdfJson(pdf({"/Type":"/Catalog","/Pages":"2 0 R"}))).toBe(true);
  expect(inspectPdfJson(pdf({"/Type":"/Catalog"},true))).toBe(false);
  expect(inspectPdfJson(pdf({},false,{"file.pdf":{}}))).toBe(false);
  for(const obj of [{"/OpenAction":{"/S":"/JavaScript"}},{"/#4aS":"u:script"},{"/A":{"/S":"/Launch"}},{"/Names":{"/EmbeddedFiles":{}}},{"/AcroForm":{}}])expect(inspectPdfJson(pdf(obj))).toBe(false);
  expect(inspectPdfJson("{}")).toBe(false);
 });
});
