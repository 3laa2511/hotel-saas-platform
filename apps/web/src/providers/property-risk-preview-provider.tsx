/* eslint-disable react-refresh/only-export-components */
import {createContext,useContext,useState,type ReactNode} from "react";
import {useWorkspace} from "@/providers/workspace-provider";
import type {SafetyIncident,FacilityRequest} from "@/services/property-risk-operations";
function useStateForScope(){const [incidents,setIncidents]=useState<SafetyIncident[]>([]);const [facilities,setFacilities]=useState<FacilityRequest[]>([]);return {incidents,setIncidents,facilities,setFacilities};}
const Context=createContext<ReturnType<typeof useStateForScope>|null>(null);
function Scope({children}:{children:ReactNode}){return <Context.Provider value={useStateForScope()}>{children}</Context.Provider>;}
export function PropertyRiskPreviewProvider({children}:{children:ReactNode}){const {propertyId}=useWorkspace();return <Scope key={propertyId}>{children}</Scope>;}
export function usePropertyRiskPreview(){const value=useContext(Context);if(!value)throw Error("Missing PropertyRiskPreviewProvider");return value;}
