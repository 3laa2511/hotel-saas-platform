/* eslint-disable react-refresh/only-export-components */
import {createContext,useContext,useMemo,useState,type ReactNode} from "react";
import {useWorkspace} from "@/providers/workspace-provider";
import type {FnbOutlet,FnbMenuItem,FnbOrder} from "@/services/food-beverage";
function useFnbState(){const [outlets,setOutlets]=useState<FnbOutlet[]>([]);const [menuItems,setMenuItems]=useState<FnbMenuItem[]>([]);const [orders,setOrders]=useState<FnbOrder[]>([]);return useMemo(()=>({outlets,setOutlets,menuItems,setMenuItems,orders,setOrders}),[outlets,menuItems,orders]);}
const Context=createContext<ReturnType<typeof useFnbState>|null>(null);
function Scope({children}:{children:ReactNode}){const value=useFnbState();return <Context.Provider value={value}>{children}</Context.Provider>;}
export function FoodBeveragePreviewProvider({children}:{children:ReactNode}){const {propertyId}=useWorkspace();return <Scope key={propertyId}>{children}</Scope>;}
export function useFoodBeveragePreview(){const value=useContext(Context);if(!value)throw Error("Missing FoodBeveragePreviewProvider");return value;}
