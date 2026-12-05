import * as THREE from 'three';
import { makeFigure, animateFigure } from './figure.js';
import { makeCarMesh } from './car.js';
import { resolve } from './world.js';
import { player } from './player.js';
import { damagePlayer } from './life.js';
import { toast } from './ui.js';
import { NPC } from './config.js';
import { interior } from './interior-state.js';

// NPCs: Passanten (gut oder böse) und Verkehr auf dem Straßenraster.
export const peds = [], traffic = [];
const ROADS = [-100, -50, 0, 50, 100];
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
let sceneRef;

function spawnPed(evil) {
  const f = makeFigure(evil ? 0xb02020 : pick([0x3b82f6, 0x6abf4b, 0xf0a030, 0xb58fd6, 0xeeeeee]),
    evil ? 0x222222 : 0x2b3a67, pick([0xffd9a0, 0xe0ac69, 0x8d5524]));
  const p = { kind: 'ped', evil, figure: f, pos: new THREE.Vector3(), target: new THREE.Vector3(), hp: 3, ko: 0, hitCd: 0, calm: rand(10, 30), provoked: 0, chasing: false, chaseT: 0 };
  const c = pick(ROADS);
  p.pos.set(Math.random() < .5 ? c + pick([-7, 7]) : rand(-100, 100), 0, rand(-100, 100));
  if (Math.random() < .5) { p.pos.set(rand(-100, 100), 0, c + pick([-7, 7])); }
  p.target.copy(p.pos); f.position.copy(p.pos); sceneRef.add(f); peds.push(p);
}
function newTarget(p) {
  const c = pick(ROADS);
  if (Math.random() < .5) p.target.set(c + pick([-7, 7]), 0, rand(-100, 100));
  else p.target.set(rand(-100, 100), 0, c + pick([-7, 7]));
}
const LANE = 2.5;
function laneOf(c, h) { // Rechtsverkehr
  const h2 = Math.round(h / (Math.PI / 2));
  return h2 === 0 ? [c - LANE, 'x'] : h2 === 2 || h2 === -2 ? [c + LANE, 'x'] : h2 === 1 ? [c + LANE, 'z'] : [c - LANE, 'z'];
}
function placeTraffic(t) {
  const line = pick(ROADS), h = pick([0, Math.PI, Math.PI / 2, -Math.PI / 2]);
  const [lane, axis] = laneOf(line, h), along = rand(-95, 95);
  t.line = line; t.heading = h; t.speed = 0;
  if (axis === 'x') t.pos.set(lane, 0, along); else t.pos.set(along, 0, lane);
  t.mesh.position.copy(t.pos); t.mesh.rotation.y = h;
}
function spawnTraffic() {
  const colors = [0x4a90d9, 0xd94a4a, 0xf0f0f0, 0x6abf4b, 0xe3a72f, 0x9b59b6];
  const mesh = makeCarMesh(pick(colors));
  const driver = makeFigure(0x888888); driver.scale.setScalar(0.55); driver.position.set(-0.6, 0.25, 0.3);
  driver.userData.armL.visible = driver.userData.armR.visible = false; mesh.add(driver);
  const t = { kind: 'car', mesh, driver, heading: 0, line: 0, speed: 0, maxSpeed: rand(10, 16), pos: new THREE.Vector3(), ko: 0, stolen: false, respawn: 0, color: mesh.userData.color };
  placeTraffic(t);
  sceneRef.add(mesh); traffic.push(t);
}

export function initNPC(scene) {
  sceneRef = scene;
  for (let i = 0; i < 12; i++) spawnPed(i % NPC.EVIL_EVERY === 0);
  for (let i = 0; i < 7; i++) spawnTraffic();
}

