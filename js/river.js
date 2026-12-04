import * as THREE from 'three';
import { colliders, waterBoxes } from './world.js';
import { player } from './player.js';
import { toast } from './ui.js';
import { die } from './life.js';

// Fluss südlich der Stadt mit Brücke an der Hauptstraße. Im tiefen Wasser wird man abgetrieben.
const Z0 = 123, Z1 = 137, BR = 6;
let swim = 0;

export function buildRiver(scene) {
  const water = new THREE.Mesh(new THREE.PlaneGeometry(400, Z1 - Z0), new THREE.MeshBasicMaterial({ color: 0x3a8fe0 }));
  water.rotation.x = -Math.PI / 2; water.position.set(0, 0.05, (Z0 + Z1) / 2); scene.add(water);
  // Straße über die Brücke und dahinter
  const roadMat = new THREE.MeshLambertMaterial({ color: 0x444448 });
  for (const [za, zb] of [[105, Z0], [Z1, 180]]) {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(10, zb - za), roadMat);
    r.rotation.x = -Math.PI / 2; r.position.set(0, 0.02, (za + zb) / 2); scene.add(r);
  }
  const deck = new THREE.Mesh(new THREE.BoxGeometry(BR * 2, 0.3, Z1 - Z0 + 4), new THREE.MeshLambertMaterial({ color: 0x8a6a4a }));
  deck.position.set(0, 0.05, (Z0 + Z1) / 2); scene.add(deck);
  const lane = new THREE.Mesh(new THREE.PlaneGeometry(0.4, Z1 - Z0 + 4), new THREE.MeshBasicMaterial({ color: 0xf2e46b }));
  lane.rotation.x = -Math.PI / 2; lane.position.set(0, 0.22, (Z0 + Z1) / 2); scene.add(lane);
  for (const sx of [-BR, BR]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.4, Z1 - Z0 + 4), new THREE.MeshLambertMaterial({ color: 0xcfcfcf }));
    rail.position.set(sx, 0.9, (Z0 + Z1) / 2); scene.add(rail);
    colliders.push({ minX: sx - 0.3, maxX: sx + 0.3, minZ: Z0 - 2, maxZ: Z1 + 2 });
  }
  waterBoxes.push({ minX: -400, maxX: -BR, minZ: Z0, maxZ: Z1 }, { minX: BR, maxX: 400, minZ: Z0, maxZ: Z1 });
  // Bäume am Ufer
  const tr = new THREE.MeshLambertMaterial({ color: 0x7a5230 }), cr = new THREE.MeshLambertMaterial({ color: 0x2f8f3f });
  for (let i = 0; i < 14; i++) {
    const x = (i % 2 ? 1 : -1) * (14 + i * 11), z = i % 3 ? Z1 + 6 + (i % 4) * 6 : Z0 - 6;
    const t = new THREE.Mesh(new THREE.BoxGeometry(1, 3, 1), tr); t.position.set(x, 1.5, z);
    const c = new THREE.Mesh(new THREE.BoxGeometry(5, 4, 5), cr); c.position.set(x, 5, z); scene.add(t, c);
  }
}

// Gibt den Lauf-Faktor zurück (im Wasser langsam).
export function updateRiver(dt) {
  const p = player.pos, inW = !player.vehicle && p.z > Z0 && p.z < Z1 && Math.abs(p.x) > BR;
  if (!inW) { swim = 0; return 1; }
  if (swim === 0) toast('Tiefes Wasser! Schnell raus, nimm die Brücke!', 2.5);
  swim += dt;
  if (swim > 3) { swim = 0; die('Abgetrieben!'); }
  return 0.3;
}
