import * as THREE from 'three';
import { game } from './state.js';

// Tag und Nacht: 1 Spielminute = 1 Sekunde (ein Tag dauert 24 Minuten).
const KEYS = [ // Stunde, Himmelsfarbe, Licht-Stärke
  [0, 0x0b1030, 0.25], [5, 0x1a1a40, 0.3], [7, 0xffa860, 0.8], [9, 0x87ceeb, 1.2],
  [17, 0x87ceeb, 1.2], [19, 0xff8a50, 0.8], [21, 0x151a40, 0.35], [24, 0x0b1030, 0.25],
];
const a = new THREE.Color(), b = new THREE.Color();
export function updateDayNight(dt, scene, hemi, sun) {
  game.time += dt;
  if (game.time >= 24 * 60) { game.time -= 24 * 60; game.dayCount++; }
  const h = game.time / 60;
  let i = 0; while (i < KEYS.length - 2 && h >= KEYS[i + 1][0]) i++;
  const [h0, c0, l0] = KEYS[i], [h1, c1, l1] = KEYS[i + 1];
  const f = (h - h0) / (h1 - h0);
  a.setHex(c0); b.setHex(c1); a.lerp(b, f);
  scene.background.copy(a); scene.fog.color.copy(a);
  const l = l0 + (l1 - l0) * f;
  hemi.intensity = l; sun.intensity = l * 1.1;
  // Sonne wandert über den Himmel
  const ang = (h - 6) / 12 * Math.PI;
  sun.position.set(Math.cos(ang) * 40, Math.max(5, Math.sin(ang) * 40), 10);
}
