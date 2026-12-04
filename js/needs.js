import { game } from './state.js';
import { player } from './player.js';
import { springs } from './world.js';
import { registerAction, toast } from './ui.js';
import { setFoodRows } from './shop.js';

// Hunger und Durst. Leere Anzeige = langsamer laufen.
export function initNeeds() {
  registerAction(() => {
    if (player.vehicle || player.riding) return null;
    for (const s of springs) if (player.pos.distanceTo(s) < 5) return { label: 'Wasser trinken (Quelle)', run() {
      game.thirst = Math.min(100, game.thirst + 60); toast('Frisches Quellwasser! 💧'); } };
  });
  const food = (label, sub, price, key, amount) => ({ label: `${label} – ${price} €`, sub,
    run() { if (game.money < price) return toast('Zu wenig Geld in der Tasche!'); game.money -= price; game[key] = Math.min(100, game[key] + amount); } });
  setFoodRows(() => [
    food('🍔 Burger', 'Sättigt ein bisschen (+40)', 10, 'hunger', 40),
    food('🍕 Pizza', 'Sättigt richtig (+70)', 18, 'hunger', 70),
    food('🥤 Wasser', 'Löscht den Durst (+50)', 5, 'thirst', 50),
    food('🧃 Saft', 'Durst weg (+35)', 8, 'thirst', 35),
  ]);
}
export function updateNeeds(dt) {
  game.hunger = Math.max(0, game.hunger - dt * 0.25);
  game.thirst = Math.max(0, game.thirst - dt * 0.35);
  if (game.hunger < 25 && !updateNeeds.w1) { updateNeeds.w1 = 1; toast('Du hast Hunger! Kauf etwas im Supermarkt.', 3); }
  if (game.hunger > 40) updateNeeds.w1 = 0;
  if (game.thirst < 25 && !updateNeeds.w2) { updateNeeds.w2 = 1; toast('Du hast Durst! Such eine Quelle oder den Supermarkt.', 3); }
  if (game.thirst > 40) updateNeeds.w2 = 0;
  return game.hunger <= 0 || game.thirst <= 0 ? 0.6 : 1;
}
