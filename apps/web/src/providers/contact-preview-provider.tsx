/* eslint-disable react-refresh/only-export-components */
import {createContext,useContext,useState,type ReactNode} from "react";
import {useWorkspace} from "@/providers/workspace-provider";
import type {LocalConversation,ManualInteraction} from "@/services/contact-preview";
function useStateForScope(){const [conversations,setConversations]=useState<LocalConversation[]>([]);const [interactions,setInteractions]=useState<ManualInteraction[]>([]);return {conversations,setConversations,interactions,setInteractions};}
const Context=createContext<ReturnType<typeof useStateForScope>|null>(null);
function Scope({children}:{children:ReactNode}){const value=useStateForScope();return <Context.Provider value={value}>{children}</Context.Provider>;}
export function ContactPreviewProvider({children}:{children:ReactNode}){const {propertyId}=useWorkspace();return <Scope key={propertyId}>{children}</Scope>;}
export function useContactPreview(){const value=useContext(Context);if(!value)throw Error("Missing ContactPreviewProvider");return value;}
