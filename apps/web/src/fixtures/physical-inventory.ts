export type InventoryClass = "durable_asset" | "consumable" | "linen" | "building_fixture" | "room_capability";
export type InventoryOwner = "maintenance" | "inventory" | "laundry" | "facilities" | "housekeeping";
export type InventoryObservation = "present" | "absent" | "damaged" | "inaccessible" | "unsafe" | "not_applicable" | "unable_to_verify" | "additional";
export type ConditionGrade = "good" | "normal_wear" | "cosmetic_defect" | "functional_defect" | "damaged" | "hygiene_concern" | "potential_hazard" | "unusable" | "unable_to_assess" | "not_applicable";
export type FindingSeverity = "critical" | "high" | "moderate" | "low" | "observation";
export type RoundStatus = "draft" | "submitted" | "approved_to_execute" | "in_progress" | "discrepancies_pending" | "corrections_in_progress" | "reverification_required" | "final_review" | "approved" | "conditionally_accepted" | "rejected" | "closed";
export type FindingStatus = "open" | "triaged" | "referred" | "awaiting_reinspection" | "reinspected" | "accepted_exception" | "closed";

export type CatalogueItem = { id: string; name: { ar: string; en: string }; classification: InventoryClass; owner: InventoryOwner; expectedQuantity: number | null; required: boolean; zone: string };
export type Observation = { id: string; itemId: string; roomId: string; outcome: InventoryObservation; condition: ConditionGrade; observedQuantity: number | null; severity: FindingSeverity; note: string; evidenceReference: string; verifier: string; createdAt: string; status: FindingStatus; route: InventoryOwner; history: { action: string; actor: string; at: string; note: string }[] };
export type VerificationRound = { id: string; propertyId: string; title: string; templateVersion: string; status: RoundStatus; rooms: string[]; coordinator: string; verifier: string; reviewer: string; approver: string; observations: Observation[]; history: { action: string; actor: string; at: string; note: string }[] };

export const inventoryCatalogue: CatalogueItem[] = [
 { id:"BED-001", name:{ar:"السرير والمرتبة",en:"Bed and mattress"}, classification:"durable_asset", owner:"maintenance", expectedQuantity:1, required:true, zone:"sleeping" },
 { id:"TV-001", name:{ar:"تلفزيون",en:"Television"}, classification:"durable_asset", owner:"maintenance", expectedQuantity:1, required:false, zone:"sleeping" },
 { id:"SAFE-001", name:{ar:"خزنة الغرفة",en:"In-room safe"}, classification:"durable_asset", owner:"maintenance", expectedQuantity:1, required:false, zone:"sleeping" },
 { id:"SHOWER-001", name:{ar:"الدش والخلاط",en:"Shower and mixer"}, classification:"building_fixture", owner:"facilities", expectedQuantity:1, required:true, zone:"bathroom" },
 { id:"GRAB-001", name:{ar:"مقبض دعم",en:"Support grab bar"}, classification:"building_fixture", owner:"facilities", expectedQuantity:null, required:false, zone:"bathroom" },
 { id:"TOWEL-001", name:{ar:"مناشف",en:"Towels"}, classification:"linen", owner:"laundry", expectedQuantity:2, required:true, zone:"bathroom" },
 { id:"SOAP-001", name:{ar:"مستلزمات استهلاكية",en:"Guest consumables"}, classification:"consumable", owner:"inventory", expectedQuantity:2, required:true, zone:"bathroom" },
 { id:"WIFI-001", name:{ar:"إتاحة شبكة Wi-Fi",en:"Wi-Fi capability"}, classification:"room_capability", owner:"housekeeping", expectedQuantity:null, required:true, zone:"room" },
];

export const initialVerificationRound: VerificationRound = {
 id:"VR-PILOT-001", propertyId:"demo-pilot-property", title:"Initial room verification", templateVersion:"ROOM-BASELINE v1.0",
 status:"in_progress", rooms:["0101","0102"], coordinator:"property.manager", verifier:"room.inspector", reviewer:"quality.reviewer", approver:"property.approver",
 observations:[
  {id:"OBS-001",itemId:"BED-001",roomId:"0101",outcome:"present",condition:"good",observedQuantity:1,severity:"observation",note:"",evidenceReference:"",verifier:"room.inspector",createdAt:"2026-12-01T08:00:00Z",status:"open",route:"maintenance",history:[{action:"observed",actor:"room.inspector",at:"2026-12-01T08:00:00Z",note:"Initial sample observation"}]},
  {id:"OBS-002",itemId:"TV-001",roomId:"0101",outcome:"damaged",condition:"functional_defect",observedQuantity:1,severity:"moderate",note:"Screen does not power on",evidenceReference:"",verifier:"room.inspector",createdAt:"2026-12-01T08:10:00Z",status:"referred",route:"maintenance",history:[{action:"observed",actor:"room.inspector",at:"2026-12-01T08:10:00Z",note:"Screen does not power on"},{action:"referred",actor:"property.manager",at:"2026-12-01T08:20:00Z",note:"Reference maintenance; no work order created by this preview"}]},
 ],
 history:[{action:"created",actor:"property.manager",at:"2026-12-01T07:45:00Z",note:"Sample round; local preview only"},{action:"started",actor:"room.inspector",at:"2026-12-01T08:00:00Z",note:"Template ROOM-BASELINE v1.0"}],
};

