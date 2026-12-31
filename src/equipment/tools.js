import * as THREE from 'three';
import { createGhost, ROOMS, roomOf } from '../ghosts/ghost.js';
import { click } from '../audio/audio.js';

const NAMES = ['EMF Reader', 'Thermometer', 'UV Light', 'Spirit Box', 'Writing Book', 'D.O.T.S. Projector', 'Video Camera'];

export function createGame(scene, house, camera, torch, renderer, onDeath) {
  const ghost = createGhost(scene, house);
  const hud = document.createElement('div'), say = document.createElement('div');
  hud.style.cssText = 'position:fixed;left:16px;bottom:16px;white-space:pre-line;text-shadow:0 0 4px #000';
  say.style.cssText = 'position:fixed;top:12%;width:100%;text-align:center;font-size:26px';
  document.body.append(hud, say);

  const monitor = new THREE.PerspectiveCamera(80, innerWidth / innerHeight, .05, 30);
  monitor.layers.enable(1);
  let tool = 0, sanity = 100, pills = 2, temp = 18, sayTime = 0, book, dots, writeTime = 12, dotsTime = 6, cameraPlaced = false, watching = false;
  const tell = text => { say.textContent = text; sayTime = 4; };

  const cloud = (geometry, color, size) => new THREE.Points(geometry, new THREE.PointsMaterial({ color, size }));
  const scatter = (n, w, h, d) => new THREE.BufferGeometry().setFromPoints(Array.from({ length: n }, () =>
    new THREE.Vector3((Math.random() - .5) * w, Math.random() * h, (Math.random() - .5) * d)));
  const orbs = cloud(scatter(14, 3, 2.2, 2), '#dfefff', .06);
  orbs.position.copy(ROOMS[ghost.home]); orbs.layers.set(1); orbs.visible = ghost.has(6); scene.add(orbs);
  const shade = cloud(new THREE.CapsuleGeometry(.25, 1.1, 8, 16), '#4dff7a', .035);
  shade.visible = false; scene.add(shade);

  function use(p) {
    click();
    const here = new THREE.Vector3(p.x, 0, p.z);
    if (tool === 3) {
      const close = here.distanceTo(ghost.figure.position) < 4;
      const words = ['“Behind you.”', '“Leave.”', '“Cold…”', '“Here.”'];
      tell(close && ghost.has(1) && Math.random() < .6 ? 'Spirit Box: ' + words[Math.floor(Math.random() * 4)] : 'Spirit Box: only static');
    }
    if (tool === 4) {
      if (book) scene.remove(book);
      book = new THREE.Mesh(new THREE.BoxGeometry(.35, .05, .45), new THREE.MeshStandardMaterial({ color: '#d9d4c7', emissive: '#222' }));
      book.position.set(p.x, .03, p.z); scene.add(book); writeTime = 12; tell('Book placed');
    }
    if (tool === 5) {
      if (dots) scene.remove(dots);
      dots = cloud(scatter(220, 3, 2.4, 3), '#2bff55', .02);
      dots.position.copy(here); scene.add(dots); tell('D.O.T.S. placed');
    }
    if (tool === 6) {
      camera.getWorldPosition(monitor.position); monitor.quaternion.copy(camera.quaternion);
      cameraPlaced = true; tell('Camera placed. Press V to watch.');
    }
  }

  return {
    ghost,
    view: () => watching ? monitor : camera,
    key(code, p) {
      const n = Number(code.replace('Digit', ''));
      if (n >= 1 && n <= 7) { tool = n - 1; click(); }
      if (code === 'KeyR') use(p);
      if (code === 'KeyV' && cameraPlaced) watching = !watching;
      if (code === 'KeyM' && pills) { pills--; sanity = Math.min(100, sanity + 30); tell('Sanity restored'); }
    },
    update(dt, p, crouching) {
      const room = roomOf(p), lit = house.lamps[room].intensity > 0;
      sanity = Math.max(0, sanity - dt * (lit ? .06 : .25));
      if (ghost.update(dt, p, sanity, crouching && !torch.visible)) return onDeath(ghost.type.name);
      if (ghost.manifested) { ghost.manifested = false; sanity = Math.max(0, sanity - 8); }

      const target = room === ghost.home ? (ghost.has(3) ? -4 : 8) : 18;
      temp += (target - temp) * Math.min(1, dt * .5);
      if (book && ghost.has(2) && roomOf(book.position) === ghost.home && (writeTime -= dt) < 0 && !book.children.length) {
        const ink = new THREE.Mesh(new THREE.TorusKnotGeometry(.09, .008, 80, 6), new THREE.MeshBasicMaterial({ color: '#8a0f12' }));
        ink.rotation.x = Math.PI / 2; ink.position.y = .04; ink.scale.z = .1; book.add(ink);
      }
      dotsTime -= dt;
      shade.visible = !!dots && ghost.has(5) && roomOf(dots.position) === ghost.home && dotsTime < 3;
      if (shade.visible) shade.position.set(dots.position.x + dotsTime - 1.5, .9, dots.position.z);
      if (dotsTime < 0) dotsTime = 12;
      orbs.rotation.y += dt * .2;

      torch.color.set(tool === 2 ? '#8b4dff' : '#fff1d6');
      for (const print of ghost.prints) print.visible = tool === 2 && torch.visible;
      const near = ghost.emf > 0 && Math.hypot(p.x - ghost.emfAt.x, p.z - ghost.emfAt.z) < 2.5;
      const reading = tool === 0 ? `: level ${near ? ghost.level : 1}` : tool === 1 ? `: ${temp.toFixed(1)} °C` : '';
      if ((sayTime -= dt) < 0) say.textContent = '';
      hud.textContent = `${tool + 1}. ${NAMES[tool]}${reading}\nSanity ${Math.round(sanity)}%   Pills ${pills} (M)\n1–7 tools, R use, V camera, J journal${ghost.hunting > 0 ? '\nHUNT! Run, or torch off (F) and crouch (C)' : ''}`;
      renderer.toneMappingExposure = watching ? 4 : 1;
    }
  };
}
