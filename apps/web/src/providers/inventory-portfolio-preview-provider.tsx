/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, type ReactNode } from "react";
import { useWorkspace } from "@/providers/workspace-provider";
import { createInventoryPreview, createInventoryPortfolioState, type InventoryNetworkNode, type InventoryPortfolioState } from "@/services/inventory-preview";
import type { Property } from "@/types";
const CENTRAL_NODE_ID="company-central-warehouse";
function buildPortfolio(properties: Property[]): InventoryPortfolioState {
  const central = createInventoryPreview("CENTRAL-WAREHOUSE");
  const nodes: InventoryNetworkNode[] = [
    { id: CENTRAL_NODE_ID, type: "central_warehouse", inventory: central },
    ...properties.map((property) => ({
      id: property.id,
      type: "property_warehouse" as const,
      inventory: createInventoryPreview(property.id),
    })),
  ];
  return createInventoryPortfolioState("PREVIEW-COMPANY", nodes);
}

function usePortfolio(properties: Property[]) { const [portfolio,setPortfolio]=useState(()=>buildPortfolio(properties));return {portfolio,setPortfolio}; }
const Context=createContext<ReturnType<typeof usePortfolio>|null>(null);
function Scope({children,properties}:{children:ReactNode;properties:Property[]}) {const value=usePortfolio(properties);return <Context.Provider value={value}>{children}</Context.Provider>;}
export function InventoryPortfolioPreviewProvider({children}:{children:ReactNode}) {const {properties}=useWorkspace();return <Scope key={JSON.stringify(properties.map(p=>p.id).sort())} properties={properties}>{children}</Scope>;}
export function useInventoryPortfolioPreview(){const value=useContext(Context);if(!value)throw Error("Missing InventoryPortfolioPreviewProvider");return value;}
