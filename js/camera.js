import * as THREE from 'three';
// Kamera hinter dem Ziel; Wischen/Maus dreht um das Ziel.
let yaw = 0, pitch = 0.4;
export const getYaw = () => yaw;
export function setYaw(y) { yaw = y; }
export function updateCamera(camera, target, inp, dist = 12) {
  yaw -= inp.lookX * 0.005;
  pitch = Math.max(0.1, Math.min(1.3, pitch + inp.lookY * 0.005));
  camera.position.set(
    target.x + Math.sin(yaw) * Math.cos(pitch) * dist,
    target.y + 1 + Math.sin(pitch) * dist,
    target.z + Math.cos(yaw) * Math.cos(pitch) * dist);
  camera.lookAt(target.x, target.y + 2, target.z);
}
