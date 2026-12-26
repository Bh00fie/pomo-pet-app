import { Canvas } from '@shopify/react-native-skia';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring } from 'react-native-reanimated';

import { durations, ParticleBurst, springs, useReduceMotion } from '@/anim';
import { SHOP } from '@/config';
import { getSpecies, SPECIES_ORDER, type SpeciesId } from '@/features/pet';
import { FULL_LENGTH } from '@/features/pet/sizes';
import { AnimalPicture } from '@/features/tank/AnimalPicture';
import { useAppStore } from '@/store';
import { makeStyles, radius, spacing, useTheme } from '@/theme';
import { Button, Screen, Text } from '@/ui';
import type { PurchaseResult } from './EntitlementProvider';
import { mockEntitlementProvider } from './MockEntitlementProvider';

type PurchaseState = { status: 'idle' } | { status: 'pending' } | { status: 'error'; message: string };

interface Celebration {
  x: number;
  y: number;
  trigger: number;
}

type RowLayout = { x: number; y: number; width: number; height: number };

/** `SHOP.speciesPriceUsd` is typed `Record<string, number>`, so an id with no entry type-checks
 *  as a `number` and would blow up on `.toFixed` at runtime — crashing the whole Shop screen, not
 *  just the row. Unreachable today (the starter is the only unpriced species and it is always
 *  owned, so no price is ever rendered for it), but a species added to `SPECIES_ORDER` without a
 *  price should degrade to an un-buyable row, never a white screen. */
function priceLabel(speciesId: SpeciesId): string | null {
  const usd = SHOP.speciesPriceUsd[speciesId];
  return typeof usd === 'number' ? `$${usd.toFixed(2)}` : null;
}

function purchaseErrorMessage(error: string | undefined): string {
  switch (error) {
    case 'already-owned':
      return 'You already have this one.';
    case 'network':
      return 'No connection. Try again in a moment.';
    case 'cancelled':
      return 'Cancelled.';
    default:
      return 'That did not work. Try again.';
  }
}

/**
 * The shop, against `MockEntitlementProvider` (docs/PLAN.md M6a): a working demo in which no real
 * money moves. Every species has a tile, smallest first and drawn at its real size next to the
 * others. Tapping one you own makes it the one that hatches next.
 */
