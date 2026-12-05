import * as THREE from 'three';
import { interior } from './interior-state.js';

// Kleinstadt aus Blöcken: Straßen im Raster, Häuser, Bäume, Boden.
const BLOCK = 40;   // Größe eines Häuserblocks
const ROAD = 10;    // Straßenbreite
const N = 4;        // 4 x 4 Blöcke
const STEP = BLOCK + ROAD;

export const colliders = [];
export const mats = { grass: new THREE.MeshLambertMaterial({ color: 0x6fbf5f }), crown: new THREE.MeshLambertMaterial({ color: 0x2f8f3f }) };
export const BOUND = 320;
export const mountains = []; // { x, z, R, H }: runde Berge, begehbar
export function heightAt(x, z) {
  let h = 0;
  for (const m of mountains) { const d = Math.hypot(x - m.x, z - m.z); if (d < m.R) h = Math.max(h, m.H * (1 - d / m.R)); }
  return h;
}
export const houseDoors = []; // begehbare Häuser: { id, door (Punkt vor der Tür), ... }
export const waterBoxes = []; // für Autos unpassierbar (Fluss)
export const springs = [new THREE.Vector3(7.5, 0, -7.5), new THREE.Vector3(-7.5, 0, 7.5)];
export const JAIL = { x: 140, z: -140 };

// Besondere Gebäude an der Hauptstraße (x = 0). Tür zeigt zur Straße.
export const specials = [
  { id: 'home', name: 'Zuhause', bx: 2, bz: 2, ix: 0, iz: 0, color: 0x5fa8d3 },
  { id: 'bank', name: 'Bank', bx: 2, bz: 1, ix: 0, iz: 1, color: 0xc9c9d4 },
  { id: 'autohaus', name: 'Autohaus', bx: 1, bz: 2, ix: 1, iz: 0, color: 0xe07b39 },
  { id: 'supermarkt', name: 'Supermarkt', bx: 1, bz: 1, ix: 1, iz: 1, color: 0x57b560 },
  { id: 'juwelier', name: 'Juwelier', bx: 2, bz: 3, ix: 0, iz: 0, color: 0xb98ae0 },
  { id: 'werkstatt', name: 'Werkstatt', bx: 1, bz: 3, ix: 1, iz: 0, color: 0x777f8c },
  { id: 'waffen', name: 'Waffenladen', bx: 2, bz: 0, ix: 0, iz: 1, color: 0x8b3a3a },
];

function signTexture(text) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const g = c.getContext('2d'); g.fillStyle = '#222'; g.fillRect(0, 0, 256, 64);
  g.fillStyle = '#fff'; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 128, 34); return new THREE.CanvasTexture(c);
}

function buildSpecial(scene, sp, px, pz) {
  const fx = sp.ix === 0 ? -1 : 1;
  const b = new THREE.Mesh(new THREE.BoxGeometry(12, 9, 12), new THREE.MeshLambertMaterial({ color: sp.color }));
  b.position.set(px, 4.7, pz); scene.add(b);
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4, 3), new THREE.MeshLambertMaterial({ color: 0x3a2a1a }));
  door.position.set(px + fx * 6.1, 2.2, pz); scene.add(door);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(8, 2), new THREE.MeshBasicMaterial({ map: signTexture(sp.name) }));
  sign.position.set(px + fx * 6.2, 7, pz); sign.rotation.y = fx * Math.PI / 2; scene.add(sign);
  sp.door = new THREE.Vector3(px + fx * 9, 0, pz);
  colliders.push({ minX: px - 6, maxX: px + 6, minZ: pz - 6, maxZ: pz + 6 });
}

export let roofMesh = null;
let seed = 12345;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

