/** The panel of My aquarium takes 40% of a phone and the tank 60%, as the user asked. */
const PANEL = 0.4;
/** On a short phone 40% would not show one whole row of the shop above the bar. */
const MIN_PANEL = 312;

/** Where the panel starts, as a share of the screen's height. The tank stands above it. */
export const panelTop = (height: number): number => 1 - Math.max(PANEL, MIN_PANEL / height);
