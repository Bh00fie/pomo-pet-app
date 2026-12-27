export interface FullScreen {
  /** True while the app fills the whole screen. */
  full: boolean;
  toggle: () => void;
}

/** An app on a phone always fills the screen. Only a browser has a choice, see `useFullScreen.web.ts`. */
export function useFullScreen(): FullScreen | null {
  return null;
}
