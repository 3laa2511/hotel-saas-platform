/* eslint-disable react-refresh/only-export-components */
import {createContext,useContext,useState,type ReactNode,type Dispatch,type SetStateAction} from "react";
import {useWorkspace} from "@/providers/workspace-provider";
import type {IntegrationDraft} from "@/services/integration-readiness";
const Context=createContext<{drafts:IntegrationDraft[];setDrafts:Dispatch<SetStateAction<IntegrationDraft[]>>}|null>(null);
export function IntegrationPreviewProvider({children}:{children:ReactNode}){const {workspace,propertyId}=useWorkspace();const scope=workspace+":"+propertyId;const [byScope,setByScope]=useState<Record<string,IntegrationDraft[]>>({});const drafts=byScope[scope]??[];const setDrafts:Dispatch<SetStateAction<IntegrationDraft[]>>=next=>setByScope(old=>({...old,[scope]:typeof next==="function"?next(old[scope]??[]):next}));return <Context.Provider value={{drafts,setDrafts}}>{children}</Context.Provider>;}
export function useIntegrationPreview(){const value=useContext(Context);if(!value)throw Error("Missing IntegrationPreviewProvider");return value;}
