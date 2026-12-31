import * as THREE from 'three';
import RAPIER from 'rapier';
import { click, creak } from '../audio/audio.js';

// Procedural placeholder textures. Replace with licensed PBR maps in Stage 3.
function surface(base, lines, repeat) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6000; i++) {
    g.fillStyle = `rgba(0,0,0,${Math.random() * 0.2})`;
    g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  g.fillStyle = '#0006';
  for (let x = 0; x < 256; x += lines) g.fillRect(x, 0, 2, 256);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(...repeat);
  return new THREE.MeshStandardMaterial({ map, bumpMap: map, roughness: 0.85 });
}

export function buildHouse(scene, world) {
  const solids = [], doors = [];
  const wall = surface('#8b8676', 42, [2, 1]);
  const floor = surface('#5a4030', 32, [4, 4]);
  const wood = surface('#4a3022', 64, [1, 1]);
  const cloth = surface('#39443f', 8, [2, 2]);

  function box(w, h, d, x, y, z, mat, solid = true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    if (solid) {
      world.createCollider(RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(x, y, z));
      solids.push(mesh);
    }
    return mesh;
  }

  box(12.4, 0.2, 10.4, 0, -0.1, 0, floor);
  box(12.4, 0.2, 10.4, 0, 2.9, 0, wall);
  // Outer walls, then the dividing walls
  for (const [w, d, x, z] of [[12.4, .2, 0, -5.1], [12.4, .2, 0, 5.1], [.2, 10, -6.1, 0], [.2, 10, 6.1, 0],
    [.2, 5, 0, -2.5], [2.45, .2, -4.775, 0], [4.9, .2, 0, 0], [2.45, .2, 4.775, 0]])
    box(w, 2.8, d, x, 1.4, z, wall);

  for (const hingeX of [-3.55, 2.45]) {
    box(1.1, 0.6, 0.2, hingeX + 0.55, 2.5, 0, wall);
    const pivot = new THREE.Group(); pivot.position.set(hingeX, 0, 0); scene.add(pivot);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.08, 2.18, 0.07), wood);
    panel.position.set(0.55, 1.1, 0); panel.castShadow = panel.receiveShadow = true;
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05), new THREE.MeshStandardMaterial({ color: '#b08d57', metalness: 1, roughness: 0.3 }));
    knob.position.set(0.4, 0, 0.07); panel.add(knob); pivot.add(panel);
    const collider = world.createCollider(RAPIER.ColliderDesc.cuboid(0.54, 1.09, 0.035).setTranslation(hingeX + 0.55, 1.1, 0));
    const door = { pivot, collider, target: 0, open: false, side: 1 };
    door.use = player => {
      const dz = player.z, near = Math.hypot(player.x - hingeX, dz) < 1.45;
      if (door.open && near && (Math.abs(dz) < 0.45 || Math.sign(dz) === door.side)) return; // would trap the player
      if (!door.open) door.side = dz > 0 ? -1 : 1; // swing away from the player
      door.open = !door.open;
      door.target = door.open ? -door.side * Math.PI / 2 : 0;
      collider.setEnabled(false);
      creak();
    };
    panel.userData.door = door; knob.userData.door = door;
    solids.push(panel); doors.push(door);
  }

  // Furniture (placeholder geometry)
  box(2.2, .5, .9, -3, .25, 4.4, cloth); box(2.2, .8, .25, -3, .7, 4.75, cloth);   // sofa
  box(1.4, .08, .8, -3, .55, 3, wood);
  for (const dx of [-.62, .62]) for (const dz of [-.32, .32]) box(.08, .5, .08, -3 + dx, .25, 3 + dz, wood);
  box(1.8, .5, 2.2, -4.8, .25, -3.6, cloth); box(1.8, 1.1, .1, -4.8, .55, -4.9, wood); // bed
  box(1.2, 2.1, .6, -.8, 1.05, -4.6, wood);                                       // wardrobe
  box(3.5, .9, .7, 4, .45, -4.6, wood); box(.8, 1.8, .8, 1, .9, -4.5, wall);      // counter, fridge

  scene.add(new THREE.HemisphereLight('#4a5a80', '#1a1208', 0.25));
  const glass = new THREE.MeshBasicMaterial({ color: '#1b2a48' });
  for (const [x, z] of [[2, 4.99], [-3, -4.99], [3.5, -4.99]]) {
    box(1.2, 1, .02, x, 1.7, z, glass, false);
    box(.06, 1, .04, x, 1.7, z, wood, false); box(1.3, .08, .08, x, 1.16, z, wood, false);
    const moon = new THREE.PointLight('#6f8fd0', 1.5, 5); moon.position.set(x, 1.8, z * 0.9); scene.add(moon);
  }

  const lamps = [];
  for (const [x, z, sx, sz] of [[0, 2.5, -.6, .13], [-3, -2.5, -2, -.13], [3, -2.5, 2, -.13]]) {
    const light = new THREE.PointLight('#ffb866', 0, 8); light.position.set(x, 2.5, z); light.castShadow = true; light.shadow.bias = -0.002; scene.add(light);
    const plate = box(.12, .18, .04, sx, 1.3, sz, new THREE.MeshStandardMaterial({ color: '#d9d4c7', emissive: '#332b1c' }), false);
    plate.userData.lamp = { use: () => { light.intensity = light.intensity ? 0 : 7; click(); } };
    solids.push(plate); lamps.push(light);
  }

  function update(dt) {
    for (const d of doors) {
      const diff = d.target - d.pivot.rotation.y;
      if (!diff) continue;
      d.pivot.rotation.y += Math.sign(diff) * Math.min(Math.abs(diff), dt * 2.2);
      if (d.pivot.rotation.y === d.target || Math.abs(d.target - d.pivot.rotation.y) < 1e-4) {
        d.pivot.rotation.y = d.target;
        const a = d.target, hx = d.pivot.position.x;
        d.collider.setTranslation({ x: hx + Math.cos(a) * .55, y: 1.1, z: -Math.sin(a) * .55 });
        d.collider.setRotation({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) });
        d.collider.setEnabled(true);
      }
    }
  }
  return { solids, doors, lamps, update };
}
