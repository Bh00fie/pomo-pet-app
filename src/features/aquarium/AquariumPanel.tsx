import { Fragment, type ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SettingsSheet } from '@/features/settings/SettingsSheet';
import { getSpecies, SPECIES_ORDER, stageIndex, type SpeciesId } from '@/features/pet/model';
import { STAGE_LABELS } from '@/features/pet/names';
import { FULL_LENGTH } from '@/features/pet/sizes';
import { speciesPrice } from '@/features/shop/shop';
import { AnimalPicture } from '@/features/tank/AnimalPicture';
import { squaresAllowed, valueToNextSquare } from '@/features/tank/plan';
import { ThingPicture } from '@/features/tank/ThingPicture';
import { THING_GROUPS } from '@/features/tank/things';
import { squareMessage } from '@/features/tank/words';
import { selectFish, selectPoints, selectSpawnSpeciesId, useAppStore } from '@/store';
import { fonts, makeStyles, palettes, spacing, useLayout } from '@/theme';
import { Button, Choice, IconButton, Text } from '@/ui';
import { AnimalSheet } from './AnimalSheet';
import { Coin } from './Coin';
import { groupAnimals } from './groups';
import { NoteBar } from './NoteBar';
import { panelTop } from './panelTop';
import { points as inPoints, type Aquarium, type Section } from './useAquarium';

const SECTIONS: readonly { value: Section; label: string }[] = [
  { value: 'animals', label: 'Animals' },
  { value: 'shop', label: 'Shop' },
  { value: 'shape', label: 'Shape' },
];

const SIDE = 13;
const GAP = 9;
/** The row with your points and the settings, over the panel on a wide screen. */
const TOP_ROW = 60;
/** The smallest tile on a wide screen. */
const TILE = 108;

/** Picture sizes follow the width of a phone, and stop growing there, so an iPad gets more tiles
 *  in a row and not bigger ones. `u` is 1% of that width. */
function useSizes() {
  const { width, wide, column } = useLayout();
  if (wide) {
    const room = column - SIDE * 2 + GAP;
    const columns = Math.floor(room / (TILE + GAP));
    const tile = Math.floor(room / columns) - GAP;
    return { u: Math.min(tile / 29, 4.3), tile };
  }
  const columns = width > 600 ? 5 : 3;
  return { u: Math.min(width, 430) / 100, tile: Math.floor((width - SIDE * 2 - GAP * (columns - 1)) / columns) };
}

/** A bigger animal gets a bigger picture. */
const near = (id: SpeciesId, u: number) => (11 + (13 * (FULL_LENGTH[id] ?? 0.5)) / 1.25) * u;

/** The My aquarium tab. It is see-through at the top, where the tank is. */
export function AquariumPanel({ aquarium, bottom }: { aquarium: Aquarium; bottom: number }) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { height, wide, left, column } = useLayout();
  const points = useAppStore(selectPoints);
  const { section, setSection, placing, setPlacing, settingsOpen, setSettingsOpen, group, note, undo } = aquarium;

  return (
    <View style={[styles.root, wide ? { left, width: column } : styles.across]} pointerEvents="box-none">
      <View style={[styles.top, wide && styles.wideTop, { top: insets.top + (wide ? spacing.md : spacing.xs) }]} pointerEvents="box-none">
        <View style={styles.points} accessible accessibilityLabel={inPoints(points)}>
          <Coin />
          <Text variant="heading" style={styles.pointsText}>
            {inPoints(points)}
          </Text>
        </View>
        <IconButton name="settings" label="Settings" onPress={() => setSettingsOpen(true)} />
      </View>

      <View style={[styles.panel, { top: wide ? insets.top + TOP_ROW : panelTop(height) * height }]}>
        <Choice label="Show" options={SECTIONS} value={section} onChange={setSection} />
        {/* The key starts each section at the top. */}
        <ScrollView
          key={placing ? 'placing' : section}
          style={styles.scroll}
          contentContainerStyle={{ paddingTop: spacing.md, paddingBottom: bottom }}
          showsVerticalScrollIndicator={false}
        >
          {placing ? (
            <Ask title="Where does it go?" body={wide ? 'Tap a square in your tank.' : 'Tap a square. Pinch to come closer.'}>
              <Button label="Not now" variant="quiet" onPress={() => setPlacing(null)} />
            </Ask>
          ) : section === 'animals' ? (
            <Animals aquarium={aquarium} />
          ) : section === 'shop' ? (
            <Shop aquarium={aquarium} />
          ) : (
            <Shape />
          )}
        </ScrollView>
      </View>

      {/* While a sheet is open, the sheet shows the note. */}
      {!group && !settingsOpen && <NoteBar note={note} onUndo={undo} bottom={bottom + spacing.sm} />}
      <AnimalSheet aquarium={aquarium} />
      {settingsOpen && <SettingsSheet onClose={() => setSettingsOpen(false)} />}
    </View>
  );
}

