import * as T from "three";
import { laneWidth } from "./course";
import type { Run } from "./game";

export function bonusMarkers(scene: T.Scene) {
  const marker = new T.Group();
  const bone = new T.Group();
  const ivory = new T.MeshStandardMaterial({ color: 0xfff8d7, emissive: 0x754515 });
  const shaft = new T.Mesh(new T.CylinderGeometry(0.104, 0.104, 0.85, 12), ivory);
  shaft.rotation.z = Math.PI / 2;
  bone.add(shaft);
  const tip = new T.SphereGeometry(0.155, 10, 8);
  for (const x of [-0.42, 0.42])
    for (const y of [-0.1, 0.1]) {
      const lobe = new T.Mesh(tip, ivory);
      lobe.position.set(x, y, 0);
      bone.add(lobe);
    }
  bone.rotation.z = 0.38;
  const amber = new T.MeshBasicMaterial({ color: 0xffd24d });
  const mount = new T.Mesh(new T.TorusGeometry(0.71, 0.047, 6, 32), amber);
  mount.rotation.x = -Math.PI / 2;
  mount.position.y = 0.07;
  marker.add(bone, mount);
  const arrow = new T.Group();
  const bar = new T.BoxGeometry(0.43, 0.11, 0.08);
  const lilac = new T.MeshBasicMaterial({ color: 0xf0baf8 });
  for (const side of [-1, 1]) {
    const wing = new T.Mesh(bar, lilac);
    wing.position.x = side * 0.14;
    wing.rotation.z = side * 0.63;
    arrow.add(wing);
  }
  scene.add(marker, arrow);
  return (run: Run) => {
    const show = run.phase === "running" || run.phase === "paused";
    const pickup = show ? run.bones.find((bone) => {
      const z = run.distance - bone.at;
      return bone !== run.activeBone && z > -62 && z < 7;
    }) : undefined;
    marker.visible = !!pickup;
    if (pickup) {
      marker.position.set(pickup.lane * laneWidth, 0, run.distance - pickup.at);
      bone.position.y = 0.89 + 0.12 * Math.sin(run.elapsed * 5);
      bone.rotation.y = Math.sin(run.elapsed * 2.5) * 0.65;
    }
    arrow.visible = show && !run.carry && run.anyaZ > -58 && run.anyaZ < -1;
    if (arrow.visible)
      arrow.position.set(run.anyaLane * laneWidth, 2.61 + 0.14 * Math.sin(run.elapsed * 5), run.anyaZ + 0.35);
  };
}
