/**
 * Application boundary for physical room inventory and verification.
 * The current implementation remains fixture-backed until inventory APIs are connected.
 */
export {
  canApproveRound,
  canSubmitRound,
  initialVerificationRound,
  inventoryCatalogue,
  observationNeedsFollowUp,
  ownerLabel,
  roomVerificationGate,
  validateObservation,
  type CatalogueItem,
  type ConditionGrade,
  type FindingSeverity,
  type FindingStatus,
  type InventoryClass,
  type InventoryObservation,
  type InventoryOwner,
  type Observation,
  type RoundStatus,
  type VerificationRound,
} from "@/fixtures/physical-inventory";
