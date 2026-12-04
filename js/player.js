import * as THREE from 'three';
import { makeFigure, animateFigure } from './figure.js';
import { resolve, heightAt } from './world.js';
import { getYaw } from './camera.js';
import { game } from './state.js';

export const player = { figure: makeFigure(), pos: new THREE.Vector3(0, 0, 5), speed: 12, vehicle: null, riding: null, attackT: 0 };
player.figure.position.copy(player.pos);

export function applyOutfit() { player.figure.children[0].material.color.setHex(game.shirt); }
export function initPlayer(scene) { scene.add(player.figure); applyOutfit(); }

export function updatePlayer(dt, inp, slow = 1) {
  if (player.vehicle || player.riding || game.jailT > 0) return;
  const yaw = getYaw();
  const dx = inp.x, dz = -inp.y, len = Math.hypot(dx, dz);
  let moving = 0;
  if (len > 0.05) {
    const m = Math.min(len, 1);
    const sx = Math.cos(yaw) * dx + Math.sin(yaw) * dz;
    const sz = -Math.sin(yaw) * dx + Math.cos(yaw) * dz;
    player.pos.x += sx / len * m * player.speed * slow * dt;
    player.pos.z += sz / len * m * player.speed * slow * dt;
    resolve(player.pos, 0.8);
    const target = Math.atan2(sx, sz);
    let d = target - player.figure.rotation.y;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    player.figure.rotation.y += d * Math.min(1, dt * 14);
    moving = m;
  }
  player.pos.y = heightAt(player.pos.x, player.pos.z);
  player.figure.position.copy(player.pos);
  animateFigure(player.figure, dt, moving);
  if (player.attackT > 0) { player.attackT -= dt; player.figure.userData.armR.rotation.x = -1.6; }
}
export const busy = () => !!(player.vehicle || player.riding);
