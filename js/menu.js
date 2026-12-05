import * as THREE from 'three';
import { game, carDef, WEAPONS, SEASON_NAMES, seasonOf } from './state.js';
import { player } from './player.js';
import { spawnCar, car } from './car.js';
import { specials } from './world.js';
import { interior } from './interior-state.js';
import { resetGame } from './save.js';
import { menuBtn, openPanel, closePanel, panelOpen, toast, fpsEl } from './ui.js';

let showFps = false;
const home = () => specials.find(s => s.id === 'home');

function main() {
  return [
    { label: '🚗 Auto wechseln', run: () => openPanel('Auto wechseln', cars) },
    { label: '🔫 Waffen', run: () => openPanel('Meine Waffen', weapons) },
    { label: '🛒 Shop-Übersicht', run: () => openPanel('Läden', shops) },
    { label: '👜 Taschen', run: () => openPanel('Taschen', bags) },
    { label: game.mask ? '🎭 Maske: auf (unerkannt)' : '🎭 Maske: ab', sub: game.hasMask ? 'Antippen zum Wechseln' : 'Gibt es im Supermarkt', run: () => { if (game.hasMask) game.mask = !game.mask; else toast('Du hast noch keine Maske.'); } },
    { label: '🍂 Jahreszeit: ' + SEASON_NAMES[seasonOf()], sub: 'Antippen = nächste Jahreszeit', run: () => { game.dayCount = (seasonOf() + 1) % 4 * 3; } },
    { label: showFps ? '📈 FPS-Anzeige: an' : '📈 FPS-Anzeige: aus', run: () => { showFps = !showFps; fpsEl.style.display = showFps ? 'block' : 'none'; } },
    { label: '🗑 Neues Spiel', sub: 'Löscht den Spielstand', run: () => { if (confirm('Wirklich alles löschen?')) resetGame(); } },
  ];
}
const cars = () => game.ownedCars.map(id => ({
  label: carDef(id).name + (id === game.carId ? ' ✔' : ''), sub: 'Das Auto steht dann vor dir.',
  run() {
    if (player.vehicle || interior.on) return toast('Erst aussteigen!');
    game.carId = id;
    const a = player.figure.rotation.y;
    spawnCar(id, player.pos.x + Math.sin(a) * 7, player.pos.z + Math.cos(a) * 7, a);
    closePanel();
  } }));
const weapons = () => game.weapons.length ? game.weapons.map(w => ({ label: WEAPONS[w].name, sub: 'In deiner Tasche' }))
  : [{ label: 'Keine Waffe', sub: 'Besorge dir eine Waffe, sonst kein Überfall.' }];
const shops = () => specials.filter(s => s.id !== 'home' && s.id !== 'bank').map(s => ({
  label: s.name, sub: 'Entfernung: ' + Math.round(player.pos.distanceTo(s.door)) + ' m' }));
const bags = () => [{ label: `Tasche: ${game.bag} Euro Platz`, sub: `Dabei: ${Math.floor(game.money)} Euro, im Tresor: ${Math.floor(game.safe)} Euro` }];

const toggle = () => panelOpen() ? closePanel() : openPanel('Menü', main);
menuBtn.addEventListener('click', toggle);
addEventListener('keydown', e => { if (e.code === 'Escape') toggle(); });

// FPS
let frames = 0, last = performance.now();
export function tickFps() {
  frames++; const n = performance.now();
  if (n - last > 500) { fpsEl.textContent = Math.round(frames * 1000 / (n - last)) + ' FPS'; frames = 0; last = n; }
}
