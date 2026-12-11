import {describe,it,expect} from "vitest";
import {buildApprovalInbox,type ApprovalInboxCandidate} from "@/services/approval-inbox-preview";
describe("local approval worklist",()=>{
it("filters by property, module access, pending status and duplicate source identity",()=>{const row:ApprovalInboxCandidate={source:"journal",id:"J",propertyId:"P",module:"folios",label:"Journal",actorId:"A",status:"draft"};const result=buildApprovalInbox({propertyId:"P",actorId:"A",allowedModules:["folios"],candidates:[row,row,{...row,id:"foreign",propertyId:"X"},{...row,id:"done",status:"posted"},{...row,id:"leave",source:"leave",module:"hr",status:"submitted"}]});expect(result).toEqual([{...row,ownRequest:true}]);});
});
