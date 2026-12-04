import { toast } from './ui.js';
// Läden (Autohaus, Supermarkt, Werkstatt, Waffen, Juwelier): kommt in Schritt 8 und 14/15.
export function shopAction(sp) {
  return { label: sp.name, run() { toast(sp.name + ': kommt bald!'); } };
}