export function ShopScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const entitlements = useAppStore((s) => s.entitlements);
  const activeSpeciesId = useAppStore((s) => s.settings.activeSpeciesId);
  const unlockSpecies = useAppStore((s) => s.unlockSpecies);
  const setActiveSpecies = useAppStore((s) => s.setActiveSpecies);
  const syncUnlockedSpeciesIds = useAppStore((s) => s.syncUnlockedSpeciesIds);

  const [purchaseStates, setPurchaseStates] = useState<Partial<Record<SpeciesId, PurchaseState>>>({});
  const [restoring, setRestoring] = useState(false);
  const [celebration, setCelebration] = useState<Celebration | null>(null);

  // Duration *multiplier*, never a boolean directly — same convention as `Tank.tsx`. Compared
  // against 1 only because the unlock burst, like the M3 merge reveal, is skipped outright under
  // Reduce Motion rather than played in a scaled-down form.
  const reduced = useReduceMotion() !== 1;

  // Tear the burst overlay down once it has finished playing. Without this, one purchase leaves a
  // full-bleed Skia `Canvas` mounted over the list for the rest of the screen's life — invisible
  // and `pointerEvents="none"`, so harmless to interaction, but a live canvas nonetheless. Keyed
  // on `trigger` so a second purchase restarts the timer rather than inheriting the first one's.
  useEffect(() => {
    if (!celebration) return;
    const timeout = setTimeout(() => setCelebration(null), durations.scene);
    return () => clearTimeout(timeout);
  }, [celebration]);

  const rowLayoutsRef = useRef<Partial<Record<SpeciesId, RowLayout>>>({});
  const handleRowLayout = useCallback((speciesId: SpeciesId, event: LayoutChangeEvent) => {
    const { x, y, width, height } = event.nativeEvent.layout;
    rowLayoutsRef.current[speciesId] = { x, y, width, height };
  }, []);

  /** Species with a purchase currently in flight. A **ref**, not the `purchaseStates` this
   *  renders from, because that is React state and only reflects a tap one render later — see
   *  `handleBuy`. */
  const inFlightRef = useRef<Set<SpeciesId>>(new Set());

  const handleBuy = useCallback(
    async (speciesId: SpeciesId) => {
      // The row's `disabled={pending}` is derived from React state, so it does not exist yet for
      // a second tap landing in the same frame as the first — both get through and both call the
      // provider. Against the mock that is invisible (its `isOwned` check still reads false for
      // the second call, and `unlockSpecies` is idempotent), which is exactly why it has to be
      // closed *now*: at M6b this line calls RevenueCat's `purchasePackage`, and calling it twice
      // for one product is a double charge, not a no-op. Same lesson as the M3 merge double-tap —
      // **React state is not a lock, a ref is.** Keyed per species so two different rows can
      // still be bought independently; serializing across species is a real-provider question
      // (see docs/PLAN.md M6a), not something to invent against a mock.
      if (inFlightRef.current.has(speciesId)) return;
      inFlightRef.current.add(speciesId);

      setPurchaseStates((prev) => ({ ...prev, [speciesId]: { status: 'pending' } }));

      // Only the provider call is inside the `try`. Anything after it is local bookkeeping, and
      // sweeping that into the same `catch` would report a purchase that *succeeded and was
      // applied* as a failure — the one lie this screen must never tell.
      let result: PurchaseResult;
      try {
        result = await mockEntitlementProvider.purchaseSpecies(speciesId);
      } catch {
        // `EntitlementProvider.purchaseSpecies` is documented to resolve rather than reject, and
        // the mock honours that — but a *rejection* is the one outcome that would otherwise leave
        // this row stuck on "Buying…" with its button disabled and no way back short of killing
        // the app. That is not hypothetical for M6b: RevenueCat's `purchasePackage` throws on a
        // user cancellation. Never leave the UI without a terminal state.
        setPurchaseStates((prev) => ({
          ...prev,
          [speciesId]: { status: 'error', message: purchaseErrorMessage(undefined) },
        }));
        return;
      } finally {
        inFlightRef.current.delete(speciesId);
      }

      if (!result.ok) {
        setPurchaseStates((prev) => ({
          ...prev,
          [speciesId]: { status: 'error', message: purchaseErrorMessage(result.error) },
        }));
        return;
      }

      // The provider only ever reports what happened — applying a successful purchase to
      // `entitlements` is this call site's job, exactly as it will be again for the real provider
      // at M6b (see `MockEntitlementProvider`'s doc comment). Deliberately the first statement
      // after a successful result and *not* guarded by an is-mounted check: a store write must
      // survive this screen unmounting mid-await (a tab switch during the ~1s round trip), or a
      // purchase the provider considers made would leave no trace locally. The `setState` calls
      // below are the ones that no-op after unmount, which is harmless.
      unlockSpecies(speciesId);
      setPurchaseStates((prev) => ({ ...prev, [speciesId]: { status: 'idle' } }));

      if (!reduced) {
        const layout = rowLayoutsRef.current[speciesId];
        setCelebration({
          x: (layout?.x ?? 0) + (layout?.width ?? 0) / 2,
          y: (layout?.y ?? 0) + (layout?.height ?? 0) / 2,
          trigger: Date.now(),
        });
      }
    },
    [unlockSpecies, reduced],
  );

  /**
   * **Against the mock this is very close to a no-op, and that is worth being clear about.**
   * `MockEntitlementProvider.restorePurchases` resolves with `useAppStore`'s own
   * `unlockedSpeciesIds` — it reads the same store this then writes back — so the union in
   * `syncUnlockedSpeciesIds` can never add anything, and the only observable effects are the
   * loading state and the alert. The button is here because the *flow* is what M6a demos and the
   * call site has to already exist for M6b; the reconciliation it performs only becomes real once
   * a provider with its own ledger (RevenueCat) is behind the interface. Do not read a passing
   * on-device restore as evidence that restore works.
   */
  const handleRestore = useCallback(async () => {
    setRestoring(true);
    try {
      const owned = await mockEntitlementProvider.restorePurchases();
      syncUnlockedSpeciesIds(owned);
      Alert.alert('Restore purchases', 'Your unlocked species are up to date.');
    } catch {
      Alert.alert('Restore purchases', "Couldn't reach the store. Try again in a moment.");
    } finally {
      // In a `finally` so a rejection can never strand the button disabled and reading
      // "Restoring…" forever — same reasoning as the purchase path above.
      setRestoring(false);
    }
  }, [syncUnlockedSpeciesIds]);

  return (
    <Screen title="Shop">
      <Text>Tap an animal you own and it hatches after your next session. Real money is not used yet.</Text>

      {/* The burst below fills this View, and `rowLayoutsRef` holds each tile's place inside it, so
          the two always line up, also while scrolling. */}
      <View style={styles.list}>
        {SPECIES_ORDER.map((speciesId) => (
          <ShopTile
            key={speciesId}
            speciesId={speciesId}
            owned={entitlements.unlockedSpeciesIds.includes(speciesId)}
            isActive={activeSpeciesId === speciesId}
            purchaseState={purchaseStates[speciesId] ?? { status: 'idle' }}
            reduced={reduced}
            onLayout={(event) => handleRowLayout(speciesId, event)}
            onBuy={() => handleBuy(speciesId)}
            onSetActive={() => setActiveSpecies(speciesId)}
          />
        ))}

        {celebration && (
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <Canvas style={StyleSheet.absoluteFill}>
              <ParticleBurst
                cx={celebration.x}
                cy={celebration.y}
                trigger={celebration.trigger}
                color={colors.ink}
                count={16}
                radius={72}
              />
            </Canvas>
          </View>
        )}
      </View>

      <Button
        label={restoring ? 'Restoring…' : 'Restore purchases'}
        variant="quiet"
        disabled={restoring}
        onPress={handleRestore}
      />
    </Screen>
  );
}

