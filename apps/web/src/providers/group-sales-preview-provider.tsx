/* eslint-disable react-refresh/only-export-components */
import {createContext,useContext,useMemo,useState,type ReactNode,type Dispatch,type SetStateAction} from "react";
import {useWorkspace} from "@/providers/workspace-provider";
import type {GroupEnquiry} from "@/services/group-sales-preview";
const Context=createContext<{records:GroupEnquiry[];setRecords:Dispatch<SetStateAction<GroupEnquiry[]>>}|null>(null);
function Scope({children}:{children:ReactNode}){const [records,setRecords]=useState<GroupEnquiry[]>([]);const value=useMemo(()=>({records,setRecords}),[records]);return <Context.Provider value={value}>{children}</Context.Provider>;}
export function GroupSalesPreviewProvider({children}:{children:ReactNode}){const {propertyId}=useWorkspace();return <Scope key={propertyId}>{children}</Scope>;}
export function useGroupSalesPreview(){const value=useContext(Context);if(!value)throw Error("Missing GroupSalesPreviewProvider");return value;}
