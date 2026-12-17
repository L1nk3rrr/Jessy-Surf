import * as T from "three";
import { laneWidth } from "./course";
import { type Run, step } from "./game";

const box = new T.BoxGeometry(1, 1, 1);
const sphere = new T.SphereGeometry(1, 12, 8);
const wheel = new T.CylinderGeometry(1, 1, 1, 12).rotateZ(Math.PI / 2);
const fin = new T.ConeGeometry(1, 1, 3).rotateZ(Math.PI / 2);
const materials = new Map<number, T.MeshStandardMaterial>();

function part(
  group: T.Group, shape: T.BufferGeometry, color: number,
  x: number, y: number, z: number, w: number, h: number, d: number,
) {
  let material = materials.get(color);
  if (!material) {
    material = new T.MeshStandardMaterial({ color, roughness: 0.8 });
    materials.set(color, material);
  }
  const mesh = new T.Mesh(shape, material);
  mesh.position.set(x, y, z);
  mesh.scale.set(w, h, d);
  group.add(mesh);
  return mesh;
}

export function driedFish() {
  const fish = new T.Group();
  const skin = 0xb18758;
  part(fish, sphere, skin, 0, 0, 0, 0.44, 0.20, 0.085);
  part(fish, fin, 0x8e573b, -0.46, 0, 0, 0.42, 0.31, 0.06);
  part(fish, sphere, 0x262522, 0.26, 0.045, 0.078, 0.04, 0.04, 0.02);
  for (const x of [-0.16, -0.04, 0.08])
    part(fish, box, 0xe2ba87, x, 0, 0.079, 0.025, 0.14, 0.018).rotation.z = -0.42;
  return fish;
}

function truck() {
  const group = new T.Group();
  part(group, box, 0xf36f22, 0, 1.24, -0.35, 1.87, 1.62, 1.62);
  part(group, box, 0xde5c20, 0, 0.91, 0.75, 1.75, 0.98, 0.65);
  part(group, box, 0x204655, 0, 1.49, 0.955, 1.55, 0.40, 0.20);
  part(group, box, 0xfdeca4, 0, 0.53, 1.095, 1.79, 0.14, 0.15);
  for (const x of [-0.74, 0.74]) {
    part(group, box, 0xffe994, x, 0.79, 1.089, 0.22, 0.19, 0.09);
    for (const z of [-0.72, 0.64])
      part(group, wheel, 0x242a2d, x * 1.16, 0.36, z, 0.24, 0.36, 0.36);
  }
  return group;
}

function courier() {
  const group = new T.Group();
  const frame = 0x16877c, rubber = 0x262932, suit = 0x493471;
  for (const z of [-0.59, 0.66]) {
    part(group, wheel, rubber, 0, 0.34, z, 0.19, 0.34, 0.34);
    part(group, wheel, 0xe0deb4, 0, 0.34, z, 0.2, 0.165, 0.165);
  }
  part(group, sphere, frame, 0, 0.56, -0.20, 0.36, 0.24, 0.76);
  part(group, box, rubber, 0, 0.79, -0.37, 0.51, 0.12, 0.67);
  part(group, box, frame, 0, 0.82, 0.54, 0.24, 1.04, 0.19).rotation.x = -0.31;
  part(group, box, rubber, 0, 1.37, 0.52, 0.78, 0.085, 0.12);
  part(group, sphere, 0xffefa4, 0, 1.12, 0.69, 0.23, 0.14, 0.11);
  part(group, sphere, suit, 0, 1.14, -0.29, 0.31, 0.39, 0.21).rotation.x = 0.26;
  part(group, box, 0xffbd34, 0, 1.14, -0.59, 0.61, 0.53, 0.46);
  part(group, box, 0xfff0cf, 0, 1.29, -0.83, 0.42, 0.075, 0.015);
  part(group, sphere, 0xffc333, 0, 1.7, -0.22, 0.26, 0.27, 0.27);
  part(group, sphere, 0x283642, 0, 1.71, -0.028, 0.235, 0.105, 0.12);
  for (const x of [-0.29, 0.29]) {
    part(group, box, suit, x, 1.32, 0.10, 0.15, 0.16, 0.67).rotation.x = -0.16;
    part(group, box, 0x242735, x, 0.70, 0.00, 0.17, 0.37, 0.43).rotation.x = 0.55;
  }
  return group;
}

