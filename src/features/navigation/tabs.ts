/** The three places in the app. They are one screen with one tank, not three routes. */
export type TabName = 'timer' | 'past' | 'aquarium';

export const TABS: readonly { name: TabName; title: string }[] = [
  { name: 'timer', title: 'Timer' },
  { name: 'past', title: 'Past' },
  { name: 'aquarium', title: 'My aquarium' },
];
