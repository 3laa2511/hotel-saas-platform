// Offline only. Read the single tagged, synthetic database snapshot printed before rollback.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
const {matchSupplierInvoice:match, independentInvoiceReviewer:independent}=
 await import(pathToFileURL(process.argv[2]).href);
const input=readFileSync(0,"utf8").split(/\r?\n/).filter(s=>s.startsWith("PI08_INPUT="));
assert.equal(input.length,1);
const source=JSON.parse(input[0].slice("PI08_INPUT=".length));
const {companyId,propertyId,supplierId,orderId,currency,lines}=source;
assert.equal(lines.length,1);
const [line]=lines;
assert.deepEqual([line.ordered,line.accepted,line.returned,line.unitPriceMinor],[10,6,2,100]);
assert.equal(source.commitmentMinor,1000);
const invoice=(quantity,reference)=>({
 companyId,propertyId,supplierId,orderId,currency,reference,totalMinor:quantity*line.unitPriceMinor,
 lines:[{orderLineId:line.id,unitId:line.unitId,unitPriceMinor:line.unitPriceMinor,quantity,discountMinor:0,taxMinor:0}]
});
const full=invoice(4,"QA-101");
const ok=match(source,full,[]);
assert.equal(ok.ok,true);
assert.equal(ok.totalMinor,400);
assert.equal(ok.lines[0].costCentreId,line.costCentreId);
function reject(result,issue){
 assert.equal(result.ok,false);
 assert.ok(result.issues.includes(issue),issue);
}
reject(match(source,invoice(5,"QA-102"),[]),"quantity");
reject(match(source,full,["  qa-101 "]),"duplicate_reference");
reject(match(source,{...full,propertyId:"other-property"},[]),"scope");
reject(match(source,{...full,currency:"USD"},[]),"scope");
for(const [field,value,issue] of [["unitPriceMinor",99,"price"],["unitId","wrong-unit","unit"],["taxMinor",1,"tax"],["discountMinor",1,"discount"]]){
 reject(match(source,{...full,lines:[{...full.lines[0],[field]:value}]},[]),issue);
}
const first=match(source,invoice(3,"QA-103"),[]);
assert.equal(first.ok,true);
const {quantity,net,tax,discount}=first.lines[0];
const partial={...source,lines:[{...line,allocatedQuantity:quantity,allocated:{net,tax,discount}}]};
assert.equal(match(partial,invoice(1,"QA-104"),["QA-103"]).ok,true);
reject(match(partial,invoice(2,"QA-105"),["QA-103"]),"quantity");
assert.equal(independent("submitter",["submitter","buyer"]),false);
console.log("PASS four retained pairs, partial split, duplicate, scope, price, unit, tax, discount and overbilling checks");
