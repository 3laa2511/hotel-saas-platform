/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, type ReactNode } from "react";
import { useWorkspace } from "@/providers/workspace-provider";
import { getCurrencyMetadata } from "@/services/money";
import type { CashMovementPreview, PaymentStatus } from "@/services/cashier-shifts";
import type { ClosedCashierShift, OpenCashierShift } from "@/services/cashier-shift-records";
function useShiftState(currency: string) {
  const defaultMoney = (major: number) => major.toFixed(getCurrencyMetadata(currency)?.minorUnitExponent ?? 2);
  const [opening, setOpening] = useState(defaultMoney(1000));
  const [counted, setCounted] = useState(defaultMoney(1000));
  const [dropAmount, setDropAmount] = useState("");
  const [dropNote, setDropNote] = useState("");
  const [payoutAmount, setPayoutAmount] = useState("");
  const [payoutReason, setPayoutReason] = useState("");
  const [varianceReason, setVarianceReason] = useState("");
  const [handoverNote, setHandoverNote] = useState("");
  const [cashDrops, setCashDrops] = useState<CashMovementPreview[]>([]);
  const [cashPayouts, setCashPayouts] = useState<CashMovementPreview[]>([]);
  const [opened, setOpened] = useState(false);
  const [openingPaymentIds, setOpeningPaymentIds] = useState<string[]>([]);
  const [openingPaymentStatuses, setOpeningPaymentStatuses] = useState<Record<string, PaymentStatus>>({});
  const [closed, setClosed] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [openingRecord, setOpeningRecord] = useState<OpenCashierShift | null>(null);
  const [history, setHistory] = useState<ClosedCashierShift[]>([]);
  const [closedRecord, setClosedRecord] = useState<ClosedCashierShift | null>(null);
  return { opening, setOpening, counted, setCounted, dropAmount, setDropAmount, dropNote, setDropNote, payoutAmount, setPayoutAmount, payoutReason, setPayoutReason, varianceReason, setVarianceReason, handoverNote, setHandoverNote, cashDrops, setCashDrops, cashPayouts, setCashPayouts, opened, setOpened, openingPaymentIds, setOpeningPaymentIds, openingPaymentStatuses, setOpeningPaymentStatuses, closed, setClosed, notice, setNotice, openingRecord, setOpeningRecord, history, setHistory, closedRecord, setClosedRecord };
}
const Context = createContext<ReturnType<typeof useShiftState> | null>(null);
function Scope({ children, currency }: { children: ReactNode; currency: string }) {
  const value = useShiftState(currency);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function CashierShiftPreviewProvider({ children }: { children: ReactNode }) {
  const { propertyId, property } = useWorkspace();
  const currency = property?.currency ?? "";
  return <Scope key={JSON.stringify([propertyId, currency])} currency={currency}>{children}</Scope>;
}
export function useCashierShiftPreview() {
  const value = useContext(Context);
  if (!value) throw new Error("Missing CashierShiftPreviewProvider");
  return value;
}
