import * as THREE from 'three';
import { player } from './player.js';
import { houseDoors } from './world.js';
import { RC, interior } from './interior-state.js';
import { game, addWanted } from './state.js';
import { registerAction, toast } from './ui.js';
import { setYaw } from './camera.js';
import { addLoot, specialAction } from './places.js';

// Begehbare Häuser: Tür außen, ein Raum weit draußen (Teleport) mit Bett, Kühlschrank, Truhe und Ausgang.
let floorMat, wallMat, light;
const bx = new THREE.BoxGeometry(1, 1, 1);
function box(scene, w, h, d, x, y, z, color, solid = true) {
  const m = new THREE.Mesh(bx, new THREE.MeshLambertMaterial({ color }));
  m.scale.set(w, h, d); m.position.set(RC.x + x, y, RC.z + z); scene.add(m);
  if (solid) interior.colliders.push({ minX: RC.x + x - w / 2, maxX: RC.x + x + w / 2, minZ: RC.z + z - d / 2, maxZ: RC.z + z + d / 2 });
  return m;
}
const F = { fridge: [-2, -6.3], chest: [7, -6.2], bed: [-6.5, -5.2], exit: [0, 6.3], counter: [3.5, -5.8] };
let counter, counterCol;
const near = (k, r) => Math.hypot(player.pos.x - RC.x - F[k][0], player.pos.z - RC.z - F[k][1]) < r;

export function initHouses(scene) {
  const { hx, hz, h } = RC;
  floorMat = new THREE.MeshLambertMaterial({ color: 0xc8a070 });
  wallMat = new THREE.MeshLambertMaterial({ color: 0xf0e6d2, side: THREE.DoubleSide });
  const floor = new THREE.Mesh(bx, floorMat); floor.scale.set(hx * 2, 0.2, hz * 2); floor.position.set(RC.x, 0.1, RC.z); scene.add(floor);
  const ceil = new THREE.Mesh(bx, wallMat); ceil.scale.set(hx * 2 + 1, 0.3, hz * 2 + 1); ceil.position.set(RC.x, h, RC.z); scene.add(ceil);
  for (const [w, d, x, z] of [[hx * 2 + 1, 1, 0, -hz - 0.5], [hx * 2 + 1, 1, 0, hz + 0.5], [1, hz * 2, -hx - 0.5, 0], [1, hz * 2, hx + 0.5, 0]]) {
    const wall = new THREE.Mesh(bx, wallMat); wall.scale.set(w, h, d); wall.position.set(RC.x + x, h / 2, RC.z + z); scene.add(wall);
    interior.colliders.push({ minX: RC.x + x - w / 2 - (x ? 2 : 0), maxX: RC.x + x + w / 2 + (x ? 2 : 0), minZ: RC.z + z - d / 2 - (z ? 2 : 0), maxZ: RC.z + z + d / 2 + (z ? 2 : 0) });
  }
  box(scene, 3, 3.6, 0.3, 0, 1.8, hz - 0.1, 0x4a2f1a, false);                // Tür
  box(scene, 1.8, 3.4, 1.4, F.fridge[0], 1.8, F.fridge[1], 0xe8eef2);  // Kühlschrank
  box(scene, 2.4, 1.2, 1.4, F.chest[0], 0.7, F.chest[1], 0x8a5a2b);            // Truhe
  box(scene, 4.2, 0.8, 2.4, F.bed[0], 0.5, F.bed[1], 0x3b82f6);                // Bett
  box(scene, 1.2, 0.3, 2.2, F.bed[0] - 1.6, 1.0, F.bed[1], 0xffffff, false);   // Kissen
  counter = box(scene, 3.4, 1.4, 1.4, F.counter[0], 0.9, -6.3, 0x6b4a2b, false); counter.visible = false;
  counterCol = { minX: RC.x + 1.8, maxX: RC.x + 5.2, minZ: RC.z - 7, maxZ: RC.z - 5.6 };
  box(scene, 3.2, 1, 1.8, 0, 0.6, 0, 0x7a5230);                                // Tisch
  box(scene, 4, 0.05, 3, 0, 0.23, 3.5, 0xb03a3a, false);                       // Teppich
  light = new THREE.PointLight(0xfff0cc, 1.0, 40, 0); light.position.set(RC.x, 4, RC.z); scene.add(light);

  registerAction(() => {
    if (player.vehicle || player.riding) return null;
    if (!interior.on) {
      for (const hs of houseDoors) if (player.pos.distanceTo(hs.door) < 4) return { label: 'Haus betreten', run: () => enter(hs) };
      return null;
    }
    const hs = interior.house, now = Date.now();
    if (near('exit', 3.5)) return { label: 'Haus verlassen', run: exit };
    if (hs.special && near('counter', 3.6)) return specialAction(hs.special);
    if (hs.special && hs.special.id !== 'home') return null;
    if (near('fridge', 3.2)) return { label: 'Kühlschrank durchsuchen', run() {
      if (now < hs.fridgeT) return toast('Der Kühlschrank ist leer.');
      hs.fridgeT = now + 60000; game.hunger = Math.min(100, game.hunger + 30); game.thirst = Math.min(100, game.thirst + 20);
      toast('Du isst und trinkst etwas. 🍎'); } };
    if (near('chest', 3.2)) return { label: 'Truhe öffnen', run() {
      if (now < hs.chestT) return toast('Die Truhe ist leer.');
      hs.chestT = now + 180000;
      const got = addLoot(hs.rich ? 120 + Math.random() * 140 : 20 + Math.random() * 50);
      toast(got > 0 ? `Beute: ${Math.floor(got)} Euro!` : 'Tasche voll! Die Beute bleibt liegen.');
      if (hs.rich || Math.random() < 0.25) { addWanted(1); toast('Ein Nachbar hat dich gesehen!', 2.5); } } };
    if (near('bed', 4)) return { label: 'Im Bett ausruhen', run() {
      if (game.hp >= 100) return toast('Du bist schon fit.');
      game.hp = 100; toast('Gut ausgeruht! Leben voll. 😴'); } };
    return null;
  });
}

