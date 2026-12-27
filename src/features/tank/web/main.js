/* The page inside the app. TankView.tsx shows it in a web view; this file is the web view's side of the conversation. */
import { startTank } from './show.js';

const app = window.ReactNativeWebView || window.parent;
const send = (message) => app.postMessage(JSON.stringify(message), ...(window.ReactNativeWebView ? [] : ['*']));

try {
  const show = startTank(document.getElementById('tank'), send), list = document.getElementById('list');
  let named = '';
  window.tank = {
    show,
    sync(want) {
      document.body.className = want.night ? 'night' : 'day';
      const { left = 0, right = 1 } = want.room;   // the light behind the tank stands where the tank stands
      document.body.style.setProperty('--middle', (left + right) * 50 + '%'); document.body.style.setProperty('--wide', (right - left) * 75 + '%');
      show.sync(want);
      /* VoiceOver cannot see inside a picture or hold it, so every animal is also a button, and so is opening the egg. */
      const button = (text, press) => { const b = document.createElement('button'); b.textContent = text; b.onclick = press; return b; };
      const egg = want.hatch && !want.hatch.open, names = egg ? 'egg ' + want.hatch.id : want.hatch ? '' : want.animals.map((a) => `${a.id}|${a.name}${a.sick ? ', unwell' : ''}`).join('\n');
      if (names !== named) { named = names; list.replaceChildren(...(egg ? [button('Open the egg', () => show.egg.crackOpen())] : want.hatch ? [] : want.animals.map((a) => button(a.name + (a.sick ? ', unwell' : ''), () => send({ type: 'animal', id: a.id }))))); }
    },
  };
  window.addEventListener('message', (e) => { try { const m = JSON.parse(e.data); if (m.type === 'sync') window.tank.sync(m.want); } catch { /* not ours */ } });
  document.getElementById('tank').addEventListener('webglcontextlost', () => send({ type: 'lost' }));   // the phone took the drawing memory back
  send({ type: 'ready' });
} catch (e) {
  send({ type: 'failed', reason: String((e && e.message) || e) });
}
