import { valley, timber } from "./valley";
import { actors } from "./actors";
import { mudEffects } from "./mud";
import { bounds, createCourse, laneWidth, type Row } from "./course";
import * as T from "three";

export function createScene(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  const scene = new T.Scene();
  const landscape = valley(scene, renderer);
  const camera = new T.PerspectiveCamera(54, 1, 0.1, 85);
  camera.position.set(0, 5.2, 8.6);
  camera.lookAt(0, 1.1, -3);
  let limit = 1.6;
  function resize() {
    camera.aspect = innerWidth / innerHeight;
    camera.fov = Math.max(
      54,
      (360 / Math.PI) * Math.atan(0.46 / camera.aspect),
    );
    camera.updateProjectionMatrix();
    landscape.resize(camera.aspect, camera.fov);
    renderer.setPixelRatio(Math.min(devicePixelRatio, limit));
    renderer.setSize(innerWidth, innerHeight);
  }
  resize();
  window.addEventListener("resize", resize);
  // Allocate geometry once and reuse each obstacle on the next lap.
  const wood = new T.CylinderGeometry(0.5, 0.5, 1, 12);
  wood.rotateZ(Math.PI / 2);
  const bark = new T.MeshStandardMaterial({
    map: timber(),
    flatShading: true,
  });
  const ends = new T.MeshStandardMaterial({ map: timber(true) });
  const leaves = new T.IcosahedronGeometry(0.5, 3);
  const pos = leaves.attributes.position;
  const colors = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    const f = 1 + 0.095 * Math.sin(61 * x + 42 * y + 77 * z);
    pos.setXYZ(i, x * f, y * f, z * f);
    const tone = 0.72 + 0.32 * y + 0.22 * Math.sin(x * 51 + y * 36 - z * 17);
    colors.push(tone, tone, tone);
  }
  leaves.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const hedge = new T.MeshStandardMaterial({
    color: 0x336d34,
    vertexColors: true,
    flatShading: true,
  });
  const shrub = new T.MeshStandardMaterial({
    color: 0x829e27,
    vertexColors: true,
    flatShading: true,
  });
  const templates = createCourse().map((row) => {
    const group = new T.Group();
    for (const { lane, kind } of row.items) {
      const size = bounds[kind];
      const shape =
        kind === "log"
          ? new T.Mesh(wood, [bark, ends, ends])
          : new T.Mesh(leaves, kind === "tall" ? hedge : shrub);
      shape.scale.set(size.width, size.height, size.depth);
      shape.position.set(lane * laneWidth, size.height / 2, 0);
      shape.castShadow = shape.receiveShadow = true;
      group.add(shape);
      if (kind !== "log") {
        for (const side of [-1, 1]) {
          const sprig = shape.clone();
          sprig.scale.multiplyScalar(0.61);
          sprig.position.x += side * size.width * 0.24;
          sprig.position.y *= 0.6;
          sprig.position.z = 0.2;
          group.add(sprig);
        }
      }
    }
    return group;
  });
  const obstacles = templates.map(() =>
    templates.map((t) => {
      const group = t.clone();
      group.visible = false;
      scene.add(group);
      return group;
    }),
  );
  const previous = templates.map(() => 0);
  return {
    reduceResolution() {
      if (renderer.getPixelRatio() <= 1 && renderer.shadowMap.enabled) {
        renderer.shadowMap.enabled = false;
        scene.traverse((o) => {
          if (o instanceof T.Mesh)
            for (const mat of [o.material].flat()) mat.needsUpdate = true;
        });
        return;
      }
      if (renderer.getPixelRatio() > 0.85) {
        limit = Math.max(0.85, renderer.getPixelRatio() - 0.25);
        resize();
      }
    },
    actors: actors(scene),
    mud: mudEffects(scene),
    draw(distance: number, lane: number, rows: Row[]) {
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i],
          group = obstacles[i][row.pattern];
        obstacles[i][previous[i]].visible = false;
        previous[i] = row.pattern;
        const z = distance - row.at;
        group.visible = !row.skipped && z > -65 && z < 5;
        group.position.z = z;
        // Tip struck obstacles out of the way so the chase remains visible.
        group.scale.y = row.hit ? 0.12 : 1;
      }
      camera.position.x = lane * Math.max(0, 1 - camera.aspect) * 1.4;
      landscape.draw(distance);
      renderer.render(scene, camera);
    },
  };
}
