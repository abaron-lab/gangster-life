import * as THREE from 'three';
import { game, seasonOf } from './state.js';
import { mats, roofMesh } from './world.js';
import { peakMats } from './mountains.js';
import { player } from './player.js';

// Jahreszeiten: Farben von Wiese, Bäumen, Dächern, Bergen und fallende Teilchen (Blüten, Blätter, Schnee).
const S = [
  { grass: 0x7fcf6a, crown: 0x8fdc7a, roof: 0x8a4b3a, rock: 0x7d8a6a, p: { color: 0xffb7d5, n: 140, vy: 1.5, size: 0.5 } },   // Frühling
  { grass: 0x5fb84f, crown: 0x2fa84a, roof: 0x8a4b3a, rock: 0x7d8a6a, p: null },                                                  // Sommer
  { grass: 0xb8a23a, crown: 0xd9822b, roof: 0x7a3f2f, rock: 0x8a7a5a, p: { color: 0xe0701a, n: 160, vy: 2.2, size: 0.55 } },        // Herbst
  { grass: 0xf0f4fa, crown: 0xdfe8ee, roof: 0xffffff, rock: 0xcfd6dc, p: { color: 0xffffff, n: 520, vy: 3.5, size: 0.45 } },       // Winter
];
const N = 520, SPAN = 70, TOP = 40;
let cur = -1, pts, pos, count = 0;
const c = new THREE.Color();

export function initSeasons(scene) {
  pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - .5) * SPAN; pos[i * 3 + 1] = Math.random() * TOP; pos[i * 3 + 2] = (Math.random() - .5) * SPAN; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.5, color: 0xffffff }));
  pts.frustumCulled = false; scene.add(pts);
}
function apply(i) {
  const s = S[i];
  mats.grass.color.setHex(s.grass); mats.crown.color.setHex(s.crown); peakMats.rock.color.setHex(s.rock);
  if (roofMesh) { for (let k = 0; k < roofMesh.count; k++) roofMesh.setColorAt(k, c.setHex(s.roof)); roofMesh.instanceColor.needsUpdate = true; }
  pts.visible = !!s.p; count = s.p ? s.p.n : 0;
  if (s.p) { pts.material.color.setHex(s.p.color); pts.material.size = s.p.size; pts.geometry.setDrawRange(0, count); }
}
export function updateSeasons(dt) {
  const i = seasonOf();
  if (i !== cur) { cur = i; apply(i); }
  const p = S[i].p; if (!p) return;
  const px = player.pos.x, py = player.pos.y, pz = player.pos.z, t = performance.now() / 1000;
  for (let k = 0; k < count; k++) {
    pos[k * 3 + 1] -= p.vy * dt;
    pos[k * 3] += Math.sin(t + k) * dt * 0.8;
    // Teilchen bleiben in einem Würfel um den Spieler
    if (pos[k * 3 + 1] < py - 3) pos[k * 3 + 1] += TOP;
    if (pos[k * 3 + 1] > py + TOP) pos[k * 3 + 1] -= TOP;
    for (const a of [0, 2]) { const o = a === 0 ? px : pz; if (pos[k * 3 + a] < o - SPAN / 2) pos[k * 3 + a] += SPAN; else if (pos[k * 3 + a] > o + SPAN / 2) pos[k * 3 + a] -= SPAN; }
  }
  pts.geometry.attributes.position.needsUpdate = true;
}
