/* eslint-disable react-refresh/only-export-components */
import {createContext,useContext,useState,type ReactNode} from "react";
import {useWorkspace} from "@/providers/workspace-provider";
import type {IntegrationDraft} from "@/services/integration-readiness";
function useDraftState(){const [drafts,setDrafts]=useState<IntegrationDraft[]>([]);return {drafts,setDrafts};}
const Context=createContext<ReturnType<typeof useDraftState>|null>(null);
function Scope({children}:{children:ReactNode}){return <Context.Provider value={useDraftState()}>{children}</Context.Provider>;}
export function IntegrationPreviewProvider({children}:{children:ReactNode}){const {workspace,propertyId}=useWorkspace();return <Scope key={workspace+":"+propertyId}>{children}</Scope>;}
export function useIntegrationPreview(){const value=useContext(Context);if(!value)throw Error("Missing IntegrationPreviewProvider");return value;}
