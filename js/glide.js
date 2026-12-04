import * as THREE from 'three';
import { player } from './player.js';
import { heightAt } from './world.js';
import { SUMMIT } from './mountains.js';
import { registerAction, toast, openPanel, closePanel, showCarControls } from './ui.js';
import { getYaw, setYaw } from './camera.js';

// Paraglider und Fallschirm: Start am Gipfel der großen Bergs.
const box = new THREE.BoxGeometry(1, 1, 1);
const gear = new THREE.Group(); gear.visible = false;
const wing = new THREE.Mesh(box, new THREE.MeshLambertMaterial({ color: 0xff8a00 })); wing.scale.set(9, 0.3, 3); wing.position.y = 6; gear.add(wing);
const chute = new THREE.Mesh(new THREE.SphereGeometry(4.5, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x4a90d9, side: THREE.DoubleSide })); chute.position.y = 5; gear.add(chute);
const lines = [];
for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
  const l = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: 0x222222 })); l.scale.set(0.06, 5, 0.06); l.position.set(x * 0.4, 3.2, z * 0.4); l.rotation.set(z * 0.18, 0, -x * 0.18); gear.add(l);
}
const f = { mode: null, heading: 0, vy: 0, speed: 0 }; // mode: 'para' | 'fall' | 'chute'

export function initGlide(scene) {
  scene.add(gear);
  registerAction(() => {
    if (player.riding === 'glide') return f.mode === 'fall' ? { label: 'Schirm öffnen', run: openChute } : null;
    if (player.riding || player.vehicle) return null;
    if (Math.hypot(player.pos.x - SUMMIT.x, player.pos.z - SUMMIT.z) < 14 && player.pos.y > SUMMIT.y - 10)
      return { label: 'Gipfel: Fliegen', run() { openPanel('Vom Gipfel starten', () => [
        { label: '🪂 Paraglider', sub: 'Gleiten und lenken. Gas = schneller, Bremse = langsamer.', run() { launch('para'); } },
        { label: '🪂 Fallschirm', sub: 'Erst freier Fall, dann Schirm öffnen!', run() { launch('fall'); } }]); } };
  });
}
function launch(mode) {
  closePanel(); f.mode = mode; f.heading = player.figure.rotation.y; f.vy = 0; f.speed = mode === 'para' ? 16 : 6;
  player.riding = 'glide'; player.pos.y += 2; gear.visible = mode === 'para'; chute.visible = false; wing.visible = true; showCarControls(true);
  setYaw(f.heading + Math.PI);
  toast(mode === 'para' ? 'Los geht\'s! Lenke mit den Pfeilen.' : 'Freier Fall! Schirm öffnen nicht vergessen!', 3);
}
function openChute() { f.mode = 'chute'; gear.visible = true; wing.visible = false; chute.visible = true; toast('Schirm offen!'); }
function land() {
  player.riding = null; f.mode = null; gear.visible = false; showCarControls(false);
  player.pos.y = heightAt(player.pos.x, player.pos.z); player.figure.rotation.x = 0; toast('Sicher gelandet! 🎉');
}

export function updateGlide(dt, inp) {
  if (player.riding !== 'glide') return;
  const ground = heightAt(player.pos.x, player.pos.z), alt = player.pos.y - ground;
  if (f.mode === 'fall') {
    f.vy = Math.min(32, f.vy + 20 * dt); f.heading -= inp.x * 1.5 * dt;
    if (alt < 30) openChute(); // Sicherheitsautomatik
  } else if (f.mode === 'chute') {
    f.vy += (5 - f.vy) * Math.min(1, dt * 3); f.heading -= inp.x * 1.2 * dt;
    f.speed += ((inp.y > 0.1 ? 11 : inp.y < -0.1 ? 3 : 7) - f.speed) * Math.min(1, dt * 2);
  } else { // Paraglider
    f.heading -= inp.x * 1.1 * dt;
    const tv = inp.y > 0.1 ? 7 : inp.y < -0.1 ? 2.2 : 3.2, ts = inp.y > 0.1 ? 24 : inp.y < -0.1 ? 10 : 16;
    f.vy += (tv - f.vy) * Math.min(1, dt * 2); f.speed += (ts - f.speed) * Math.min(1, dt * 2);
  }
  const hs = f.mode === 'fall' ? 6 : f.speed;
  player.pos.x += Math.sin(f.heading) * hs * dt; player.pos.z += Math.cos(f.heading) * hs * dt; player.pos.y -= f.vy * dt;
  player.pos.x = Math.max(-315, Math.min(315, player.pos.x)); player.pos.z = Math.max(-315, Math.min(315, player.pos.z));
  if (player.pos.y <= heightAt(player.pos.x, player.pos.z) + 0.1) return land();
  player.figure.position.copy(player.pos); player.figure.rotation.y = f.heading; player.figure.rotation.x = f.mode === 'fall' ? 1.2 : 0;
  gear.position.copy(player.pos); gear.rotation.y = f.heading;
  let d = f.heading + Math.PI - getYaw(); d = Math.atan2(Math.sin(d), Math.cos(d)); setYaw(getYaw() + d * Math.min(1, dt * 1.5));
}
