import * as THREE from 'three';

// Kleinstadt aus Blöcken: Straßen im Raster, Häuser, Bäume, Boden.
const BLOCK = 40;   // Größe eines Häuserblocks
const ROAD = 10;    // Straßenbreite
const N = 4;        // 4 x 4 Blöcke
const STEP = BLOCK + ROAD;

export const colliders = [];
export const BOUND = 180;

let seed = 12345;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

export function buildWorld(scene) {
  const size = N * STEP + ROAD;
  const half = size / 2;

  // Wiese
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshLambertMaterial({ color: 0x6fbf5f }));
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
          if (rnd() < 0.2) { trees.push([px, pz]); continue; }
          const w = 10 + rnd() * 6, d = 10 + rnd() * 6, h = 5 + rnd() * 14;
          houses.push({ x: px, z: pz, w, d, h });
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
  houses.forEach(h => colliders.push({ minX: h.x - h.w / 2, maxX: h.x + h.w / 2, minZ: h.z - h.d / 2, maxZ: h.z + h.d / 2 }));
  scene.add(hm, rm);

  // Bäume: Stamm + Krone
  const tr = new THREE.InstancedMesh(boxGeo, new THREE.MeshLambertMaterial({ color: 0x7a5230 }), trees.length);
  const cr = new THREE.InstancedMesh(boxGeo, new THREE.MeshLambertMaterial({ color: 0x2f8f3f }), trees.length);
  trees.forEach(([x, z], i) => {
    m.compose(new THREE.Vector3(x, 1.7, z), new THREE.Quaternion(), new THREE.Vector3(1, 3, 1));
    tr.setMatrixAt(i, m);
    m.compose(new THREE.Vector3(x, 5, z), new THREE.Quaternion(), new THREE.Vector3(5, 4, 5));
    cr.setMatrixAt(i, m);
  });
  scene.add(tr, cr);

  return { size };
}

// Schiebt einen Kreis (Radius r) aus allen Gebäuden heraus. Gibt true bei Berührung.
export function resolve(pos, r) {
  let hit = false;
  for (const c of colliders) {
    const cx = Math.max(c.minX, Math.min(pos.x, c.maxX));
    const cz = Math.max(c.minZ, Math.min(pos.z, c.maxZ));
    const dx = pos.x - cx, dz = pos.z - cz, d2 = dx * dx + dz * dz;
    if (d2 < r * r) {
      hit = true;
      if (d2 > 1e-6) { const d = Math.sqrt(d2); pos.x = cx + dx / d * r; pos.z = cz + dz / d * r; }
      else pos.x = c.minX - r;
    }
  }
  pos.x = Math.max(-BOUND, Math.min(BOUND, pos.x));
  pos.z = Math.max(-BOUND, Math.min(BOUND, pos.z));
  return hit;
}
