import * as THREE from 'three';
import { game } from './state.js';
import { player } from './player.js';
import { car } from './car.js';
import { resolve, specials, JAIL } from './world.js';
import { makeCarMesh } from './car.js';
import { toast } from './ui.js';
import { saveGame } from './save.js';
import { interior } from './interior-state.js';
import { forceOutside } from './house.js';

// Polizei: Fahndungslevel (Sterne), Streifenwagen jagen, Festnahme, Gefängnis.
const cops = [];
let sceneRef, arrestT = 0, wantedT = 0, noWantedT = 0, blink = 0;
const ROADS = [-100, -50, 0, 50, 100];
const lightA = new THREE.MeshBasicMaterial({ color: 0xff2020 }), lightB = new THREE.MeshBasicMaterial({ color: 0x2060ff });
const box = new THREE.BoxGeometry(1, 1, 1);

const jail = document.createElement('div');
jail.className = 'ui';
jail.style.cssText = 'position:fixed;left:50%;top:30%;transform:translateX(-50%);background:rgba(0,0,0,.75);color:#fff;font:bold 24px system-ui;padding:16px 22px;border-radius:16px;display:none;text-align:center;z-index:15';
document.body.appendChild(jail);

function makeCop() {
  const m = makeCarMesh(0x2850c8);
  const stripe = new THREE.Mesh(box, new THREE.MeshLambertMaterial({ color: 0xffffff })); stripe.scale.set(3.05, 0.3, 2); stripe.position.set(0, 1.05, 0); m.add(stripe);
  const l1 = new THREE.Mesh(box, lightA), l2 = new THREE.Mesh(box, lightB);
  l1.scale.set(0.6, 0.35, 0.5); l2.scale.copy(l1.scale); l1.position.set(-0.5, 2.55, -0.2); l2.position.set(0.5, 2.55, -0.2);
  m.add(l1, l2);
  const c = { mesh: m, pos: new THREE.Vector3(), heading: 0, speed: 0, avoid: 0, leave: 0 };
  const a = Math.random() * Math.PI * 2, d = 70 + Math.random() * 20;
  c.pos.set(player.pos.x + Math.sin(a) * d, 0, player.pos.z + Math.cos(a) * d);
  const r = ROADS.reduce((x, y) => Math.abs(y - c.pos.x) < Math.abs(x - c.pos.x) ? y : x); c.pos.x = r + 2.5;
  c.pos.x = Math.max(-100, Math.min(100, c.pos.x)); c.pos.z = Math.max(-100, Math.min(100, c.pos.z));
  m.position.copy(c.pos); sceneRef.add(m); cops.push(c);
}
export function initPolice(scene) { sceneRef = scene; }

function arrest() {
  forceOutside(); game.weapons = []; game.jailT = 20 + 10 * game.wanted; game.wanted = 0;
  player.vehicle = null; player.riding = null; player.figure.visible = true; car.speed = 0; arrestT = 0;
  player.pos.set(JAIL.x, 0, JAIL.z); player.figure.position.copy(player.pos);
  for (const c of cops) sceneRef.remove(c.mesh); cops.length = 0;
  toast('Festgenommen! Waffen weg.', 3); saveGame();
}
function release() {
  const h = specials.find(s => s.id === 'home').door;
  player.pos.set(h.x, 0, h.z); jail.style.display = 'none'; toast('Du bist frei. Bau keinen Mist mehr!', 3);
}
jail.addEventListener('click', () => { if (game.jailT > 0) game.jailT = 0; });

export function updatePolice(dt) {
  if (game.jailT > 0) {
    game.jailT -= dt; jail.style.display = 'block';
    jail.innerHTML = `🔒 Gefängnis: noch ${Math.ceil(game.jailT)} s<br><small>Tippen = Zeit vorspulen</small>`;
    if (game.jailT <= 0) release();
    return;
  }
  game.crimeAgo += dt;
  const sight = game.mask ? 12 : 45;
  // Fahndung: Polizei erzeugen oder abziehen
  const want = Math.min(4, game.wanted);
  if (game.wanted > 0) { noWantedT = 0; while (cops.length < want) makeCop(); }
  else if (cops.length && (noWantedT += dt) > 3) { for (const c of cops) sceneRef.remove(c.mesh); cops.length = 0; }
  let seen = false, close = false;
  blink += dt;
  for (const c of cops) {
    if (interior.on) { c.speed = 0; continue; } // drinnen sicher versteckt
    const d = player.pos.clone().sub(c.pos); d.y = 0; const dist = d.length();
    if (dist < sight) seen = true;
    const chase = game.crimeAgo < 15 || dist < sight;
    let target = chase ? Math.atan2(d.x, d.z) : c.heading;
    if (c.avoid > 0) { c.avoid -= dt; target += 1.2; }
    let dh = target - c.heading; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    c.heading += Math.max(-2.4 * dt, Math.min(2.4 * dt, dh));
    const maxS = chase ? 26 : 0;
    c.speed += (maxS - c.speed) * Math.min(1, dt * 1.5);
    if (dist < 5) c.speed *= 0.9;
    c.pos.x += Math.sin(c.heading) * c.speed * dt; c.pos.z += Math.cos(c.heading) * c.speed * dt;
    if (resolve(c.pos, 2.2)) { c.speed *= 0.5; c.avoid = 0.8; }
    c.mesh.position.copy(c.pos); c.mesh.rotation.y = c.heading;
    c.mesh.children[c.mesh.children.length - 2].material = Math.floor(blink * 4) % 2 ? lightA : lightB;
    c.mesh.children[c.mesh.children.length - 1].material = Math.floor(blink * 4) % 2 ? lightB : lightA;
    const slow = !player.vehicle || Math.abs(car.speed) < 6;
    if (dist < 4.5 && slow) close = true;
    else if (dist < 3.5 && player.vehicle) { car.speed *= 0.7; } // Rammen
  }
  arrestT = close ? arrestT + dt : Math.max(0, arrestT - dt * 2);
  if (close && arrestT > 0.3) toast('Polizei! Lauf weg!', 0.5);
  if (arrestT > 1.8) return arrest();
  // Fahndungslevel sinkt, wenn man unentdeckt ist
  if (game.wanted > 0 && game.crimeAgo > 12 && !seen) {
    wantedT += dt;
    if (wantedT > (game.mask ? 6 : 14)) { wantedT = 0; game.wanted--; if (game.wanted === 0) toast('Die Polizei hat aufgegeben.', 2.5); }
  } else wantedT = 0;
}
