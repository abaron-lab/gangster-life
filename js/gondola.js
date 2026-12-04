import * as THREE from 'three';
import { player } from './player.js';
import { registerAction, toast } from './ui.js';

// Seilbahn: Gondel pendelt auf fester Linie über die Stadt (Station West <-> Station Ost).
const A = new THREE.Vector3(-140, 0, 50), B = new THREE.Vector3(140, 0, 50);
const SPEED = 14, WAIT = 8, LEN = A.distanceTo(B);
const box = new THREE.BoxGeometry(1, 1, 1);
const g = { t: 0, dir: 1, wait: WAIT, mesh: null, pos: new THREE.Vector3() };
const m = (c, sx, sy, sz, x, y, z, parent) => { const o = new THREE.Mesh(box, new THREE.MeshLambertMaterial({ color: c })); o.scale.set(sx, sy, sz); o.position.set(x, y, z); parent.add(o); return o; };
// Höhe über dem Boden entlang der Strecke (t = 0..1)
const heightAtT = t => 4 + 26 * Math.min(1, Math.min(t, 1 - t) * 6);
const place = t => { g.pos.lerpVectors(A, B, t); g.pos.y = heightAtT(t); };

export function initGondola(scene) {
  for (const s of [A, B]) { // Stationen
    m(0xb0793a, 12, 6, 12, s.x + (s === A ? -2 : 2), 3, s.z, scene); m(0x8a8a90, 14, 0.4, 14, s.x, 0.2, s.z, scene);
    m(0xe04040, 12, 1, 12, s.x + (s === A ? -2 : 2), 6.5, s.z, scene);
  }
  // Seil und Masten
  const pts = []; for (let i = 0; i <= 28; i++) { const t = i / 28; const p = A.clone().lerp(B, t); p.y = heightAtT(t) + 3.6; pts.push(p); }
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], len = a.distanceTo(b);
    const c = m(0x222222, 0.15, 0.15, len, 0, 0, 0, scene); c.position.copy(a).lerp(b, .5); c.lookAt(b);
  }
  for (const x of [-75, -25, 25, 75]) { // Masten an freien Stellen am Straßenrand
    m(0x6b6b72, 1, 34, 1, x, 17, 44.5, scene); m(0x6b6b72, 1, 0.8, 6.5, x, 33.5, 47.5, scene);
  }
  g.mesh = new THREE.Group(); scene.add(g.mesh);
  m(0x333333, 0.2, 3.2, 0.2, 0, 1.8, 0, g.mesh);
  m(0xf2c94c, 4.5, 3, 4.5, 0, -0.3, 0, g.mesh); m(0xbfe3f5, 4.6, 1.2, 4.6, 0, 0.3, 0, g.mesh);
  place(0); g.mesh.position.copy(g.pos); g.mesh.position.y -= 0; // Gondel-Mitte = Kabine
  registerAction(() => {
    if (player.riding === 'gondola') return g.docked ? { label: 'Aussteigen', run() { player.riding = null; player.pos.set(g.pos.x, 0, g.pos.z + 9); toast('Ausgestiegen'); } } : null;
    if (player.riding || player.vehicle) return null;
    if (g.docked && player.pos.distanceTo(new THREE.Vector3(g.pos.x, 0, g.pos.z)) < 12)
      return { label: 'Seilbahn einsteigen', run() { player.riding = 'gondola'; toast('Festhalten! Die Gondel fährt gleich los.'); } };
  });
}
g.docked = true;

export function updateGondola(dt) {
  if (!g.mesh) return;
  if (g.wait > 0) { g.wait -= dt; g.docked = true; }
  else {
    g.docked = false; g.t += g.dir * SPEED * dt / LEN;
    if (g.t >= 1 || g.t <= 0) { g.t = Math.max(0, Math.min(1, g.t)); g.dir *= -1; g.wait = WAIT; }
  }
  place(g.t);
  g.mesh.position.copy(g.pos);
  if (player.riding === 'gondola') {
    player.pos.set(g.pos.x, g.pos.y - 0.9, g.pos.z); player.figure.position.copy(player.pos);
    player.figure.rotation.y = Math.PI / 2 * g.dir;
  }
}
