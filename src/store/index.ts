export {
  useAppStore,
  selectSettings,
  selectStats,
  selectFish,
  selectEgg,
  selectPoints,
  selectHydrated,
  selectSpawnSpeciesId,
} from './useAppStore';
export type { AppStore } from './useAppStore';
export { SCHEMA_VERSION, migrate, migrations } from './migrations';
export type { Migration } from './migrations';
export type {
  Egg,
  Fish,
  FishHealth,
  SpeciesId,
  Settings,
  ReduceMotionPreference,
  Stats,
  Entitlements,
  Tank,
  PersistedState,
} from './types';
