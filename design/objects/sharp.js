/* As sharp as the phone can keep up with. Only a tank that turns too slowly gets less sharp, and only while it turns. */
const { round } = Math;

export const SHARP = [1, .8, .65, .52], MOST = 4.2e6;   // steps down from full sharpness, and the most dots in one picture
export const SLOW = 21, SLOW_SWIM = 48;   // milliseconds for one picture, while it turns and while the animals only swim
export const gear = (most) => ({ step: 0, most, times: [], from: 0, slow: 0, good: 0, trying: false, done: false });
/* Takes the time of one picture. When they take too long, it goes less sharp, one step at a time. Two steps that do not
   help mean the reason is something else (a phone that saves its battery shows 30 a second), so it goes back and stays.
   When all is well for a while it tries a step up, once, because a phone can also be busy for only a moment. */
export function pace(g, ms, limit) {
  g.times.push(ms); if (g.times.length < 16 && (g.times.length < 6 || g.times.length * ms < 500)) return;
  const best = g.times.sort((a, b) => a - b).slice(0, round(g.times.length * .75)), mean = best.reduce((a, b) => a + b) / best.length; g.times = [];
  if (mean <= limit) { g.slow = 0; g.trying = false; if (g.step && !g.done && ++g.good >= 4) { g.step--; g.good = 0; g.trying = true; } return; }
  g.good = 0;
  if (g.trying) { g.step++; g.trying = false; g.done = true; }
  if (g.done) return;
  if (g.slow && mean > g.slow * .93) { if (g.step - g.from >= 2 || g.step === g.most) { g.step = g.from; g.done = true; return; } } else { g.slow = mean; g.from = g.step; }
  if (g.step < g.most) g.step++;
}
