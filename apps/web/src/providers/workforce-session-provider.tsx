/* eslint-disable react-refresh/only-export-components */
import {createContext,useContext,useState,type ReactNode} from "react";
import {z} from "zod";
export const workforceChoicesSchema=z.object({count:z.number().int().nonnegative(),items:z.array(z.object({company_id:z.string().uuid(),property_id:z.string().uuid(),company_name:z.string(),property_name:z.string(),property_code:z.string(),can_manage:z.boolean(),can_self:z.boolean()})).max(200)});
type Choices=z.infer<typeof workforceChoicesSchema>;
type Scope={companyId:string;propertyId:string};
export type WorkforceLanguage="ar"|"en"|"hi"|"bn";
function useWorkforceSessionState(){
 const [token,setToken]=useState<string|null>(null),[choices,setChoices]=useState<Choices|null>(null),[selected,setSelected]=useState(""),[manager,setManager]=useState(false);
 const [session,setSession]=useState<{scope:Scope;manager:boolean}|null>(null),[busy,setBusy]=useState(false),[notice,setNotice]=useState("");
 const [languageOverride,setLanguageOverride]=useState<WorkforceLanguage|null>(null);
 return {languageOverride,setLanguageOverride,token,setToken,choices,setChoices,selected,setSelected,manager,setManager,session,setSession,busy,setBusy,notice,setNotice};
}
const Context=createContext<ReturnType<typeof useWorkforceSessionState>|null>(null);
export function WorkforceSessionProvider({children}:{children:ReactNode}){
 const state=useWorkforceSessionState();
 return <Context.Provider value={state}>{children}</Context.Provider>;
}
export function useWorkforceSession(){
 const state=useContext(Context);
 if(!state)throw Error("Missing workforce session provider");
 return state;
}
