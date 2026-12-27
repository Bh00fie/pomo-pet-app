export {
  SPECIES,
  SPECIES_ORDER,
  STARTER_SPECIES_ID,
  GOLDEN_KOI_SPECIES_ID,
  INDIGO_BETTA_SPECIES_ID,
  SHARK_SPECIES_ID,
  CLOWNFISH_SPECIES_ID,
  getSpecies,
  createFish,
  createFishAtStage,
  stageIndex,
  isMaxStage,
  nextStage,
} from './model';
export type { Fish, FishHealth, SpeciesId, Stage, Species } from './model';
export { fishValue, totalValue } from './value';
export { pickAlike } from './trio';
export { fullName, hatchHeadline, STAGE_LABELS, withArticle } from './names';
export {
  applySessionReward,
  classifySessionLength,
  cureOneSickFish,
  stageForSessionLength,
  hatchFish,
  pickRandomSpeciesId,
} from './reward';
export type { SessionRewardInput, SessionRewardResult, SessionLength, HatchResult, CureResult } from './reward';
export { evaluateMerge, isMergeEligibleStage } from './merge';
export type { MergeInput, MergeResult, MergeSuccess, MergeRejection, MergeRejectionReason } from './merge';
export { applyPenalty } from './penalty';
export type { PenaltyInput, PenaltyResult } from './penalty';
export { generateFishId } from './id';
export { useSessionReward } from './useSessionReward';
export { useLeaveEarlyPenalty } from './useLeaveEarlyPenalty';
