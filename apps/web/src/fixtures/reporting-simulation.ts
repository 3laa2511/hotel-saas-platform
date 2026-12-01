import { sampleFolioCharges, sampleFolioPayments, sampleFolioRecords } from "@/fixtures/folio-simulation";
import { calculateCashierShiftTotals } from "@/fixtures/cashier-shift-simulation";
import { sampleRooms } from "@/fixtures/property-catalog";

export function buildSampleOperationsReport() {
  const totalRooms = sampleRooms.length;
  const occupiedRooms = sampleRooms.filter((room) => room.occupancy === "occupied").length;
  const vacantRooms = sampleRooms.filter((room) => room.occupancy === "vacant").length;
  const blockedRooms = sampleRooms.filter((room) => room.occupancy === "blocked").length;
  const housekeeping = {
    clean: sampleRooms.filter((room) => room.housekeeping === "clean").length,
    dirty: sampleRooms.filter((room) => room.housekeeping === "dirty").length,
    inspection: sampleRooms.filter((room) => room.housekeeping === "inspection").length,
    inProgress: sampleRooms.filter((room) => room.housekeeping === "in_progress").length,
  };
  const maintenance = {
    reported: sampleRooms.filter((room) => room.maintenance === "reported").length,
    outOfOrder: sampleRooms.filter((room) => room.maintenance === "out_of_order").length,
  };
  return {
    totalRooms, occupiedRooms, vacantRooms, blockedRooms,
    occupancyBasisPoints: totalRooms ? Math.round((occupiedRooms / totalRooms) * 10_000) : 0,
    housekeeping, maintenance,
  };
}

export function buildSampleFinanceReport() {
  const chargesPiasters = sampleFolioCharges.reduce((sum, charge) => sum + charge.amountPiasters, 0);
  const received = sampleFolioPayments.filter((payment) => payment.status === "received_preview");
  const collectedPiasters = received.reduce((sum, payment) => sum + payment.amountPiasters, 0);
  const paymentMix = (["cash", "card_pos", "bank_transfer", "instapay_wallet"] as const).map((method) => ({
    method,
    amountPiasters: received.filter((payment) => payment.method === method).reduce((sum, payment) => sum + payment.amountPiasters, 0),
  }));
  const shift = calculateCashierShiftTotals({
    openingFloatPiasters: 100_000,
    payments: sampleFolioPayments,
    cashDrops: [{ id: "DROP-SAMPLE-01", amountPiasters: 50_000, note: "Sample safe deposit" }],
    countedClosingCashPiasters: 350_000,
  });
  return {
    currency: sampleFolioRecords[0]?.currency ?? "",
    chargesPiasters, collectedPiasters,
    balanceDuePiasters: Math.max(0, chargesPiasters - collectedPiasters),
    paymentMix, shift,
  };
}
