import { game, CARS, WEAPONS, BAGS } from './state.js';
import { toast, openPanel } from './ui.js';
import { hasWeapon } from './places.js';

// Läden. Jeder Laden öffnet ein Fenster mit Auswahlzeilen.
const pay = price => {
  if (game.money < price) { toast('Zu wenig Geld in der Tasche! Hol Geld aus dem Tresor.'); return false; }
  game.money -= price; return true;
};

function autohaus() {
  return () => {
    const rows = Object.entries(CARS).filter(([, c]) => c.price > 0).map(([id, c]) => ({
      label: `${c.name} – ${c.price} €`, sub: `Tempo ${c.max}, Beschleunigung ${c.acc}` + (game.ownedCars.includes(id) ? ' (hast du schon)' : ''),
      disabled: game.ownedCars.includes(id),
      run() { if (pay(c.price)) { game.ownedCars.push(id); toast('Gekauft! Wechsle das Auto im Menü.'); } } }));
    return rows;
  };
}

const shops = { autohaus: ['Autohaus', autohaus] };

export function shopAction(sp) {
  return { label: sp.name + ' betreten', run() {
    const s = shops[sp.id];
    if (!s) return toast(sp.name + ': kommt bald!');
    openPanel(s[0], s[1]());
  } };
}
