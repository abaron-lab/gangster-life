import * as THREE from 'three';
import { mountains } from './world.js';

// Berge hinter dem Fluss (begehbar, runde Hügel) mit Gipfelfahne.
export const SUMMIT = new THREE.Vector3(40, 0, 285);
const DEFS = [
  { x: SUMMIT.x, z: SUMMIT.z, R: 110, H: 62 },
  { x: -130, z: 255, R: 90, H: 44 },
  { x: 185, z: 250, R: 85, H: 40 },
];
export const peakMats = { rock: new THREE.MeshLambertMaterial({ color: 0x7d8a6a, flatShading: true }), snow: new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }) };

export function buildMountains(scene) {
  for (const d of DEFS) {
    mountains.push(d);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(d.R, d.H, 16, 1), peakMats.rock);
    cone.position.set(d.x, d.H / 2, d.z); scene.add(cone);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(d.R * 0.3, d.H * 0.3, 16, 1), peakMats.snow);
    cap.position.set(d.x, d.H * 0.85 + 0.05, d.z); scene.add(cap);
  }
  SUMMIT.y = DEFS[0].H;
  const pole = new THREE.Mesh(new THREE.BoxGeometry(0.4, 9, 0.4), new THREE.MeshLambertMaterial({ color: 0x444444 }));
  pole.position.set(SUMMIT.x, SUMMIT.y + 4.5, SUMMIT.z); scene.add(pole);
  const flag = new THREE.Mesh(new THREE.BoxGeometry(4, 2.4, 0.2), new THREE.MeshLambertMaterial({ color: 0xe04040 }));
  flag.position.set(SUMMIT.x + 2.2, SUMMIT.y + 7.6, SUMMIT.z); scene.add(flag);
}