function Ask({ title, body, children }: { title: string; body: string; children?: ReactNode }) {
  const styles = useStyles();
  return (
    <View style={styles.ask}>
      <Text variant="heading" style={styles.askTitle}>
        {title}
      </Text>
      <Text style={styles.centred}>{body}</Text>
      {children}
    </View>
  );
}

function Animals({ aquarium }: { aquarium: Aquarium }) {
  const styles = useStyles();
  const { u, tile } = useSizes();
  const fish = useAppStore(selectFish);
  if (fish.length === 0) return <Text style={styles.empty}>No animals yet. Finish a session and open the egg.</Text>;

  return (
    <View style={styles.tiles}>
      {groupAnimals(fish).map(({ key, speciesId, stage, ids, unwell }) => {
        const { name } = getSpecies(speciesId);
        return (
          <Tile
            key={key}
            width={tile}
            label={`${ids.length} ${name} ${STAGE_LABELS[stage]}${unwell ? `, ${unwell} unwell` : ''}`}
            onPress={() => aquarium.openGroup(key)}
            picture={<AnimalPicture speciesId={speciesId} stage={stage} size={near(speciesId, u) * [0.72, 0.86, 1][stageIndex(stage)]!} />}
            badge={ids.length > 1 ? ids.length : undefined}
            name={name}
          >
            <Small>{STAGE_LABELS[stage]}</Small>
            {unwell > 0 && (
              <Text variant="small" color="danger" style={styles.small}>
                Unwell
              </Text>
            )}
          </Tile>
        );
      })}
    </View>
  );
}

function Shop({ aquarium }: { aquarium: Aquarium }) {
  const styles = useStyles();
  const { u, tile } = useSizes();
  const points = useAppStore(selectPoints);
  const spare = useAppStore((s) => s.tank.spare);
  const owned = useAppStore((s) => s.entitlements.unlockedSpeciesIds);
  const next = useAppStore(selectSpawnSpeciesId);

  return (
    <>
      {THING_GROUPS.map(({ title, things }, n) => (
        <Fragment key={title}>
          <Text variant="heading" accessibilityRole="header" style={[styles.group, n > 0 && styles.second]}>
            {title}
          </Text>
          <View style={styles.tiles}>
            {things.map(({ id, name, price }) => {
              const have = spare[id] ?? 0;
              return (
                <Tile
                  key={id}
                  width={tile}
                  label={have ? `Place ${name}, you have ${have}` : `Buy ${name} for ${inPoints(price)}`}
                  onPress={() => aquarium.startPlacing(id)}
                  picture={<ThingPicture id={id} size={19 * u} />}
                  name={name}
                >
                  <Small dim={!have && points < price}>{have ? `You have ${have}` : inPoints(price)}</Small>
                </Tile>
              );
            })}
          </View>
        </Fragment>
      ))}

      <Text variant="heading" accessibilityRole="header" style={[styles.group, styles.second]}>
        New animals
      </Text>
      <View style={styles.tiles}>
        {SPECIES_ORDER.map((id) => {
          const { name } = getSpecies(id);
          const mine = owned.includes(id);
          const isNext = next === id;
          const price = speciesPrice(id);
          const words = isNext ? 'Hatches next' : mine ? 'Yours' : inPoints(price);
          return (
            <Tile
              key={id}
              width={tile}
              label={isNext ? `${name}, hatches next` : mine ? `${name}, yours. Hatch it next` : `Buy ${name} for ${inPoints(price)}`}
              onPress={() => aquarium.buyOrPick(id)}
              picture={<AnimalPicture speciesId={id} size={near(id, u)} />}
              name={name}
              chosen={isNext}
            >
              <Small dim={!mine && points < price} chosen={isNext}>
                {words}
              </Small>
            </Tile>
          );
        })}
      </View>
    </>
  );
}

