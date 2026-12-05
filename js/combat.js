import * as THREE from 'three';
import { game, addWanted } from './state.js';
import { player } from './player.js';
import { peds, traffic } from './npc.js';
import { toast } from './ui.js';
import { setKO } from './figure.js';
import { addLoot } from './places.js';
import { stealCar } from './car.js';
import { registerAction } from './ui.js';
import { interior } from './interior-state.js';

// Kämpfen: Tippen/Klicken auf eine Figur. Ohne Treffer: Auto-Zielen auf den nächsten Gegner.
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let cd = 0, tracer, sceneRef;
const GUNS = { gewehr: { dmg: 3, cd: 0.45 }, pistole: { dmg: 2, cd: 0.3 } };

export function initCombat(scene) {
  sceneRef = scene;
  tracer = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 1), new THREE.MeshBasicMaterial({ color: 0xffee66 }));
  tracer.visible = false; scene.add(tracer);
  for (const p of peds) p.figure.traverse(o => o.userData.owner = p);
  for (const t of traffic) t.mesh.traverse(o => o.userData.owner = t);
  registerAction(() => {
    if (player.vehicle || player.riding) return null;
    for (const t of traffic) if (t.ko > 1e8 && !t.stolen && t.pos.distanceTo(player.pos) < 6) return { label: 'Auto klauen', run() {
      t.stolen = true; t.respawn = 25; t.mesh.visible = false;
      stealCar('stolen:' + t.color.toString(16).padStart(6, '0'), t.pos.x, t.pos.z, t.heading);
    } };
  });
}
const bestGun = () => game.weapons.includes('gewehr') ? 'gewehr' : game.weapons.includes('pistole') ? 'pistole' : null;
const alive = o => o.ko <= 0 && !o.stolen;
const posOf = o => o.pos;

function nearestEnemy(range) {
  let best = null, bd = range;
  for (const o of [...peds, ...traffic]) {
    if (!alive(o)) continue;
    const d = posOf(o).distanceTo(player.pos);
    if (d < bd) { bd = d; best = o; }
  }
  return best;
}
function knockOut(o) {
  o.ko = 8;
  if (o.kind === 'ped') { setKO(o.figure, true); if (o.evil) { const g = addLoot(15 + Math.random() * 25); if (g) toast(`K.O.! Du findest ${Math.floor(g)} Euro.`, 1.5); else toast('K.O.!', 1); } else toast('K.O.!', 1); }
  else { o.ko = 1e9; o.speed = 0; o.driver.visible = false; toast('Fahrer K.O.! Du kannst das Auto klauen.', 3); }
}
function hit(o, dmg) {
  o.hp = (o.hp ?? 3) - dmg; o.hitFlash = 0.2; o.provoked = 15; if (o.kind === 'ped') o.calm = 0;
  if (o.hp <= 0) { if (o.kind === 'car' || !o.evil) addWanted(1); knockOut(o); }
}
function attack(target) {
  const gun = bestGun(), range = gun ? 45 : 4.5;
  if (!target || !alive(target)) target = nearestEnemy(range);
  const dir = new THREE.Vector3();
  if (target) {
    dir.copy(posOf(target)).sub(player.pos); dir.y = 0;
    if (dir.length() > range) { toast(gun ? 'Zu weit weg!' : 'Zu weit weg! Geh näher ran oder besorge eine Waffe.', 1.2); return; }
    player.figure.rotation.y = Math.atan2(dir.x, dir.z);
  }
  player.attackT = 0.25; cd = gun ? GUNS[gun].cd : 0.4;
  if (gun) { // Schuss-Strahl
    const from = player.pos.clone(); from.y = 2.6;
    const to = target ? posOf(target).clone() : from.clone().add(new THREE.Vector3(Math.sin(player.figure.rotation.y), 0, Math.cos(player.figure.rotation.y)).multiplyScalar(30));
    to.y = target ? 2.2 : 2.6;
    tracer.position.copy(from).lerp(to, .5); tracer.scale.z = from.distanceTo(to); tracer.lookAt(to); tracer.visible = true; tracer.userData.t = 0.08;
    addWanted(0); game.wanted = Math.max(game.wanted, 1); game.crimeAgo = 0; // Schüsse fallen auf
  }
  if (target) hit(target, gun ? GUNS[gun].dmg : 1);
}

export function updateCombat(dt, inp, camera) {
  cd -= dt;
  if (tracer.userData.t > 0 && (tracer.userData.t -= dt) <= 0) tracer.visible = false;
  for (const o of [...peds, ...traffic]) if (o.hitFlash > 0) o.hitFlash -= dt;
  if (!inp.taps.length || interior.on) return;
  const tap = inp.taps[inp.taps.length - 1];
  if (cd > 0 || player.vehicle || player.riding || game.jailT > 0) return;
  ndc.set(tap.x / innerWidth * 2 - 1, -(tap.y / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const objs = [...peds.map(p => p.figure), ...traffic.map(t => t.mesh)];
  const hits = ray.intersectObjects(objs, true);
  let target = null;
  if (hits.length) { let o = hits[0].object; while (o && !o.userData.owner) o = o.parent; target = o && o.userData.owner; }
  attack(target);
}