function updatePed(p, dt) {
  if (p.ko > 0) { p.ko -= dt; if (p.ko <= 0) { p.hp = 3; p.figure.rotation.x = 0; p.figure.position.y = 0; } p.chasing = false; return; }
  p.hitCd -= dt; p.calm -= dt; p.provoked -= dt;
  const toP = player.pos.clone().sub(p.pos); toP.y = 0; const dist = toP.length();
  let goal = p.target, speed = 4;
  if (p.evil) {
    const range = p.provoked > 0 ? NPC.PROVOKED_RANGE : NPC.AGGRO_RANGE;
    const may = !player.vehicle && !interior.on && p.calm <= 0;
    if (!p.chasing && may && dist < range && peds.filter(q => q.chasing).length < NPC.MAX_ATTACKERS) { p.chasing = true; p.chaseT = 0; }
    if (p.chasing && (!may || (p.chaseT += dt) > NPC.CHASE_MAX_TIME)) { p.chasing = false; p.calm = NPC.COOLDOWN; }
    if (p.chasing) { goal = player.pos; speed = NPC.CHASE_SPEED; }
  }
  const d = goal.clone().sub(p.pos); d.y = 0; const len = d.length();
  if (len < 1.5 && goal === p.target) newTarget(p);
  else if (len > .1) {
    d.divideScalar(len);
    if (p.evil && goal === player.pos && len < 2) {
      speed = 0;
      if (p.hitCd <= 0) { p.hitCd = NPC.HIT_INTERVAL; damagePlayer(NPC.DAMAGE); toast('Autsch! Ein Rowdy schlägt dich!', 1.2); p.chasing = false; p.calm = NPC.COOLDOWN; }
    }
    p.pos.addScaledVector(d, speed * dt);
    if (resolve(p.pos, 0.8)) newTarget(p);
    p.figure.rotation.y = Math.atan2(d.x, d.z);
    animateFigure(p.figure, dt, speed ? 1 : 0);
  }
  p.figure.position.set(p.pos.x, 0, p.pos.z);
}

function updateCarNpc(t, dt) {
  if (t.ko > 0 || t.stolen) return;
  const f = new THREE.Vector3(Math.sin(t.heading), 0, Math.cos(t.heading));
  // Bremsen, wenn jemand vor dem Auto steht
  let block = false;
  const check = o => { const r = o.clone().sub(t.pos); const a = r.dot(f), s = Math.abs(r.x * f.z - r.z * f.x); if (a > 0 && a < 9 && s < 2.6) block = true; };
  check(player.pos);
  for (const o of traffic) if (o !== t && !o.stolen) check(o.pos);
  t.speed += ((block ? 0 : t.maxSpeed) - t.speed) * Math.min(1, dt * (block ? 4 : 1));
  const before = t.pos.clone();
  t.pos.addScaledVector(f, t.speed * dt);
  // Kreuzung erreicht?
  const axis = Math.abs(f.x) > .5 ? 'x' : 'z', sign = axis === 'x' ? Math.sign(f.x) : Math.sign(f.z);
  for (const c of ROADS) {
    if ((before[axis] - c) * sign < 0 && (t.pos[axis] - c) * sign >= 0) {
      const here = Math.abs(t.line) === 100 && Math.abs(c) === 100;
      if (Math.random() < 0.5 || here) {
        const h = t.heading + pick([Math.PI / 2, -Math.PI / 2]);
        const newAxis = Math.abs(Math.sin(h)) > .5 ? 'x' : 'z';
        const step = newAxis === 'x' ? Math.sign(Math.sin(h)) : Math.sign(Math.cos(h));
        if (Math.abs(c + step * 10) > 105) continue; // nicht aus der Stadt hinaus
        const center = nearestRoad(t.pos[axis === 'x' ? 'z' : 'x']); // Straße, auf der wir bisher fuhren
        const lane = laneOf(center, h)[0];
        t.heading = h; t.line = c;
        if (newAxis === 'x') { t.pos.x = c; t.pos.z = lane; } else { t.pos.z = c; t.pos.x = lane; }
      }
      break;
    }
  }
  // am Stadtrand wenden
  if (Math.abs(t.pos.x) > 108 || Math.abs(t.pos.z) > 108) t.heading += Math.PI;
  if (resolve(t.pos, 2.2)) t.heading += Math.PI;
  // Spieler zu Fuß angefahren
  if (!player.vehicle && t.speed > 4 && t.pos.distanceTo(player.pos) < 2.6) { damagePlayer(15); toast('Aua! Ein Auto hat dich erwischt!', 1.2); player.pos.addScaledVector(f, 4); }
}
const nearestRoad = v => ROADS.reduce((a, b) => Math.abs(b - v) < Math.abs(a - v) ? b : a);

export function updateNPC(dt) {
  for (const p of peds) updatePed(p, dt);
  for (const t of traffic) {
    if (t.stolen) {
      if ((t.respawn -= dt) <= 0) { // neues Auto taucht auf
        t.stolen = false; t.ko = 0; t.hp = 3; t.driver.visible = true; t.mesh.visible = true; placeTraffic(t);
      }
      continue;
    }
    updateCarNpc(t, dt);
    t.mesh.position.lerp(t.pos, Math.min(1, dt * 8));
    let d = t.heading - t.mesh.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
    t.mesh.rotation.y += d * Math.min(1, dt * 8);
  }
}
