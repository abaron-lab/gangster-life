import { game, addWanted, BAG_PRICE, SHIRTS, CARS, WEAPONS, BAGS, carDef, sellPrice } from './state.js';
import { spawnCar } from './car.js';
import { player, applyOutfit } from './player.js';
import { toast, openPanel, closePanel } from './ui.js';
import { hasWeapon, addLoot } from './places.js';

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

// Überfälle: Supermarkt (Bargeld) und Juwelier (Ware, die ein Hehler kauft)
const cool = {};
export const tickShops = dt => { for (const k in cool) if (cool[k] > 0) cool[k] -= dt; };
function robbery(id, label, secs, stars, run) {
  return { label, sub: 'Brauchst eine Waffe. Die Polizei kommt!', run() {
    if (!hasWeapon()) return toast('Ohne Waffe kein Überfall!');
    if (cool[id] > 0) return toast('Hier gibt es gerade nichts zu holen.');
    cool[id] = secs; addWanted(stars); run(); closePanel();
  } };
}
const robSuper = () => robbery('super', '🔫 Kasse ausrauben', 75, 2, () => {
  const got = addLoot(100 + Math.random() * 200);
  toast(got > 0 ? `Beute: ${Math.floor(got)} Euro!` : 'Tasche voll! Beute bleibt liegen.');
});
const robJuwel = () => robbery('juwel', '💎 Juwelier ausrauben', 120, 3, () => {
  const v = Math.floor(400 + Math.random() * 400); game.loot += v; toast(`Schmuck im Wert von ${v} € erbeutet! Verkauf ihn beim Hehler (Werkstatt).`, 4);
});
const hehler = () => ({ label: `💍 Schmuck verkaufen (Wert ${game.loot} €)`, sub: 'Der Hehler hinter der Werkstatt zahlt die Hälfte.', disabled: game.loot <= 0,
  run() { const n = Math.floor(game.loot / 2); game.loot = 0; earn(n); toast(`Verkauft für ${n} €`); } });

const item = (label, sub, price, run, disabled) => ({ label: `${label} – ${price} €`, sub, disabled,
  run() { if (pay(price)) run(); } });

// Supermarkt-Sortiment: Taschen, Maske, Schutzkleidung, Marken-Kleidung (Essen kommt in Schritt 16)
const superRows = () => {
  const rows = [robSuper()];
  rows.push(...(foodRows ? foodRows() : []));
  for (const [size, price] of Object.entries(BAG_PRICE)) rows.push(item(`👜 Tasche für ${size} €`, 'Mehr Platz fürs Geld', price,
    () => { game.bag = +size; toast('Neue Tasche!'); }, game.bag >= +size));
  rows.push(item('🎭 Maske', 'Die Polizei erkennt dich nicht. Im Menü anziehen.', 150, () => { game.hasMask = true; game.mask = true; toast('Maske gekauft und angezogen.'); }, game.hasMask));
  const lv = game.upgrades.armor;
  rows.push(item(`🦺 Schutzkleidung Stufe ${lv + 1}`, 'Weniger Schaden', 250 * (lv + 1), () => { game.upgrades.armor++; toast('Du bist besser geschützt.'); }, lv >= 3));
  for (const [name, col] of SHIRTS.slice(1)) rows.push(item('👕 ' + name, 'Nur schick, macht dich cool', 200, () => { game.shirt = col; applyOutfit(); }, game.shirt === col));
  return rows;
};
export let foodRows = null;
export const setFoodRows = f => { foodRows = f; };

const werkRows = () => {
  const lv = game.upgrades.speed;
  return [item(`🔧 Motor-Tuning Stufe ${lv + 1}`, 'Dein Auto wird schneller (+10 % je Stufe)', 300 * (lv + 1) ** 2, () => { game.upgrades.speed++; toast('Der Motor brummt!'); }, lv >= 3), hehler()];
};
const waffenRows = () => Object.entries(WEAPONS).map(([id, w]) => item(`🔫 ${w.name}`, game.weapons.includes(id) ? 'Hast du schon' : (id === 'gewehr' ? 'Stark: oft nur 1 Schuss' : 'Normal'), w.price,
  () => { game.weapons.push(id); toast(w.name + ' gekauft!'); }, game.weapons.includes(id)));

const shops = {
  autohaus: ['Autohaus', autohaus],
  supermarkt: ['Supermarkt', () => superRows],
  juwelier: ['Juwelier', () => () => [robJuwel()]],
  werkstatt: ['Werkstatt', () => werkRows],
  waffen: ['Waffenladen', () => waffenRows],
};

export function shopAction(sp) {
  return { label: 'Am Tresen: ' + sp.name, run() {
    const s = shops[sp.id];
    if (!s) return toast(sp.name + ': kommt bald!');
    openPanel(s[0], s[1]());
  } };
}