export function enterSpecial(sp) {
  sp.hs = sp.hs || { id: 0, door: sp.door, fx: sp.ix === 0 ? -1 : 1, special: sp, rich: false, chestT: 0, fridgeT: 0 };
  enter(sp.hs);
}
function enter(hs) {
  interior.on = true; interior.house = hs;
  const sp = hs.special, i = interior.colliders.indexOf(counterCol);
  counter.visible = !!sp; wallMat.color.setHex(sp ? sp.color : 0xf0e6d2);
  if (sp && i < 0) interior.colliders.push(counterCol); else if (!sp && i >= 0) interior.colliders.splice(i, 1);
  floorMat.color.setHex([0xc8a070, 0xa88860, 0x9fb59a, 0xb0a0c8][hs.id % 4]);
  player.pos.set(RC.x, 0, RC.z + 5.2); player.figure.position.copy(player.pos); player.figure.rotation.y = Math.PI;
  setYaw(0);
  toast(hs.special ? hs.special.name + ': geh zum Tresen!' : hs.rich ? 'Ein feines Haus. Hier gibt es bestimmt was zu holen!' : 'Du bist drin. Schau dich um!', 2.5);
}
function exit() {
  const hs = interior.house; interior.on = false; interior.house = null;
  player.pos.copy(hs.door); player.figure.position.copy(player.pos); player.figure.rotation.y = hs.fx * Math.PI / 2;
  setYaw(-hs.fx * Math.PI / 2);
}
export function forceOutside() { interior.on = false; interior.house = null; }

export function clampCameraInside(camera) {
  if (!interior.on) return;
  const p = camera.position;
  p.x = Math.max(RC.x - RC.hx + 0.5, Math.min(RC.x + RC.hx - 0.5, p.x));
  p.z = Math.max(RC.z - RC.hz + 0.5, Math.min(RC.z + RC.hz - 0.5, p.z));
  p.y = Math.max(0.8, Math.min(RC.h - 0.5, p.y));
  camera.lookAt(player.pos.x, player.pos.y + 1.8, player.pos.z);
}
