// Gemeinsamer Spielstand (wird in save.js gespeichert).
export const CARS = {
  kaefer:  { name: 'Käfer-ähnlicher Kleinwagen', color: 0xf2c94c, max: 28, acc: 14, price: 0 },
  flitzer: { name: 'Roter Flitzer', color: 0xe04040, max: 40, acc: 22, price: 800 },
  jeep:    { name: 'Grüner Geländewagen', color: 0x3f8f4f, max: 34, acc: 18, price: 500 },
  limo:    { name: 'Schwarze Limousine', color: 0x222228, max: 46, acc: 24, price: 2000 },
};
export const game = {
  money: 0, bag: 200, safe: 0,
  weapons: [], ownedCars: ['kaefer'], carId: 'kaefer',
  hunger: 100, thirst: 100, wanted: 0,
  mask: false, hasMask: false, jailT: 0, dayCount: 0, shirt: 0x3b82f6, upgrades: { speed: 0, armor: 0 }, loot: 0,
  hp: 100, gotStarter: false, jailUntil: 0, crimeAgo: 99, time: 8 * 60, // Uhrzeit in Spielminuten
};
export const BAGS = [200, 500, 1500, 5000];
export const WEAPONS = { pistole: { name: 'Pistole', price: 300 }, gewehr: { name: 'Gewehr', price: 900 } };
export const LOSS = 0.25; // Anteil des Taschengeldes, der beim Tod verloren geht
export function addWanted(n) { game.wanted = Math.min(5, game.wanted + n); game.crimeAgo = 0; }
// Auto-Daten; geklaute Autos heißen 'stolen:FARBE'
export function carDef(id) {
  if (CARS[id]) return CARS[id];
  return { name: 'Geklauter Wagen', color: parseInt(id.split(':')[1], 16), max: 30, acc: 16, price: 600, stolen: true };
}
export const sellPrice = id => carDef(id).stolen ? 300 : Math.floor(carDef(id).price / 2);
export const BAG_PRICE = { 500: 400, 1500: 1200, 5000: 4000 };
export const SHIRTS = [['Blaues Hemd', 0x3b82f6], ['Rote Marken-Jacke', 0xd02828], ['Goldenes Cap-Shirt', 0xe6b800], ['Schwarzer Designer-Hoodie', 0x1a1a1a], ['Rosa Luxus-Shirt', 0xff6fae]];
export const SEASON_NAMES = ['Frühling', 'Sommer', 'Herbst', 'Winter'];
export const SEASON_ICONS = ['🌸', '☀️', '🍂', '❄️'];
export const seasonOf = () => Math.floor(game.dayCount / 3) % 4; // 3 Spieltage pro Jahreszeit
