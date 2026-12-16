import { fibre } from "./valley";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { laneWidth } from "./course";
import type { Run } from "./game";
import jessie from "../design/characters/jessie.json";
import anya from "../design/characters/anya.json";
import slavik from "../design/characters/slavik.json";

const coat = fibre(true),
  fabric = fibre(false);
const loader = new GLTFLoader();
const disc = new T.CircleGeometry(1, 24);
const shade = new T.MeshBasicMaterial({
  color: 0x552f1d,
  transparent: true,
  opacity: 0.14,
});
const preview = new URLSearchParams(location.search).has("markers");
function actor(
  scene: T.Scene,
  preset: typeof jessie | typeof anya | typeof slavik,
) {
  const root = new T.Group();
  const shadow = new T.Mesh(disc, shade);
  shadow.rotation.x = -Math.PI / 2;
  const placeholder = new T.Mesh(
    new T.CapsuleGeometry(0.42, 0.55, 6, 16),
    new T.MeshStandardMaterial({ color: preset.placeholder.color }),
  );
  placeholder.position.y = 0.69;
  root.add(placeholder);
  scene.add(root, shadow);
  const joints: Record<string, T.Object3D> = {};
  if (!preview)
    loader.load(
      import.meta.env.BASE_URL + preset.model,
      ({ scene: model }) => {
        model.traverse((o) => {
          if (o instanceof T.Mesh) {
            o.castShadow = o.receiveShadow = true;
            o.material.map = preset === jessie ? coat : fabric;
            o.material.bumpMap = o.material.map;
            o.material.bumpScale = preset === jessie ? 0.006 : 0.002;
            o.material.roughness = 0.77;
          }
          if (o.name) joints[o.name] = o;
        });
        root.remove(placeholder);
        root.add(model);
        document.body.dataset[preset.id] = "loaded";
      },
      undefined,
      () => {
        document.body.dataset[preset.id] = "fallback";
      },
    );
  return {
    joints,
    place(
      x: number,
      y: number,
      z: number,
      angle: number,
      scale: number,
      visible = true,
    ) {
      root.visible = shadow.visible = visible;
      root.position.set(x, y, z);
      root.rotation.y = angle;
      root.scale.setScalar(scale);
      shadow.position.set(x, 0.023, z);
      shadow.scale.set(0.51 * scale, 0.69 * scale, 1);
    },
  };
}
type Actor = ReturnType<typeof actor>;
function human(
  { joints: j }: Actor,
  time: number,
  running: boolean,
  arms: number,
  wave = false,
) {
  if (!j.body) return;
  const stride = running ? Math.sin(time) : 0;
  j.body.position.y = 0.86 + Math.abs(stride) * 0.047;
  j.body.rotation.x = running ? 0.17 : 0;
  j.face.rotation.x = running ? -0.16 : 0;
  for (const s of [-1, 1]) {
    const swing = stride * s;
    j["leg" + s].rotation.x = swing * 0.72;
    j["shin" + s].rotation.x = running
      ? Math.max(0, Math.cos(time) * s) * 0.97 + 0.1
      : 0;
    const arm = j["arm" + s];
    arm.rotation.x = arms || -swing * 0.61;
    arm.rotation.z = wave && s === 1 ? 2.45 + 0.36 * Math.sin(time) : s * 0.08;
  }
}

export function actors(scene: T.Scene) {
  const dog = actor(scene, jessie),
    chaser = actor(scene, slavik),
    helper = actor(scene, anya);
  return (r: Run, now: number) => {
    const ready = r.phase === "ready",
      caught = r.phase === "caught";
    const idle = ready || caught;
    const carry = r.carry > 0;
    const time = idle ? now / 1000 : r.distance * 0.98;
    const mobile = innerWidth < 850;
    const offset = mobile ? 0 : 1.55;
    const x = r.x * laneWidth;
    const landing = r.y > 0 && r.velocity < 0;
    const squash = r.stumble / 36;
    const side = -Math.max(-1, Math.min(1, (r.slavikX - 0.35) * 3));
    const roll = r.rolling ? 1 - r.rolling / 66 : 0;
    dog.place(
      ready ? offset : x,
      ready ? 0 : carry ? 1.12 : r.y,
      ready ? (mobile ? 2.85 : 2.05) : 0,
      ready
        ? -0.54
        : caught
          ? -0.4
          : carry
            ? 1.57
            : Math.PI + (r.x - r.lane) * 0.25,
      ready ? 1.42 : carry ? 0.78 : 1,
    );
    const j = dog.joints;
    if (j.spine) {
      const beat = idle || carry || r.y ? 0 : Math.sin(time * 2.7);
      j.spine.position.y =
        0.57 +
        0.065 * beat * beat -
        squash * 0.13 +
        0.11 * Math.sin(roll * Math.PI);
      j.spine.rotation.z = roll * Math.PI * 2;
      j.spine.rotation.x = r.y ? (landing ? 0.23 : -0.21) : squash * 0.29;
      j.head.rotation.z = idle
        ? 0.16 + 0.08 * Math.sin(time * 2)
        : 0.035 * beat;
      j.head.rotation.x = idle ? -0.21 : carry ? -0.32 : 0;
      j.tail.rotation.z = Math.sin(time * (idle ? 6 : 1.4)) * 0.74;
      for (const s of [-1, 1]) {
        j["ear" + s].rotation.z = s * (0.08 * beat + 0.08 * Math.sin(time * 2));
        for (const f of [-1, 1]) {
          j["paw" + s + "x" + f].rotation.x =
            carry || roll
              ? -0.55 * f
              : r.y
                ? (landing ? -0.76 : 0.54) * f
                : 0.68 * beat * s * f;
        }
      }
    }
    const gap = r.gap;
    // Keep the pursuit visible beside the dog, never over the next obstacle.
    chaser.place(
      ready ? offset - 1.85 : caught ? x : r.slavikX * laneWidth + side * 1.1,
      0,
      ready ? (mobile ? 0.24 : -0.66) : caught ? -1.1 : gap + 0.24,
      ready ? 0.42 : caught ? 0 : Math.PI,
      ready ? 1.14 : caught ? 0.97 : 0.81,
      !carry,
    );
    human(chaser, time * 1.61, !idle, caught ? -1.02 : 0);
    helper.place(
      ready ? offset + 1.85 : carry ? x : r.anyaLane * laneWidth,
      0,
      ready ? (mobile ? 0.24 : -0.66) : carry ? 0.36 : r.anyaZ,
      ready ? -0.39 : carry ? Math.PI : 0,
      ready ? 1.12 : 1,
      ready || carry || r.anyaZ > -55,
    );
    human(helper, time * 1.6, carry, carry ? -1.05 : 0, !carry);
  };
}
