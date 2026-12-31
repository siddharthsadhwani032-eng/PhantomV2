import * as THREE from 'three';
import RAPIER from 'rapier';
import { settings, initMenu } from '../ui/menu.js';
import { startAudio, setVolume, click } from '../audio/audio.js';
import { buildHouse } from '../environment/house.js';
import { createPlayer } from '../player/player.js';
import { createGame } from '../equipment/tools.js';
import { createJournal } from '../journal/journal.js';

await RAPIER.init();
const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
const scene = new THREE.Scene();
scene.background = new THREE.Color('#05070c');
scene.fog = new THREE.FogExp2('#05070c', 0.07);
const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.05, 60);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);

const house = buildHouse(scene, world);
const player = createPlayer(camera, world);

const torch = new THREE.SpotLight('#fff1d6', 30, 14, 0.45, 0.6, 1.8);
torch.position.set(0.2, -0.2, 0);
torch.target.position.set(0, 0, -5);
torch.shadow.bias = -0.0005;
camera.add(torch, torch.target);
scene.add(camera);
let journal;
const game = createGame(scene, house, camera, torch, renderer, name => journal.end('You were caught'));
journal = createJournal(game.ghost, () => renderer.domElement.requestPointerLock());

initMenu(() => {
  const level = ['Low', 'Medium', 'High', 'Ultra'].indexOf(settings.quality);
  renderer.setPixelRatio(Math.min(devicePixelRatio, [0.75, 1, 1.5, 2][level]));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = level > 0;
  torch.castShadow = level > 0;
  const size = [512, 512, 1024, 2048][level];
  torch.shadow.mapSize.set(size, size);
  torch.shadow.map?.dispose(); torch.shadow.map = null;
  scene.traverse(o => { if (o.material) o.material.needsUpdate = true; });
  setVolume();
});

const menu = document.getElementById('menu'), playButton = document.getElementById('play');
const prompt = document.getElementById('prompt');
playButton.disabled = false; playButton.textContent = 'Enter the house';
playButton.onclick = () => { startAudio(); renderer.domElement.requestPointerLock(); };
document.addEventListener('pointerlockchange', () => {
  menu.hidden = !!document.pointerLockElement || !journal.el.hidden;
  if (document.pointerLockElement) journal.el.hidden = true;
  playButton.textContent = 'Resume';
  player.keys.clear();
});

const ray = new THREE.Raycaster(); ray.far = 2.2;
function lookedAt() {
  ray.setFromCamera(new THREE.Vector2(), camera);
  const data = ray.intersectObjects(house.solids, false)[0]?.object.userData;
  return data?.door || data?.lamp;
}
addEventListener('keydown', e => {
  if (e.repeat || e.target.tagName === 'TEXTAREA') return;
  if (e.code === 'KeyJ') {
    journal.toggle();
    if (journal.el.hidden) renderer.domElement.requestPointerLock(); else menu.hidden = true;
  }
  if (!document.pointerLockElement) return;
  game.key(e.code, player.position());
  if (e.code === 'KeyF') { torch.visible = !torch.visible; click(); }
  if (e.code === 'KeyE') lookedAt()?.use(player.position());
});
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

const STEP = 1 / 60;
let last = performance.now(), pending = 0;
world.timestep = STEP;
world.step();
renderer.setAnimationLoop(now => {
  pending += Math.min((now - last) / 1000, 0.1); last = now;
  while (pending >= STEP) {
    if (document.pointerLockElement) { player.update(STEP); house.update(STEP); world.step(); game.update(STEP, player.position(), player.keys.has('KeyC')); }
    pending -= STEP;
  }
  if (!document.pointerLockElement) player.update(1e-6);
  const item = document.pointerLockElement && lookedAt();
  prompt.textContent = item ? 'Press E' : '';
  renderer.render(scene, game.view());
});
