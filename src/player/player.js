import * as THREE from 'three';
import RAPIER from 'rapier';
import { settings } from '../ui/menu.js';
import { footstep } from '../audio/audio.js';

export function createPlayer(camera, world) {
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, 0.87, 3.5));
  const collider = world.createCollider(RAPIER.ColliderDesc.capsule(0.55, 0.3), body);
  const controller = world.createCharacterController(0.02);
  controller.enableSnapToGround(0.2);
  const keys = new Set(), velocity = new THREE.Vector3();
  let yaw = 0, pitch = 0, eye = 0.75, stride = 0;

  addEventListener('keydown', e => keys.add(e.code));
  addEventListener('keyup', e => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());
  addEventListener('mousemove', e => {
    if (!document.pointerLockElement) return;
    const s = settings.sens * 0.001;
    yaw -= e.movementX * s;
    pitch = THREE.MathUtils.clamp(pitch - e.movementY * s * (settings.invert ? -1 : 1), -1.5, 1.5);
  });

  function update(dt) {
    const crouch = keys.has('KeyC');
    const run = !crouch && (keys.has('ShiftLeft') || keys.has('ShiftRight'));
    const wish = new THREE.Vector3(keys.has('KeyD') - keys.has('KeyA'), 0, keys.has('KeyS') - keys.has('KeyW'))
      .normalize().applyAxisAngle(camera.up, yaw).multiplyScalar(crouch ? 1.1 : run ? 3.8 : 2.2);
    velocity.lerp(wish, 1 - Math.exp(-10 * dt));
    controller.computeColliderMovement(collider, { x: velocity.x * dt, y: -3 * dt, z: velocity.z * dt });
    const m = controller.computedMovement(), p = body.translation();
    body.setNextKinematicTranslation({ x: p.x + m.x, y: p.y + m.y, z: p.z + m.z });

    const speed = Math.hypot(m.x, m.z) / dt;
    const before = Math.floor(stride / Math.PI);
    if (speed > 0.3) stride += speed * dt * 4;
    if (Math.floor(stride / Math.PI) > before && !crouch) footstep(run);
    eye += ((crouch ? 0.15 : 0.75) - eye) * Math.min(1, dt * 8);
    const bob = settings.bob && speed > 0.3 ? Math.sin(stride * 2) * 0.025 : 0;
    camera.position.set(p.x, p.y + eye + bob, p.z);
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
  }
  return { update, keys, position: () => body.translation() };
}
