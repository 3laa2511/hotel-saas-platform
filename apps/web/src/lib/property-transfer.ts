import {z} from "zod";
import {ordinaryStaffRole} from "@/lib/staff-access";
const uuid=z.string().uuid(),instant=z.string().datetime({offset:true});
export const propertyTransferCatalog=z.object({
 destinations:z.array(z.object({property_id:uuid,property_name:z.string().min(1).max(200),department_id:uuid,department_name:z.string().min(1).max(200),role:ordinaryStaffRole})).max(200),
 history:z.array(z.object({request_id:uuid,worker_id:uuid,actor_id:uuid,source_property:uuid,target_property:uuid,source_department:uuid,source_role:ordinaryStaffRole,target_department:uuid,target_role:ordinaryStaffRole,reason:z.string().min(1).max(500),occurred_at:instant,access_ends_at:instant.nullable(),source_name:z.string().min(1).max(200),target_name:z.string().min(1).max(200)})).max(100)
}).refine(x=>new Set(x.destinations.map(d=>d.property_id+":"+d.department_id+":"+d.role)).size===x.destinations.length&&x.history.every(h=>h.source_property!==h.target_property&&h.worker_id!==h.actor_id));
