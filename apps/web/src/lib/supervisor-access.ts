import {z} from "zod";
const uuid=z.string().uuid(),instant=z.string().datetime({offset:true});
export const supervisorOrdinary=z.enum(["frontDesk","housekeeping","foodBeverageStaff"]);
export const supervisorOperation=z.enum(["grant","revoke"]);
const elevated=z.enum(["frontDeskManager","housekeepingManager","foodBeverageManager"]);
const mapping={frontDesk:"frontDeskManager",housekeeping:"housekeepingManager",foodBeverageStaff:"foodBeverageManager"} as const;
const pair={ordinary_role:supervisorOrdinary,supervisor_role:elevated,operation:supervisorOperation,worker_id:uuid,department_id:uuid};
export const supervisorCatalog=z.object({choices:z.array(z.object({...pair,department_name:z.string().max(200),display_name:z.string().max(160).nullable(),expected_start:instant})).max(200),items:z.array(z.object({...pair,id:uuid,reason:z.string().max(500),proposed_by:uuid,submitted_at:instant,status:z.enum(["pending","approved","rejected"]),decided_by:uuid.nullable(),decision_reason:z.string().max(500).nullable(),decided_at:instant.nullable(),can_review:z.boolean()})).max(100)}).refine(x=>[...x.choices,...x.items].every(e=>mapping[e.ordinary_role]===e.supervisor_role)&&new Set(x.items.map(e=>e.id)).size===x.items.length);
