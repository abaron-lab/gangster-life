import { game, LOSS } from './state.js';
import { player } from './player.js';
import { specials } from './world.js';
import { car } from './car.js';
import { toast, showCarControls } from './ui.js';
import { saveGame } from './save.js';
import { forceOutside } from './house.js';

// Leben, Tod und Respawn zuhause.
let koT = 0;
const overlay = document.createElement('div');
overlay.className = 'ui';
overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.7);color:#fff;display:none;align-items:center;justify-content:center;font:bold 34px system-ui;text-align:center;z-index:20';
document.body.appendChild(overlay);

export function damagePlayer(n) {
  if (koT > 0) return;
  game.hp -= n * (1 - 0.15 * game.upgrades.armor);
  if (game.hp <= 0) die('Du bist K.O.!');
}
export function die(msg) {
  forceOutside();
  const lost = Math.floor(game.money * LOSS);
  game.money -= lost; game.weapons = []; game.hp = 100; game.wanted = 0;
  player.vehicle = null; player.riding = null; player.figure.visible = true; car.speed = 0; showCarControls(false);
  const h = specials.find(s => s.id === 'home').door;
  player.pos.set(h.x, 0, h.z);
  overlay.innerHTML = `${msg}<br><small style="font-size:18px">Waffen weg, ${lost} Euro verloren.<br>Dein Tresor ist sicher.</small>`;
  overlay.style.display = 'flex'; koT = 2.5; saveGame();
}
export const isKO = () => koT > 0;
export function updateLife(dt) {
  if (koT > 0 && (koT -= dt) <= 0) overlay.style.display = 'none';
  if (game.hp < 100 && game.hunger > 0) game.hp = Math.min(100, game.hp + dt * 1.5);
}
