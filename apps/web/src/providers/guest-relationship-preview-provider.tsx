/* eslint-disable react-refresh/only-export-components */
import {createContext,useContext,useState,type ReactNode} from "react";
import {useWorkspace} from "@/providers/workspace-provider";
import type {GuestMarketingCampaignPreview} from "@/services/guest-relationship";
import type {LoyaltyAdjustmentRequest} from "@/services/loyalty-review-preview";
function useStateForScope(){const [campaigns,setCampaigns]=useState<GuestMarketingCampaignPreview[]>([]);const [adjustments,setAdjustments]=useState<LoyaltyAdjustmentRequest[]>([]);return {campaigns,setCampaigns,adjustments,setAdjustments};}
const Context=createContext<ReturnType<typeof useStateForScope>|null>(null);
function Scope({children}:{children:ReactNode}){const value=useStateForScope();return <Context.Provider value={value}>{children}</Context.Provider>;}
export function GuestRelationshipPreviewProvider({children}:{children:ReactNode}){const {propertyId}=useWorkspace();return <Scope key={propertyId}>{children}</Scope>;}
export function useGuestRelationshipPreview(){const value=useContext(Context);if(!value)throw Error("Missing GuestRelationshipPreviewProvider");return value;}