export const observationNeedsFollowUp = (o: Pick<Observation,"outcome"|"condition"|"observedQuantity"|"itemId">, item: CatalogueItem) =>
 ["absent","damaged","inaccessible","unsafe","additional","unable_to_verify"].includes(o.outcome) ||
 ["cosmetic_defect","functional_defect","damaged","hygiene_concern","potential_hazard","unusable","unable_to_assess"].includes(o.condition) ||
 (item.expectedQuantity !== null && o.observedQuantity !== null && o.observedQuantity !== item.expectedQuantity);

export function validateObservation(o: Pick<Observation,"outcome"|"condition"|"observedQuantity"|"note"|"severity">, item: CatalogueItem) {
 const errors: string[] = [];
 if (o.observedQuantity !== null && (!Number.isInteger(o.observedQuantity) || o.observedQuantity < 0)) errors.push("quantity");
 if (o.outcome === "unable_to_verify" && !o.note.trim()) errors.push("unable_to_verify_note");
 if (o.outcome === "additional" && !o.note.trim()) errors.push("additional_note");
 if (observationNeedsFollowUp({...o,itemId:item.id},item) && !o.note.trim()) errors.push("finding_note");
 if (o.outcome === "unsafe" && o.severity !== "critical" && o.severity !== "high") errors.push("unsafe_severity");
 if (item.expectedQuantity !== null && o.outcome === "present" && o.observedQuantity === null) errors.push("quantity_required");
 return errors;
}

const catalogueItemById = (itemId: string) => inventoryCatalogue.find((item) => item.id === itemId);

export function canSubmitRound(round: VerificationRound) {
 const required = inventoryCatalogue.filter((item) => item.required);
 const validRooms = round.rooms.length > 0 && round.rooms.every((room) => room.trim().length > 0) && new Set(round.rooms).size === round.rooms.length;
 const validObservations = round.observations.every((observation) => {
  const item = catalogueItemById(observation.itemId);
  return Boolean(item) && round.rooms.includes(observation.roomId) && validateObservation(observation, item!).length === 0;
 });
 return validRooms && validObservations && round.rooms.every((room) => required.every((item) => round.observations.some((observation) => observation.roomId === room && observation.itemId === item.id && observation.outcome !== "unable_to_verify")));
}

export function canApproveRound(round: VerificationRound, actor: string) {
 const participants = [round.coordinator, round.verifier, round.reviewer, round.approver];
 const hasDistinctAssignedParticipants = participants.every((participant) => participant.trim().length > 0) && new Set(participants).size === participants.length;
 const observationsAreSafeToReview = round.observations.every((observation) => {
  const item = catalogueItemById(observation.itemId);
  return Boolean(item) && round.rooms.includes(observation.roomId) && validateObservation(observation, item!).length === 0 && observation.outcome !== "unsafe" && observation.condition !== "potential_hazard" && observation.severity !== "critical" && (!observationNeedsFollowUp(observation, item!) || ["closed", "accepted_exception"].includes(observation.status));
 });
 return round.status === "final_review" && hasDistinctAssignedParticipants && actor.trim().length > 0 && actor === round.approver && actor !== round.coordinator && actor !== round.verifier && actor !== round.reviewer && observationsAreSafeToReview;
}

export function roomVerificationGate(round: VerificationRound, roomId: string) {
 const roomFindings = round.observations.filter((observation) => observation.roomId === roomId);
 const critical = roomFindings.some((observation) => observation.outcome === "unsafe" || observation.condition === "potential_hazard" || observation.severity === "critical");
 const unresolved = roomFindings.some((observation) => {
  const item = catalogueItemById(observation.itemId);
  return !item || (observationNeedsFollowUp(observation, item) && !["closed", "accepted_exception"].includes(observation.status));
 });
 const missingRequired = !round.rooms.includes(roomId) || inventoryCatalogue.filter((item) => item.required).some((item) => !roomFindings.some((observation) => observation.itemId === item.id && ["present", "not_applicable"].includes(observation.outcome)));
 return { verified: !missingRequired && !unresolved && !critical, critical, unresolved, missingRequired, availability: critical ? "authorized_hold_review_required" as const : unresolved || missingRequired ? "not_cleared" as const : "verification_only_passed" as const };
}
export const ownerLabel = (owner: InventoryOwner, ar: boolean) => ({
 maintenance: ar ? "الأصول والصيانة" : "Asset & Maintenance",
 inventory: ar ? "المخزون" : "Inventory",
 laundry: ar ? "المغسلة والمفروشات" : "Laundry & Linen",
 facilities: ar ? "المرافق" : "Facilities",
 housekeeping: ar ? "التدبير الفندقي" : "Housekeeping",
})[owner];
