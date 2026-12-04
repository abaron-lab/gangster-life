import * as THREE from 'three';
import { carDef, game, addWanted } from './state.js';
import { player } from './player.js';
import { resolve, heightAt } from './world.js';
import { setYaw, getYaw } from './camera.js';
import { registerAction, toast, showCarControls } from './ui.js';

const box = new THREE.BoxGeometry(1, 1, 1);
const cyl = new THREE.CylinderGeometry(0.6, 0.6, 0.5, 12);
const mat = c => new THREE.MeshLambertMaterial({ color: c });

// Auto aus Quadern: Karosserie, Kabine, 4 Räder, Scheinwerfer
export function makeCarMesh(color) {
  const g = new THREE.Group(); g.userData.color = color;
  const add = (geo, c, sx, sy, sz, x, y, z) => {
    const m = new THREE.Mesh(geo, mat(c)); m.scale.set(sx, sy, sz); m.position.set(x, y, z); g.add(m); return m;
  };
  add(box, color, 3, 1, 5, 0, 1, 0);
  add(box, 0xbfe3f5, 2.4, 0.9, 2.4, 0, 1.95, -0.2);
  for (const [x, z] of [[-1.5, 1.6], [1.5, 1.6], [-1.5, -1.6], [1.5, -1.6]]) {
    const w = add(cyl, 0x111111, 1, 1, 1, x, 0.6, z); w.rotation.z = Math.PI / 2;
  }
  add(box, 0xffffcc, 0.5, 0.4, 0.2, -1, 1.1, 2.5); add(box, 0xffffcc, 0.5, 0.4, 0.2, 1, 1.1, 2.5);
  return g;
}

export const car = { mesh: null, pos: new THREE.Vector3(), heading: 0, speed: 0, id: null };
let sceneRef;

export function spawnCar(id, x, z, h) {
  if (car.mesh) sceneRef.remove(car.mesh);
  car.id = id; car.mesh = makeCarMesh(carDef(id).color);
  car.pos.set(x, 0, z); car.heading = h; car.speed = 0;
  car.mesh.position.copy(car.pos); car.mesh.rotation.y = h;
  sceneRef.add(car.mesh);
}
export function initCar(scene) {
  sceneRef = scene;
  spawnCar(game.carId, 2, 26, 0);
  registerAction(() => {
    if (player.vehicle) return { label: 'Aussteigen', run: exitCar };
    if (!player.riding && player.pos.distanceTo(car.pos) < 7) return { label: 'Auto öffnen und einsteigen', run: enterCar };
  });
}
export function stealCar(id, x, z, h) {
  game.ownedCars.push(id); game.carId = id; addWanted(1);
  spawnCar(id, x, z, h); enterCar(); toast('Auto geklaut! Weg hier!');
}
function enterCar() {
  player.vehicle = car; player.figure.visible = false;
  setYaw(car.heading + Math.PI); showCarControls(true);
  toast('Einsteigen: ' + carDef(car.id).name);
}
function exitCar() {
  player.vehicle = null; player.figure.visible = true; car.speed = 0; showCarControls(false);
  const s = Math.sin(car.heading + Math.PI / 2), c = Math.cos(car.heading + Math.PI / 2);
  player.pos.set(car.pos.x + s * 3, 0, car.pos.z + c * 3);
  resolve(player.pos, 0.8);
}

export function updateCar(dt, inp) {
  if (!car.mesh) return;
  const def = carDef(car.id), max = def.max * (1 + 0.1 * game.upgrades.speed);
  if (player.vehicle) {
    const gas = inp.y;
    if (gas > 0.05) car.speed += def.acc * gas * dt;
    else if (gas < -0.05) car.speed -= def.acc * 1.5 * -gas * dt;
    else car.speed -= Math.sign(car.speed) * Math.min(Math.abs(car.speed), 8 * dt);
    car.speed = Math.max(-max * 0.4, Math.min(max, car.speed));
    const grip = Math.min(1, Math.abs(car.speed) / 6);
    car.heading -= inp.x * 1.8 * grip * Math.sign(car.speed || 1) * dt;
  } else car.speed *= 0.9;
  car.pos.x += Math.sin(car.heading) * car.speed * dt;
  car.pos.z += Math.cos(car.heading) * car.speed * dt;
  if (resolve(car.pos, 2.2)) car.speed *= -0.3; // Bums
  car.pos.y = heightAt(car.pos.x, car.pos.z);
  car.mesh.position.copy(car.pos); car.mesh.rotation.y = car.heading;
  if (player.vehicle) {
    player.pos.copy(car.pos);
    // Kamera sanft hinter das Auto ziehen
    let d = car.heading + Math.PI - getYaw();
    d = Math.atan2(Math.sin(d), Math.cos(d));
    setYaw(getYaw() + d * Math.min(1, dt * 2.5));
  }
}
