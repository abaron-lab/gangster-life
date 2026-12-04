import * as THREE from 'three';
import { player } from './player.js';
import { registerAction, toast, showCarControls } from './ui.js';
import { getYaw, setYaw } from './camera.js';

// Boote und Schiffe auf dem Fluss. Das Boot ist schnell, das Schiff groß und langsam.
const Z0 = 123, Z1 = 137, BR = 6;
const box = new THREE.BoxGeometry(1, 1, 1);
const part = (c, sx, sy, sz, x, y, z, parent) => { const o = new THREE.Mesh(box, new THREE.MeshLambertMaterial({ color: c })); o.scale.set(sx, sy, sz); o.position.set(x, y, z); parent.add(o); return o; };
const boats = [];
let active = null;

function makeBoat(def, x) {
  const g = new THREE.Group();
  const k = def.size;
  part(def.color, 3 * k, 1 * k, 7 * k, 0, 0.3 * k, 0, g);              // Rumpf
  part(0xffffff, 3.2 * k, 0.3 * k, 1.5 * k, 0, 0.9 * k, 3.2 * k, g);   // Bug
  part(0xf0f0f0, 2 * k, 1.4 * k, 2.4 * k, 0, 1.3 * k, -0.8 * k, g);    // Kabine
  part(0xbfe3f5, 2.1 * k, 0.5 * k, 2.5 * k, 0, 1.6 * k, -0.8 * k, g);
  if (def.funnel) part(0x333333, 0.8 * k, 1.6 * k, 0.8 * k, 0, 2.6 * k, -1.2 * k, g);
  g.position.set(x, 0, 130); g.rotation.y = x > 0 ? Math.PI / 2 : -Math.PI / 2;
  const b = { def, mesh: g, pos: g.position.clone(), heading: g.rotation.y, speed: 0, t: Math.random() * 6, side: Math.sign(x) };
  boats.push(b); return b;
}

export function initBoat(scene) {
  scene.add(makeBoat({ name: 'Boot', color: 0xd94a4a, size: 1, max: 24, acc: 12 }, 30).mesh);
  scene.add(makeBoat({ name: 'Schiff', color: 0x2a4d8f, size: 2.2, max: 12, acc: 4, funnel: true }, -50).mesh);
  registerAction(() => {
    if (player.riding === 'boat') return { label: 'Aussteigen', run() {
      const north = active.pos.z < (Z0 + Z1) / 2;
      player.pos.set(active.pos.x, 0, north ? Z0 - 3 : Z1 + 3); player.riding = null; active = null; showCarControls(false); toast('Ausgestiegen am Ufer');
    } };
    if (player.riding || player.vehicle) return null;
    for (const b of boats) if (Math.hypot(player.pos.x - b.pos.x, player.pos.z - b.pos.z) < 8 + b.def.size * 2)
      return { label: b.def.name + ' fahren', run() { active = b; player.riding = 'boat'; setYaw(b.heading + Math.PI); showCarControls(true); toast(b.def.name + ' ahoi! Fahre auf dem Fluss.'); } };
  });
}

export function updateBoat(dt, inp) {
  for (const b of boats) {
    b.t += dt;
    if (b === active) {
      const d = b.def;
      if (inp.y > 0.05) b.speed += d.acc * inp.y * dt;
      else if (inp.y < -0.05) b.speed -= d.acc * -inp.y * dt;
      else b.speed *= 1 - Math.min(1, dt * 0.5);
      b.speed = Math.max(-d.max * 0.3, Math.min(d.max, b.speed));
      b.heading -= inp.x * (1.1 / Math.sqrt(d.size)) * Math.min(1, Math.abs(b.speed) / 4) * Math.sign(b.speed || 1) * dt;
      b.pos.x += Math.sin(b.heading) * b.speed * dt; b.pos.z += Math.cos(b.heading) * b.speed * dt;
      // Ufer und Brücke sind Grenzen
      const m = d.size * 1.8;
      const lo = Z0 + m, hi = Z1 - m;
      if (b.pos.z < lo || b.pos.z > hi) { b.pos.z = Math.max(lo, Math.min(hi, b.pos.z)); b.speed *= 0.6; }
      const xmin = b.side > 0 ? BR + 4 + m : -300, xmax = b.side > 0 ? 300 : -BR - 4 - m;
      if (b.pos.x < xmin || b.pos.x > xmax) { b.pos.x = Math.max(xmin, Math.min(xmax, b.pos.x)); b.speed *= 0.6; }
      player.pos.set(b.pos.x, 0.9 * d.size, b.pos.z); player.figure.position.copy(player.pos); player.figure.rotation.y = b.heading;
      let dy = b.heading + Math.PI - getYaw(); dy = Math.atan2(Math.sin(dy), Math.cos(dy)); setYaw(getYaw() + dy * Math.min(1, dt * 2));
    }
    b.mesh.position.set(b.pos.x, Math.sin(b.t * 2) * 0.12, b.pos.z); b.mesh.rotation.y = b.heading;
    b.mesh.rotation.z = Math.sin(b.t * 1.7) * 0.03;
  }
}
