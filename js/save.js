import { game } from './state.js';
// Speichern in localStorage.
const KEY = 'verbrecher-stadt-v1';
export function loadGame() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (d) { Object.assign(game, d); game.jailT = 0; game.upgrades = Object.assign({ speed: 0, armor: 0 }, d.upgrades); }
  } catch (e) { /* kaputter Spielstand: neu anfangen */ }
}
export function saveGame() { try { localStorage.setItem(KEY, JSON.stringify(game)); } catch (e) { /* voll/privat */ } }
export function resetGame() { localStorage.removeItem(KEY); location.reload(); }
setInterval(saveGame, 4000);
addEventListener('pagehide', saveGame);
document.addEventListener('visibilitychange', () => { if (document.hidden) saveGame(); });
