const KEY = 'pomo-pet-tab';
let id: string | null = null;

/**
 * Names this tab of the browser. The name is only written down while the page is going away, so a refresh
 * finds it again, and a copy of the tab ("Duplicate") does not get the same one.
 */
export function tabId(): string {
  if (id) return id;
  const name = Math.random().toString(36).slice(2);
  try {
    id = sessionStorage.getItem(KEY) ?? name;
    sessionStorage.removeItem(KEY);
    window.addEventListener('pagehide', () => sessionStorage.setItem(KEY, id ?? name));
  } catch {
    id = name; // Storage is off. Then nothing is saved anyway.
  }
  return id;
}
