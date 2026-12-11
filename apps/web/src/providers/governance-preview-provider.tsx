/* eslint-disable react-refresh/only-export-components */
import {createContext,useContext,useState,type ReactNode} from "react";
import {useWorkspace} from "@/providers/workspace-provider";
import type {DocumentMetadata,PrivacyCase,AuditFinding} from "@/services/governance-preview";
function useStateForScope(){const [documents,setDocuments]=useState<DocumentMetadata[]>([]);const [privacyCases,setPrivacyCases]=useState<PrivacyCase[]>([]);const [findings,setFindings]=useState<AuditFinding[]>([]);return {documents,setDocuments,privacyCases,setPrivacyCases,findings,setFindings};}
const Context=createContext<ReturnType<typeof useStateForScope>|null>(null);
function Scope({children}:{children:ReactNode}){const value=useStateForScope();return <Context.Provider value={value}>{children}</Context.Provider>;}
export function GovernancePreviewProvider({children}:{children:ReactNode}){const {propertyId}=useWorkspace();return <Scope key={propertyId}>{children}</Scope>;}
export function useGovernancePreview(){const value=useContext(Context);if(!value)throw Error("Missing GovernancePreviewProvider");return value;}
