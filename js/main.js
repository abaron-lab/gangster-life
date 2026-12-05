import * as THREE from 'three';
import { buildWorld } from './world.js';
import { pollInput } from './input.js';
import { player, initPlayer, updatePlayer } from './player.js';
import { updateCamera } from './camera.js';
import { initCar, updateCar } from './car.js';
import { updateUI } from './ui.js';
import { initPlaces, tickPlaces } from './places.js';
import { tickFps } from './menu.js';
import { interior } from './interior-state.js';
import { game } from './state.js';
import { loadGame } from './save.js';
import { updateLife } from './life.js';
import { initNPC, updateNPC } from './npc.js';
import { initPolice, updatePolice } from './police.js';
import { tickShops } from './shop.js';
import { initNeeds, updateNeeds } from './needs.js';
import { updateDayNight } from './daynight.js';
import { buildRiver, updateRiver } from './river.js';
import { initGondola, updateGondola } from './gondola.js';
import { initBoat, updateBoat } from './boat.js';
import { buildMountains } from './mountains.js';
import { initGlide, updateGlide } from './glide.js';
import { initSeasons, updateSeasons } from './seasons.js';
import { initHouses, clampCameraInside } from './house.js';
import { initCombat, updateCombat } from './combat.js';
window.__game = game; // zum Testen
loadGame();

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 900);

const hemi = new THREE.HemisphereLight(0xffffff, 0x556655, 1.2);
scene.add(hemi);
scene.fog = new THREE.Fog(0x87ceeb, 200, 560);
const sun = new THREE.DirectionalLight(0xffffff, 1.5);
sun.position.set(10, 20, 5);
scene.add(sun);

buildWorld(scene);
buildRiver(scene);
buildMountains(scene);

initPlayer(scene);
initPlaces();
initCar(scene);
initNPC(scene);
initPolice(scene);
initNeeds();
initGondola(scene);
initBoat(scene);
initGlide(scene);
initSeasons(scene);
initCombat(scene);
initHouses(scene);

function resize() {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  const inp = pollInput();
  updatePlayer(dt, inp, updateNeeds(dt) * updateRiver(dt));
  updateCar(dt, inp);
  updateGondola(dt);
  updateBoat(dt, inp);
  updateGlide(dt, inp);
  updateNPC(dt);
  updatePolice(dt);
  updateCombat(dt, inp, camera);
  updateCamera(camera, player.pos, inp, (player.vehicle || player.riding) ? 16 : interior.on ? 7 : 12);
  clampCameraInside(camera);
  updateDayNight(dt, scene, hemi, sun);
  updateSeasons(dt);
  updateLife(dt);
  tickFps();
  tickPlaces(dt);
  tickShops(dt);
  updateUI(dt);
  renderer.render(scene, camera);
});