function Shape() {
  // Everything ever hatched, so that selling never makes the tank smaller.
  const earned = useAppStore((s) => s.earned);
  const used = useAppStore((s) => s.tank.cells.length);
  const spare = squaresAllowed(earned) - used;
  return <Ask title={spare > 0 ? 'Add squares' : 'Change your tank'} body={squareMessage(spare, valueToNextSquare(earned))} />;
}

interface TileProps {
  width: number;
  label: string;
  onPress: () => void;
  picture: ReactNode;
  badge?: number;
  name: string;
  /** The kind that hatches next. */
  chosen?: boolean;
  children: ReactNode;
}

function Tile({ width, label, onPress, picture, badge, name, chosen = false, children }: TileProps) {
  const styles = useStyles();
  const { u } = useSizes();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: chosen }}
      onPress={onPress}
      style={({ pressed }) => [styles.tile, { width }, chosen && styles.chosen, pressed && styles.pressed]}
    >
      <View style={[styles.sea, { height: 23 * u }]}>
        {picture}
        {badge !== undefined && (
          <View style={styles.badge}>
            <Text variant="small" color="onInk" style={styles.badgeText}>
              {badge}
            </Text>
          </View>
        )}
      </View>
      <Text variant="small" style={[styles.name, chosen && styles.onSun]}>
        {name}
      </Text>
      {children}
    </Pressable>
  );
}

function Small({ children, dim = false, chosen = false }: { children: ReactNode; dim?: boolean; chosen?: boolean }) {
  const styles = useStyles();
  return (
    <Text variant="small" color="inkSoft" style={[styles.small, dim && styles.dim, chosen && styles.onSun]}>
      {children}
    </Text>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { position: 'absolute', top: 0, bottom: 0 },
  across: { left: 0, right: 0 },
  wideTop: { left: 6, right: 0 },
  top: { position: 'absolute', left: 19, right: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  points: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pointsText: { fontSize: 19.5, lineHeight: 24 },
  panel: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: SIDE,
    paddingHorizontal: SIDE,
    borderTopLeftRadius: 27,
    borderTopRightRadius: 27,
    backgroundColor: colors.panel,
  },
  scroll: { flex: 1 },
  group: { fontSize: 19, marginBottom: spacing.sm },
  second: { marginTop: spacing.lg },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  tile: { minHeight: 44, alignItems: 'center', paddingBottom: 6, borderRadius: 19 },
  // Yellow by day and by night, so its text is always the dark ink.
  chosen: { backgroundColor: colors.sun },
  onSun: { color: palettes.day.ink },
  pressed: { opacity: 0.7 },
  sea: { alignSelf: 'stretch', borderRadius: 18, backgroundColor: colors.seaSoft, alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute',
    right: 6,
    top: 6,
    minWidth: 23,
    minHeight: 23,
    paddingHorizontal: 5,
    borderRadius: 12,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontFamily: fonts.heavy, fontSize: 14, lineHeight: 17 },
  name: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 17, marginTop: 5, textAlign: 'center' },
  small: { fontSize: 13.5, lineHeight: 16, textAlign: 'center' },
  dim: { opacity: 0.6 },
  ask: { alignItems: 'center', gap: spacing.sm, paddingVertical: 24, paddingHorizontal: 20 },
  askTitle: { fontSize: 24, lineHeight: 29, textAlign: 'center' },
  centred: { textAlign: 'center' },
  empty: { textAlign: 'center', paddingVertical: 24, paddingHorizontal: 20 },
}));