export function buildWorld(scene) {
  const size = N * STEP + ROAD;
  const half = size / 2;

  // Wiese
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), mats.grass);
  grass.rotation.x = -Math.PI / 2;
  scene.add(grass);

  // Straßen (Streifen) und Mittellinien
  const roadMat = new THREE.MeshLambertMaterial({ color: 0x444448 });
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xf2e46b });
  for (let i = 0; i <= N; i++) {
    const c = -half + ROAD / 2 + i * STEP;
    for (const horizontal of [true, false]) {
      const r = new THREE.Mesh(new THREE.PlaneGeometry(horizontal ? size : ROAD, horizontal ? ROAD : size), roadMat);
      r.rotation.x = -Math.PI / 2;
      r.position.set(horizontal ? 0 : c, 0.02, horizontal ? c : 0);
      scene.add(r);
      const l = new THREE.Mesh(new THREE.PlaneGeometry(horizontal ? size : 0.4, horizontal ? 0.4 : size), lineMat);
      l.rotation.x = -Math.PI / 2;
      l.position.set(horizontal ? 0 : c, 0.04, horizontal ? c : 0);
      scene.add(l);
    }
  }

  // Gehweg-Platten, Häuser und Bäume pro Block
  const houses = [], trees = [];
  const pavement = new THREE.MeshLambertMaterial({ color: 0xb8b8b0 });
  for (let bx = 0; bx < N; bx++) {
    for (let bz = 0; bz < N; bz++) {
      const cx = -half + ROAD + BLOCK / 2 + bx * STEP;
      const cz = -half + ROAD + BLOCK / 2 + bz * STEP;
      const p = new THREE.Mesh(new THREE.BoxGeometry(BLOCK, 0.2, BLOCK), pavement);
      p.position.set(cx, 0.1, cz);
      scene.add(p);
      // 2 x 2 Grundstücke pro Block
      for (let ix = 0; ix < 2; ix++) {
        for (let iz = 0; iz < 2; iz++) {
          const px = cx + (ix - 0.5) * (BLOCK / 2), pz = cz + (iz - 0.5) * (BLOCK / 2);
          const sp = specials.find(q => q.bx === bx && q.bz === bz && q.ix === ix && q.iz === iz);
          if (sp) { buildSpecial(scene, sp, px, pz); continue; }
          if (rnd() < 0.2) { trees.push([px, pz]); continue; }
          const w = 10 + rnd() * 6, d = 10 + rnd() * 6, h = 5 + rnd() * 14;
          houses.push({ x: px, z: pz, w, d, h, fx: ix === 0 ? -1 : 1 });
        }
      }
    }
  }

  const colors = [0xe8c39e, 0xd96c6c, 0x6c9ed9, 0xe3d36b, 0xb58fd6, 0xf0f0f0, 0x7fcf9a];
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const hm = new THREE.InstancedMesh(boxGeo, new THREE.MeshLambertMaterial(), houses.length);
  const rm = new THREE.InstancedMesh(boxGeo, new THREE.MeshLambertMaterial(), houses.length);
  const m = new THREE.Matrix4(), col = new THREE.Color();
  houses.forEach((h, i) => {
    m.compose(new THREE.Vector3(h.x, 0.2 + h.h / 2, h.z), new THREE.Quaternion(), new THREE.Vector3(h.w, h.h, h.d));
    hm.setMatrixAt(i, m);
    hm.setColorAt(i, col.setHex(colors[Math.floor(rnd() * colors.length)]));
    m.compose(new THREE.Vector3(h.x, 0.2 + h.h + 0.5, h.z), new THREE.Quaternion(), new THREE.Vector3(h.w + 1, 1, h.d + 1));
    rm.setMatrixAt(i, m);
    rm.setColorAt(i, col.setHex(0x8a4b3a));
  });
  const dm = new THREE.InstancedMesh(boxGeo, new THREE.MeshLambertMaterial({ color: 0x4a2f1a }), houses.length);
  houses.forEach((h, i) => {
    m.compose(new THREE.Vector3(h.x + h.fx * (h.w / 2 + 0.1), 1.8, h.z), new THREE.Quaternion(), new THREE.Vector3(0.3, 3.4, 2.4));
    dm.setMatrixAt(i, m);
    houseDoors.push({ id: i, door: new THREE.Vector3(h.x + h.fx * (h.w / 2 + 2.5), 0, h.z), fx: h.fx, rich: rnd() < 0.2, chestT: 0, fridgeT: 0 });
  });
  scene.add(dm);
  houses.forEach(h => colliders.push({ minX: h.x - h.w / 2, maxX: h.x + h.w / 2, minZ: h.z - h.d / 2, maxZ: h.z + h.d / 2 }));
  roofMesh = rm;
  scene.add(hm, rm);

  // Bäume: Stamm + Krone
  const tr = new THREE.InstancedMesh(boxGeo, new THREE.MeshLambertMaterial({ color: 0x7a5230 }), trees.length);
  const cr = new THREE.InstancedMesh(boxGeo, mats.crown, trees.length);
  trees.forEach(([x, z], i) => {
    m.compose(new THREE.Vector3(x, 1.7, z), new THREE.Quaternion(), new THREE.Vector3(1, 3, 1));
    tr.setMatrixAt(i, m);
    m.compose(new THREE.Vector3(x, 5, z), new THREE.Quaternion(), new THREE.Vector3(5, 4, 5));
    cr.setMatrixAt(i, m);
  });
  scene.add(tr, cr);

  // Trinkwasser-Quellen (Brunnen)
  for (const sp of springs) {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.8, 0.9, 12), new THREE.MeshLambertMaterial({ color: 0x9a9aa0 }));
    base.position.set(sp.x, 0.65, sp.z); scene.add(base);
    const water = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.1, 12), new THREE.MeshBasicMaterial({ color: 0x4aa8ff }));
    water.position.set(sp.x, 1.12, sp.z); scene.add(water);
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.8, 0.4), new THREE.MeshLambertMaterial({ color: 0x9a9aa0 }));
    pil.position.set(sp.x, 1.6, sp.z); scene.add(pil);
    colliders.push({ minX: sp.x - 1.7, maxX: sp.x + 1.7, minZ: sp.z - 1.7, maxZ: sp.z + 1.7 });
  }
  // Gefängnis-Zelle weit draußen
  const jm = new THREE.MeshLambertMaterial({ color: 0x777780 }), bm = new THREE.MeshLambertMaterial({ color: 0x222222 });
  const floor = new THREE.Mesh(new THREE.BoxGeometry(30, 0.3, 30), jm); floor.position.set(JAIL.x, 0.15, JAIL.z); scene.add(floor);
  for (const [w, d, x, z] of [[30, 1, 0, -15], [30, 1, 0, 15], [1, 30, -15, 0], [1, 30, 15, 0]]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, 6, d), jm); wall.position.set(JAIL.x + x, 3, JAIL.z + z); scene.add(wall);
  }
  for (let i = -12; i <= 12; i += 3) { const bar = new THREE.Mesh(new THREE.BoxGeometry(0.4, 6, 0.4), bm); bar.position.set(JAIL.x + i, 3, JAIL.z + 12); scene.add(bar); }
  return { size };
}

// Schiebt einen Kreis (Radius r) aus allen Gebäuden heraus. Gibt true bei Berührung.
export function resolve(pos, r) {
  let hit = false;
  const inside = interior.on;
  const push = c => {
    const cx = Math.max(c.minX, Math.min(pos.x, c.maxX));
    const cz = Math.max(c.minZ, Math.min(pos.z, c.maxZ));
    const dx = pos.x - cx, dz = pos.z - cz, d2 = dx * dx + dz * dz;
    if (d2 < r * r) {
      hit = true;
      if (d2 > 1e-6) { const d = Math.sqrt(d2); pos.x = cx + dx / d * r; pos.z = cz + dz / d * r; }
      else pos.x = c.minX - r;
    }
  };
  if (inside) { for (const c of interior.colliders) push(c); return hit; }
  for (const c of colliders) push(c);
  if (r > 1.5) for (const c of waterBoxes) push(c);
  pos.x = Math.max(-BOUND, Math.min(BOUND, pos.x));
  pos.z = Math.max(-BOUND, Math.min(BOUND, pos.z));
  return hit;
}
