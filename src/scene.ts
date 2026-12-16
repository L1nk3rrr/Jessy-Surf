import { mudEffects } from "./mud";
import { bounds, createCourse, laneWidth, type Row } from "./course";
import * as T from "three";

export function createScene(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  const scene = new T.Scene();
  const sky = 0xa2e5f4;
  scene.background = new T.Color(sky);
  scene.fog = new T.Fog(sky, 20, 66);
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
    renderer.setPixelRatio(Math.min(devicePixelRatio, limit));
    renderer.setSize(innerWidth, innerHeight);
  }
  resize();
  window.addEventListener("resize", resize);
  const light = new T.DirectionalLight(0xffedd3, 2);
  light.position.set(-5, 9, 3);
  scene.add(light, new T.HemisphereLight(0xfffeff, 0xadc2bb, 1.85));

  const box = new T.BoxGeometry();
  function block(color: number, width: number, depth: number, y: number) {
    const mesh = new T.Mesh(box, new T.MeshBasicMaterial({ color }));
    mesh.scale.set(width, 0.04, depth);
    mesh.position.set(0, y - 0.02, -24);
    scene.add(mesh);
    return mesh;
  }
  block(0x9bd871, 240, 80, -0.05);
  block(0xf1ba71, 7.6, 80, 0);
  for (const side of [-1, 1])
    block(0xffe6a3, 0.16, 80, 0.01).position.x = side * 3.65;

  // Recycle a fixed set of landmarks and markings as the runner advances.
  const transform = new T.Object3D();
  const marks = new T.InstancedMesh(
    box,
    new T.MeshBasicMaterial({ color: 0xffe6aa }),
    48,
  );
  const trees = new T.InstancedMesh(
    new T.ConeGeometry(1, 1, 7),
    new T.MeshStandardMaterial({ flatShading: true }),
    96,
  );
  const trunks = new T.InstancedMesh(
    box,
    new T.MeshStandardMaterial({ color: 0x935835 }),
    48,
  );
  scene.add(marks, trees, trunks);
  for (let i = 0; i < 48; i++) {
    const side = i % 2 ? 1 : -1;
    const z = 6 - Math.floor(i / 2) * 3;
    transform.position.set(side * 1.2, 0.008, z);
    transform.scale.set(0.065, 0.01, 1.35);
    transform.updateMatrix();
    marks.setMatrixAt(i, transform.matrix);
    const height = 2.8 + (((i % 8) * 7) % 11) * 0.34;
    transform.position.set(side * (5.7 + (((i % 8) * 13) % 9) * 0.94), 0.6, z);
    transform.scale.set(0.38, 1.4, 0.38);
    transform.updateMatrix();
    trunks.setMatrixAt(i, transform.matrix);
    for (let layer = 0; layer < 2; layer++) {
      const r = height * (0.34 - layer * 0.09);
      transform.scale.set(r, height * 0.71, r);
      transform.position.y = height * (0.45 + layer * 0.24);
      transform.updateMatrix();
      trees.setMatrixAt(i * 2 + layer, transform.matrix);
      trees.setColorAt(
        i * 2 + layer,
        new T.Color([0x25846a, 0x3eaa69, 0x167568, 0x65ba66][(i + layer) % 4]),
      );
    }
  }

  function marker(color: string) {
    const body = new T.Mesh(
      new T.CapsuleGeometry(0.42, 0.55, 6, 16),
      new T.MeshStandardMaterial({ color, roughness: 0.65 }),
    );
    const shadow = new T.Mesh(
      new T.CircleGeometry(0.55, 24),
      new T.MeshBasicMaterial({
        color: 0x733e24,
        transparent: true,
        opacity: 0.24,
      }),
    );
    shadow.rotation.x = -Math.PI / 2;
    scene.add(body, shadow);
    return (x: number, z: number, y = 0, scale = 1) => {
      body.position.set(x * laneWidth, y + 0.695 * scale, z);
      body.scale.y = scale;
      shadow.position.set(x * laneWidth, 0.025, z);
      body.visible = shadow.visible = z > -58 && z < 7;
    };
  }
  // Allocate geometry once and reuse each obstacle on the next lap.
  const wood = new T.CylinderGeometry(0.5, 0.5, 1, 12);
  wood.rotateZ(Math.PI / 2);
  const bark = new T.MeshStandardMaterial({
    color: 0x9a4622,
    flatShading: true,
  });
  const ends = new T.MeshStandardMaterial({ color: 0xffcd86 });
  const leaves = new T.DodecahedronGeometry(0.5);
  const hedge = new T.MeshStandardMaterial({
    color: 0x117d50,
    flatShading: true,
  });
  const shrub = new T.MeshStandardMaterial({
    color: 0x66ae23,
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
      if (renderer.getPixelRatio() > 0.85) {
        limit = Math.max(0.85, renderer.getPixelRatio() - 0.25);
        resize();
      }
    },
    marker,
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
      marks.position.z = distance % 3;
      trees.position.z = trunks.position.z = distance % 12;
      renderer.render(scene, camera);
    },
  };
}