/** Bigger animals get a bigger picture, but the smallest still has to be easy to see. */
const pictureSize = (speciesId: SpeciesId) => 46 + 66 * ((FULL_LENGTH[speciesId] ?? 0.5) / 1.25);

function ShopTile({
  speciesId,
  owned,
  isActive,
  purchaseState,
  reduced,
  onLayout,
  onBuy,
  onSetActive,
}: {
  speciesId: SpeciesId;
  owned: boolean;
  isActive: boolean;
  purchaseState: PurchaseState;
  reduced: boolean;
  onLayout: (event: LayoutChangeEvent) => void;
  onBuy: () => void;
  onSetActive: () => void;
}) {
  const styles = useStyles();
  const species = getSpecies(speciesId);
  const pending = purchaseState.status === 'pending';
  const price = priceLabel(speciesId);

  // The unlock "pop" (docs/PLAN.md M6a) — reuses `springs.celebrate`, the same spring the M3
  // merge reveal pops the new fish in with, rather than inventing a second celebratory feel.
  const popScale = useSharedValue(1);
  const wasOwnedRef = useRef(owned);
  useEffect(() => {
    if (!wasOwnedRef.current && owned && !reduced) {
      popScale.value = withSequence(withSpring(1.06, springs.celebrate), withSpring(1, springs.celebrate));
    }
    wasOwnedRef.current = owned;
  }, [owned, reduced, popScale]);
  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: popScale.value }] }));

  const picture = (
    <View style={styles.water}>
      <AnimalPicture speciesId={speciesId} size={pictureSize(speciesId)} />
    </View>
  );

  return (
    <View onLayout={onLayout} style={styles.cell}>
      <Animated.View style={[styles.pop, popStyle]}>
        {owned ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${species.name}, ${isActive ? 'hatches next' : 'yours'}`}
            accessibilityState={{ selected: isActive }}
            onPress={onSetActive}
            style={[styles.tile, isActive && styles.active]}
          >
            {picture}
            <Text variant="label" style={isActive && styles.onSun}>{species.name}</Text>
            <Text variant="small" color="inkSoft" style={[styles.note, isActive && styles.onSun]}>
              {species.note}
            </Text>
            <View style={styles.yours}>
              <Text variant="label" style={isActive && styles.onSun}>{isActive ? 'Hatches next' : 'Yours'}</Text>
            </View>
          </Pressable>
        ) : (
          <View style={styles.tile}>
            {picture}
            <Text variant="label">{species.name}</Text>
            {/* An error is only ever shown while the species is not owned, so a tile can never say
                it is yours and that buying it failed. */}
            <Text variant="small" color={purchaseState.status === 'error' ? 'danger' : 'inkSoft'} style={styles.note}>
              {purchaseState.status === 'error' ? purchaseState.message : species.note}
            </Text>
            <Button
              small
              label={pending ? 'Buying…' : price ? `Buy ${price}` : 'Unavailable'}
              accessibilityLabel={pending ? `Buying ${species.name}` : price ? `Buy ${species.name}, ${price}` : `${species.name} is unavailable`}
              disabled={pending || price === null}
              onPress={onBuy}
            />
          </View>
        )}
      </Animated.View>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  list: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  /** Two to a row, with an odd one at the end filling its row. */
  cell: { flexGrow: 1, flexBasis: '45%' },
  pop: { flex: 1 },
  tile: { flex: 1, padding: spacing.sm, paddingBottom: spacing.md, gap: 2, alignItems: 'center', borderRadius: radius.lg, backgroundColor: colors.panel },
  active: { backgroundColor: colors.sun },
  /** The yellow is the same by day and by night, so its text is too. */
  onSun: { color: '#2B182B' },
  water: { alignSelf: 'stretch', height: 124, marginBottom: spacing.sm, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.seaSoft },
  note: { textAlign: 'center', minHeight: 38, marginBottom: spacing.xs },
  yours: { minHeight: 44, justifyContent: 'center' },
}));
