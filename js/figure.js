import * as THREE from 'three';

// Roblox-Figur aus Quadern. Wird für Spieler und NPCs benutzt.
const box = new THREE.BoxGeometry(1, 1, 1);
const part = (w, h, d, color, x, y, z) => {
  const m = new THREE.Mesh(box, new THREE.MeshLambertMaterial({ color }));
  m.scale.set(w, h, d); m.position.set(x, y, z); return m;
};
export function makeFigure(shirt = 0x3b82f6, pants = 0x2b3a67, skin = 0xffd9a0) {
  const g = new THREE.Group();
  g.add(part(1.2, 1.3, 0.6, shirt, 0, 2.15, 0));      // Körper
  g.add(part(0.9, 0.9, 0.9, skin, 0, 3.2, 0));         // Kopf
  const mk = (w, h, d, c, x, y, z) => { // Glieder drehen um die Schulter/Hüfte
    const p = new THREE.Group(); p.position.set(x, y, z);
    const m = part(w, h, d, c, 0, -h / 2, 0); p.add(m); g.add(p); return p;
  };
  g.userData.armL = mk(0.5, 1.3, 0.5, skin, -0.85, 2.8, 0);
  g.userData.armR = mk(0.5, 1.3, 0.5, skin, 0.85, 2.8, 0);
  g.userData.legL = mk(0.55, 1.5, 0.55, pants, -0.3, 1.5, 0);
  g.userData.legR = mk(0.55, 1.5, 0.55, pants, 0.3, 1.5, 0);
  g.userData.t = 0;
  return g;
}
// speed: 0 = stehen, 1 = laufen
export function animateFigure(g, dt, speed) {
  const u = g.userData;
  u.t += dt * 10 * speed;
  const s = Math.sin(u.t) * 0.8 * speed;
  u.armL.rotation.x = s; u.armR.rotation.x = -s;
  u.legL.rotation.x = -s; u.legR.rotation.x = s;
}
// K.O.: Figur liegt auf dem Rücken
export function setKO(g, ko) {
  g.rotation.x = ko ? -Math.PI / 2 : 0;
  g.position.y = ko ? 0.6 : 0;
}
