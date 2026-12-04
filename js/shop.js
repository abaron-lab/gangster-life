import { game, CARS, WEAPONS, BAGS, carDef, sellPrice } from './state.js';
import { spawnCar } from './car.js';
import { player } from './player.js';
import { toast, openPanel } from './ui.js';
import { hasWeapon } from './places.js';

// Läden. Jeder Laden öffnet ein Fenster mit Auswahlzeilen.
const pay = price => {
  if (game.money < price) { toast('Zu wenig Geld in der Tasche! Hol Geld aus dem Tresor.'); return false; }
  game.money -= price; return true;
};

function autohaus() {
  return () => {
    const buy = Object.entries(CARS).filter(([, c]) => c.price > 0).map(([id, c]) => ({
      label: `Kaufen: ${c.name} – ${c.price} €`, sub: `Tempo ${c.max}, Beschleunigung ${c.acc}` + (game.ownedCars.includes(id) ? ' (hast du schon)' : ''),
      disabled: game.ownedCars.includes(id),
      run() { if (pay(c.price)) { game.ownedCars.push(id); toast('Gekauft! Wechsle das Auto im Menü.'); } } }));
    const sell = [...new Set(game.ownedCars)].filter(id => id !== 'kaefer').map(id => ({
      label: `Verkaufen: ${carDef(id).name} – ${sellPrice(id)} €`, sub: carDef(id).stolen ? 'Geklaut, der Händler fragt nicht.' : 'Händler zahlt die Hälfte.',
      run() {
        game.ownedCars.splice(game.ownedCars.indexOf(id), 1);
        if (game.carId === id && !game.ownedCars.includes(id)) { game.carId = 'kaefer'; spawnCar('kaefer', player.pos.x + 6, player.pos.z, 0); }
        earn(sellPrice(id)); toast(`Verkauft für ${sellPrice(id)} €`);
      } }));
    return [...buy, ...sell];
  };
}
const earn = n => { const room = game.bag - game.money, a = Math.min(room, n); game.money += a; game.safe += n - a; if (n > a) toast('Tasche voll, Rest kam in den Tresor.'); };

const shops = { autohaus: ['Autohaus', autohaus] };

export function shopAction(sp) {
  return { label: sp.name + ' betreten', run() {
    const s = shops[sp.id];
    if (!s) return toast(sp.name + ': kommt bald!');
    openPanel(s[0], s[1]());
  } };
}
