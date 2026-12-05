import { game, addWanted } from './state.js';
import { player } from './player.js';
import { specials } from './world.js';
import { registerAction, toast } from './ui.js';
import { shopAction } from './shop.js';
import { enterSpecial } from './house.js';

// Orte an der Hauptstraße: Zuhause, Bank usw. Aktion erscheint an der Tür.
let bankCooldown = 0;
export const tickPlaces = dt => { if (bankCooldown > 0) bankCooldown -= dt; };

export function addLoot(amount) {
  const got = Math.max(0, Math.min(game.bag - game.money, amount));
  game.money += got;
  return got;
}
export const hasWeapon = () => game.weapons.length > 0;

const handlers = {
  home() {
    if (!game.gotStarter && !hasWeapon()) return { label: 'Schublade öffnen', run() {
      game.gotStarter = true; game.weapons.push('pistole'); toast('Alte Pistole gefunden! Jetzt kannst du Überfälle machen.'); } };
    if (game.money > 0) return { label: 'Tresor: Geld einzahlen', run() {
      game.safe += game.money; toast(`${Math.floor(game.money)} Euro im Tresor. Sicher!`); game.money = 0; } };
    if (game.safe > 0) return { label: 'Tresor: Geld abheben', run() {
      const n = Math.min(game.safe, game.bag - game.money);
      if (n <= 0) return toast('Deine Tasche ist voll.');
      game.safe -= n; game.money += n; toast(`${Math.floor(n)} Euro abgehoben.`); } };
    return { label: 'Tresor ist leer', run() { toast(`Im Tresor: ${Math.floor(game.safe)} Euro`); } };
  },
  bank() {
    return { label: 'Bank überfallen', run() {
      if (!hasWeapon()) return toast('Ohne Waffe kein Überfall!');
      if (bankCooldown > 0) return toast('Die Kasse ist noch leer. Komm später wieder.');
      bankCooldown = 90;
      const got = addLoot(150 + Math.random() * 300);
      addWanted(2);
      toast(got > 0 ? `Beute: ${Math.floor(got)} Euro! Die Polizei kommt!` : 'Tasche voll! Die Beute bleibt liegen.');
    } };
  },
};

export function initPlaces() {
  registerAction(() => {
    if (player.vehicle || player.riding) return null;
    for (const sp of specials) {
      if (!sp.door || player.pos.distanceTo(sp.door) > 5) continue;
      return { label: sp.name + ' betreten', run: () => enterSpecial(sp) };
    }
  });
}
// Die eigentliche Funktion des Ortes (wird drinnen am Tresen benutzt).
export const specialAction = sp => (handlers[sp.id] || (() => shopAction(sp)))();
