/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, type ReactNode } from "react";
import { useWorkspace } from "@/providers/workspace-provider";
import { createProcurementPreview } from "@/services/procurement-preview";
function useStateForProperty(propertyId:string) { const [state,setState]=useState(()=>createProcurementPreview(propertyId)); return {state,setState}; }
const Context=createContext<ReturnType<typeof useStateForProperty>|null>(null);
function Scope({children,propertyId}:{children:ReactNode;propertyId:string}) { const value=useStateForProperty(propertyId); return <Context.Provider value={value}>{children}</Context.Provider>; }
export function ProcurementPreviewProvider({children}:{children:ReactNode}) {const {propertyId}=useWorkspace();return <Scope key={propertyId} propertyId={propertyId}>{children}</Scope>;}
export function useProcurementPreview(){const value=useContext(Context);if(!value)throw Error("Missing ProcurementPreviewProvider");return value;}