function tennisBall() {
  const ball = new T.Group();
  part(ball, sphere, 0xeaff45, 0, 0, 0, 0.32, 0.32, 0.32);
  const seam = part(ball, new T.TorusGeometry(0.274, 0.017, 5, 24), 0xfff9cd,
    0.15, 0, 0, 1, 1, 1);
  seam.rotation.y = Math.PI / 2;
  return ball;
}

export function chaseProps(scene: T.Scene) {
  const scooter = courier();
  const fish = driedFish();
  const ball = tennisBall();
  const tossed = tennisBall();
  const salo = new T.Group();
  const tray = new T.Group();
  salo.add(tray);
  const vehicle = truck();
  for (const lane of [-1, 1]) {
    const flank = vehicle.clone();
    flank.position.x = lane * laneWidth;
    salo.add(flank);
  }
  part(tray, box, 0xeed89f, 0, -0.09, 0, 0.95, 0.11, 0.59);
  for (const x of [-0.24, 0, 0.24]) {
    part(tray, box, 0xffe8cd, x, 0.065, 0, 0.19, 0.20, 0.41);
    part(tray, box, 0xad593b, x, 0.175, 0, 0.19, 0.04, 0.41);
  }
  const props = { scooter, fish, ball, salo };
  const pile = new T.Group();
  for (const [x, y, size] of [[0, 0.13, 0.29], [-0.025, 0.25, 0.23], [0.038, 0.35, 0.14]])
    part(pile, sphere, 0x7d442a, x, y, 0, size, size * 0.55, size);
  scene.add(...Object.values(props), tossed, pile);
  return (run: Run) => {
    for (const prop of Object.values(props)) prop.visible = false;
    tossed.visible = pile.visible = false;
    if (run.phase === "caught") return;
    for (const event of run.events) {
      const z = run.distance - event.at;
      if (z < -60 || z > 7 ||
          (event.resolved && !event.skipped && event.kind !== "salo" && event.kind !== "scooter"))
        continue;
      const prop = props[event.kind];
      if (prop.visible) continue;
      prop.visible = true;
      prop.position.set(event.lane * laneWidth, 0, z);
      const bob = 0.12 * Math.sin(run.elapsed * 6);
      if (prop === fish || prop === ball) prop.position.y = 0.9 + bob;
      tray.position.y = 0.9 + bob;
      tray.rotation.y = run.elapsed * 1.4;
      tray.visible = !event.resolved || !!event.skipped;
      if (prop === fish || prop === ball) prop.rotation.y = run.elapsed * 2.4;
    }
    const cleanAge = 4 - run.cleanup * step;
    pile.visible = run.cleanup > 0 && cleanAge < 1.15;
    if (pile.visible) {
      const side = -Math.max(-1, Math.min(1, (run.slavikX - 0.35) * 3));
      pile.position.set(run.slavikX * laneWidth + side * 1.1 + 0.25, 0, run.gap - 0.52);
      pile.scale.setScalar(1 - T.MathUtils.smoothstep(cleanAge, 0.55, 1.15));
    }
    const launch = run.ballLaunch;
    tossed.visible = !!launch;
    if (launch) {
      const t = launch.age * step;
      tossed.position.set(launch.lane * laneWidth, 0.32 + Math.abs(Math.sin(t * 7)) * 1.18,
        run.distance - launch.at - t * 32);
      tossed.rotation.set(t * 14, 0.46, 0);
    }
  };
}
