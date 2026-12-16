import * as T from "three";
import { createPatches, laneWidth } from "./course";
import { type Run, splashTicks, breakTicks } from "./game";

// Use shared primitives for every lap, including the particles.
export function mudEffects(scene: T.Scene) {
  const blob = new T.IcosahedronGeometry(1, 1);
  const brown = new T.MeshStandardMaterial({
    color: 0x763819,
    flatShading: true,
  });
  const amber = new T.MeshBasicMaterial({ color: 0xffdd66 });
  const ring = new T.TorusGeometry(1, 0.048, 6, 32);
  const patches = createPatches().map(({ lane }) => {
    const group = new T.Group();
    group.position.x = lane * laneWidth;
    const rim = new T.Mesh(ring, amber);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.045;
    group.add(rim);
    for (const [x, z, r] of [
      [0, 0, 0.91],
      [-0.58, 0.25, 0.47],
      [0.6, -0.36, 0.45],
      [0.4, 0.67, 0.36],
    ]) {
      const puddle = new T.Mesh(blob, brown);
      puddle.position.set(x, 0.03, z);
      puddle.scale.set(r, 0.16 * r, r);
      group.add(puddle);
    }
    const arrow = new T.Group();
    const bar = new T.BoxGeometry(0.52, 0.15, 0.13);
    for (const sign of [-1, 1]) {
      const arm = new T.Mesh(bar, amber);
      arm.rotation.z = sign * 0.62;
      arm.position.x = sign * 0.18;
      arrow.add(arm);
    }
    group.add(arrow);
    scene.add(group);
    return { group, arrow };
  });
  const shell = new T.Mesh(
    new T.SphereGeometry(0.97, 24, 16),
    new T.MeshBasicMaterial({
      color: 0x41ffe9,
      transparent: true,
      opacity: 0.23,
      depthWrite: false,
    }),
  );
  const halo = new T.Mesh(ring, new T.MeshBasicMaterial({ color: 0x00ffdf }));
  halo.rotation.x = -0.42;
  shell.add(halo);
  scene.add(shell);
  const drops = new T.InstancedMesh<T.BufferGeometry, T.Material>(
    blob,
    brown,
    14,
  );
  const transform = new T.Object3D();
  drops.frustumCulled = false;
  scene.add(drops);
  return (run: Run) => {
    for (let i = 0; i < patches.length; i++) {
      const patch = run.patches[i],
        { group, arrow } = patches[i];
      group.position.x = patch.lane * laneWidth;
      group.position.z = run.distance - patch.at;
      group.visible =
        !patch.skipped &&
        !patch.used &&
        group.position.z > -55 &&
        group.position.z < 6;
      arrow.position.y = 0.75 + 0.12 * Math.sin(run.distance * 0.8);
      arrow.visible = !run.shielded;
    }
    shell.visible = run.shielded;
    shell.position.set(run.x * laneWidth, 0.72 + (run.carry ? 1.28 : run.y), 0);
    drops.visible = run.splash > 0 || run.shieldBreak > 0;
    if (!drops.visible) return;
    const burst = run.shieldBreak > 0;
    const t = burst
      ? 1 - run.shieldBreak / breakTicks
      : 1 - run.splash / splashTicks;
    drops.material = burst ? halo.material : brown;
    for (let i = 0; i < drops.count; i++) {
      const angle = (i * Math.PI * 2) / drops.count;
      const r = 0.48 + t * 1.28;
      transform.position.set(
        run.x * laneWidth + Math.cos(angle) * r,
        (burst ? 0.75 : 0.1) + t * (1 - t) * (3 + (i % 4)),
        Math.sin(angle) * r + t * 2,
      );
      if (!burst) {
        const side = i % 2 ? 1 : -1;
        transform.position.set(
          run.x * laneWidth + side * (0.32 + t * (0.8 + (i % 5) * 0.35)),
          0.08 + t * (1 - t) * (1.3 + (i % 3)),
          t * (2 + (i % 4) * 0.82),
        );
      }
      transform.scale.setScalar((0.09 + 0.035 * (i % 3)) * (1 - t));
      transform.updateMatrix();
      drops.setMatrixAt(i, transform.matrix);
    }
    drops.instanceMatrix.needsUpdate = true;
  };
}
