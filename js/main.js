import * as THREE from 'three';
import { buildWorld } from './world.js';
import { pollInput } from './input.js';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 500);

scene.add(new THREE.HemisphereLight(0xffffff, 0x556655, 1.2));
const sun = new THREE.DirectionalLight(0xffffff, 1.5);
sun.position.set(10, 20, 5);
scene.add(sun);

buildWorld(scene);

const cube = new THREE.Mesh(
  new THREE.BoxGeometry(2, 2, 2),
  new THREE.MeshLambertMaterial({ color: 0xe04040 })
);
cube.position.set(0, 1.2, 5);
cube.scale.setScalar(0.8);
scene.add(cube);

function resize() {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);

// Kamera hinter dem Spieler (der Würfel ist bis Schritt 4 der Platzhalter)
let yaw = 0, pitch = 0.4;
const SPEED = 12, DIST = 12;
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  const inp = pollInput();
  yaw -= inp.lookX * 0.005;
  pitch = Math.max(0.1, Math.min(1.3, pitch + inp.lookY * 0.005));
  // Laufrichtung relativ zur Kamera
  const dx = inp.x, dz = -inp.y;
  const len = Math.hypot(dx, dz);
  if (len > 0.05) {
    const m = Math.min(len, 1);
    const sx = Math.cos(yaw) * dx + Math.sin(yaw) * dz;
    const sz = -Math.sin(yaw) * dx + Math.cos(yaw) * dz;
    cube.position.x += (sx / len) * m * SPEED * dt;
    cube.position.z += (sz / len) * m * SPEED * dt;
    cube.rotation.y = Math.atan2(sx, sz);
  }
  const p = cube.position;
  camera.position.set(
    p.x + Math.sin(yaw) * Math.cos(pitch) * DIST,
    p.y + Math.sin(pitch) * DIST,
    p.z + Math.cos(yaw) * Math.cos(pitch) * DIST);
  camera.lookAt(p.x, p.y + 1, p.z);
  renderer.render(scene, camera);
});
