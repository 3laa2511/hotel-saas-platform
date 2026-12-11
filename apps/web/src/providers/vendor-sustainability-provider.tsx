/* eslint-disable react-refresh/only-export-components */
import {createContext,useContext,useState,type ReactNode} from "react";
import {useWorkspace} from "@/providers/workspace-provider";
import type {VendorEngagement,SustainabilityInitiative} from "@/services/vendor-sustainability-preview";
function useStateForScope(){const [engagements,setEngagements]=useState<VendorEngagement[]>([]);const [initiatives,setInitiatives]=useState<SustainabilityInitiative[]>([]);return {engagements,setEngagements,initiatives,setInitiatives};}
const Context=createContext<ReturnType<typeof useStateForScope>|null>(null);
function Scope({children}:{children:ReactNode}){const value=useStateForScope();return <Context.Provider value={value}>{children}</Context.Provider>;}
export function VendorSustainabilityProvider({children}:{children:ReactNode}){const {propertyId}=useWorkspace();return <Scope key={propertyId}>{children}</Scope>;}
export function useVendorSustainability(){const value=useContext(Context);if(!value)throw Error("Missing VendorSustainabilityProvider");return value;}
