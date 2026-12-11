import type {StayReservation} from "@/fixtures/stay-operations";
import type {FolioRecord,FolioTotals} from "@/fixtures/folio-simulation";
import {getFolioTotals} from "@/services/folios";
import {getReceivableInvoiceBalance,type ReceivablesPreviewState} from "@/services/accounts-receivable-preview";
import {getCurrencyMetadata} from "@/fixtures/money";
type CurrencySummary=FolioTotals&{currency:string;folioCount:number;arOutstandingMinor:number;arInvoiceCount:number;valid:boolean};
const empty=(currency:string):CurrencySummary=>({currency,folioCount:0,chargesPiasters:0,collectedPiasters:0,pendingPiasters:0,refundedPiasters:0,receivableTransferredPiasters:0,balanceDuePiasters:0,unallocatedPiasters:0,creditBalancePiasters:0,arOutstandingMinor:0,arInvoiceCount:0,valid:Boolean(getCurrencyMetadata(currency))});
const fields: (keyof FolioTotals)[]=["chargesPiasters","collectedPiasters","pendingPiasters","refundedPiasters","receivableTransferredPiasters","balanceDuePiasters","unallocatedPiasters","creditBalancePiasters"];
/** Active property session, not period/portfolio accounting. Never return guest names or contacts. */
export function buildSessionAnalytics(input:{propertyId:string;reservations:readonly StayReservation[];folios:readonly FolioRecord[];receivables:ReceivablesPreviewState;unitCount:number|null}){
 const stays={inquiry:0,hold:0,pendingConfirmation:0,confirmed:0,checkedIn:0,checkedOut:0,cancelled:0,noShow:0,expired:0};
 const unique=new Set<string>();
 for(const row of input.reservations){if(!input.propertyId||!row.id||unique.has(row.id)||(row.rateSnapshot&&row.rateSnapshot.propertyId!==input.propertyId)||(row.groupPreview&&row.groupPreview.propertyId!==input.propertyId))continue;unique.add(row.id);stays[row.status]++;}
 const currencies=new Map<string,CurrencySummary>();
 const get=(currency:string)=>{const value=currencies.get(currency)??empty(currency);currencies.set(currency,value);return value;};
 const seen=new Set<string>();
 for(const row of input.folios){if(!input.propertyId||row.propertyId!==input.propertyId)continue;const total=get(row.currency);if(seen.has(row.id)){total.valid=false;continue;}seen.add(row.id);total.folioCount++;const amounts=getFolioTotals(row);for(const key of fields){total[key]+=amounts[key];if(!Number.isSafeInteger(total[key]))total.valid=false;}}
 if(input.propertyId&&input.receivables.propertyId===input.propertyId){const invoices=new Set<string>();for(const row of input.receivables.invoices){if(row.propertyId!==input.propertyId||row.status==="voided")continue;const total=get(row.currency);if(invoices.has(row.id)){total.valid=false;continue;}invoices.add(row.id);total.arInvoiceCount++;const balance=getReceivableInvoiceBalance(input.receivables,row.id);total.arOutstandingMinor+=balance;if(!Number.isSafeInteger(balance)||balance<0||!Number.isSafeInteger(total.arOutstandingMinor))total.valid=false;}}
 return {stays,totalReservations:unique.size,unitCount:input.propertyId?input.unitCount:null,currencies:[...currencies.values()].sort((a,b)=>a.currency.localeCompare(b.currency))};
}
