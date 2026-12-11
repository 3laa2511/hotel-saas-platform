/* eslint-disable react-refresh/only-export-components */
import {createContext,useContext,useState,type ReactNode,type Dispatch,type SetStateAction} from "react";
import {createHrDevelopmentFixture,type HrDevelopmentState} from "@/services/hr-development";
const Context=createContext<{state:HrDevelopmentState;setState:Dispatch<SetStateAction<HrDevelopmentState>>}|null>(null);
// One operating company in this preview; company HR records survive page changes.
export function HrDevelopmentPreviewProvider({children}:{children:ReactNode}){const [state,setState]=useState(createHrDevelopmentFixture);return <Context.Provider value={{state,setState}}>{children}</Context.Provider>;}
export function useHrDevelopmentPreview(){const value=useContext(Context);if(!value)throw Error("Missing HrDevelopmentPreviewProvider");return value;}
