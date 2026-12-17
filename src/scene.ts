import { studio } from "./studio";
import { parkCart } from "./cart";
import { water } from "./water";
import { monster } from "./monster";
import { bonus } from "./bonus";
import { valley, timber } from "./valley";
import { actors } from "./actors";
import { mudEffects } from "./mud";
import { chaseProps } from "./chase-props";
import {
  cartShift,
  pondLane,
  isWall,
  approachBone,
  bounds,
  boardwalkHeight,
  patterns,
  createCourse,
  sprintRows,
  laneWidth,
  type Row,
} from "./course";
import * as T from "three";

export function createScene(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  });
  const fitting = studio(renderer);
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
  const ivory = new T.MeshStandardMaterial({
    color: 0xfff8d7,
    emissive: 0x754515,
  });
  const bone = new T.Group();
  const shaft = new T.Mesh(
    new T.CylinderGeometry(0.104, 0.104, 0.85, 12),
    ivory,
  );
  shaft.rotation.z = Math.PI / 2;
  bone.add(shaft);
  for (const x of [-0.42, 0.42])
    for (const y of [-0.1, 0.1]) {
      const tip = new T.Mesh(new T.SphereGeometry(0.154, 10, 8), ivory);
      tip.position.set(x, y, 0);
      bone.add(tip);
    }
  const glow = new T.Mesh(
    new T.TorusGeometry(0.74, 0.04, 6, 36),
    new T.MeshBasicMaterial({ color: 0xffda49 }),
  );
  bone.add(glow);
  const gates = [...createCourse(), ...sprintRows()].map(() => {
    const gate = new T.Group();
    for (const lane of [-1, 0, 1]) {
      const b = bone.clone();
      b.position.set(lane * laneWidth, 1.05, 0);
      b.rotation.z = 0.38;
      gate.add(b);
    }
    scene.add(gate);
    return gate;
  });
  const { pond, update: updateWater } = water(scene);
  const troll = monster();
  const cart = parkCart();
  cart.name = "cart";
  const beam = new T.Group();
  const board = new T.Mesh(
    new T.BoxGeometry(2.35, 0.76, 0.5),
    new T.MeshStandardMaterial({ color: 0x146791 }),
  );
  board.position.y = 1.61;
  board.castShadow = true;
  beam.add(board);
  const yellow = new T.MeshBasicMaterial({ color: 0xffe259 });
  for (const side of [-1, 1]) {
    const post = new T.Mesh(new T.BoxGeometry(0.115, 2.1, 0.18), bark);
    post.position.set(side * 1.11, 1.05, 0);
    const arrow = new T.Mesh(new T.BoxGeometry(0.66, 0.16, 0.08), yellow);
    arrow.position.set(side * 0.24, 1.6, 0.27);
    arrow.rotation.z = side * 0.62;
    beam.add(post, arrow);
  }
  const deckMaterials = new Map<number, T.MeshStandardMaterial>();
  const templates = patterns.map((row) => {
    const group = new T.Group();
    const section = row.section;
    if (section?.kind === "boardwalk") {
      const { lane, start, end, width, ramp } = section;
      const x = lane * laneWidth;
      const stops = [start, start + ramp, end - ramp, end];
      const profile = new T.Shape();
      profile.moveTo(start, boardwalkHeight(section, start));
      for (const offset of stops.slice(1))
        profile.lineTo(offset, boardwalkHeight(section, offset));
      for (const offset of [...stops].reverse())
        profile.lineTo(offset, boardwalkHeight(section, offset) - 0.13);
      profile.closePath();
      const deck = new T.MeshStandardMaterial({
        color: 0x9a603d, roughness: 0.92, transparent: true,
      });
      deckMaterials.set(row.pattern, deck);
      const mesh = new T.Mesh(
        new T.ExtrudeGeometry(profile, { depth: width, bevelEnabled: false }),
        deck,
      );
      mesh.rotation.y = Math.PI / 2;
      mesh.position.x = x - width / 2;
      mesh.receiveShadow = true;
      group.add(mesh);
      const trim = new T.MeshStandardMaterial({ color: 0xffc270 });
      const plank = new T.MeshStandardMaterial({ color: 0x70462f });
      for (let offset = start + 0.35; offset < end; offset += 0.85) {
        const height = boardwalkHeight(section, offset);
        const first = offset < start + 1 || offset > end - 1;
        const crosspiece = new T.Mesh(
          new T.BoxGeometry(width, 0.018, first ? 0.23 : 0.055),
          first ? trim : plank,
        );
        crosspiece.position.set(x, height + 0.015, -offset);
        group.add(crosspiece);
      }
      for (const side of [-1, 1]) {
        const edgeX = x + side * (width - 0.13) / 2;
        for (const offset of [start + ramp, 0, end - ramp]) {
          const height = boardwalkHeight(section, offset);
          const pier = new T.Mesh(
            new T.BoxGeometry(0.16, height, 0.2),
            plank,
          );
          pier.position.set(edgeX, height / 2, -offset);
          group.add(pier);
        }
        for (let i = 0; i < stops.length - 1; i++) {
          const from = stops[i];
          const to = stops[i + 1];
          const low = boardwalkHeight(section, from);
          const high = boardwalkHeight(section, to);
          const edge = new T.Mesh(
            new T.BoxGeometry(0.13, 0.15, Math.hypot(to - from, high - low)),
            trim,
          );
          edge.position.set(edgeX, (low + high) / 2, -(from + to) / 2);
          edge.rotation.x = Math.atan2(high - low, to - from);
          group.add(edge);
        }
      }
      return group;
    }
    if (section?.kind === "fence") {
      const { lane, start, end, width } = section;
      const x = lane * laneWidth;
      const length = end - start;
      const postDepth = 0.28;
      const cap = new T.MeshStandardMaterial({ color: 0xffce74 });
      const paint = new T.MeshStandardMaterial({ color: 0x417365 });
      const insert = (
        w: number, h: number, d: number, px: number, py: number,
        pz: number, material: T.Material,
      ) => {
        const part = new T.Mesh(new T.BoxGeometry(w, h, d), material);
        part.position.set(px, py, pz);
        group.add(part);
      };
      for (let i = 0; i <= 8; i++) {
        const z = -start - postDepth / 2 - (length - postDepth) * i / 8;
        insert(width, 1.62, postDepth, x, 0.81, z, i % 8 ? paint : cap);
      }
      for (const side of [-1, 1])
        for (const y of [0.55, 1.16])
          insert(
            0.13, 0.19, length, x + side * (width - 0.13) / 2,
            y, -(start + end) / 2, paint,
          );
      return group;
    }
    const water = pondLane(row);
    if (water !== null) {
      const waterMesh = pond.clone();
      waterMesh.position.x = water * laneWidth;
      group.add(waterMesh);
    }
    for (const { lane, kind } of row.items) {
      const size = bounds[kind];
      if (kind === "cart") {
        const c = cart.clone();
        c.position.x = lane * laneWidth;
        group.add(c);
        continue;
      }
      if (kind === "beam") {
        const gate = beam.clone();
        gate.position.x = lane * laneWidth;
        group.add(gate);
        continue;
      }
      if (kind === "monster") {
        const m = troll.clone();
        m.position.x = lane * laneWidth;
        group.add(m);
        continue;
      }
      if (kind === "wall") {
        if (lane === 0)
          for (let k = 0; k < 4; k++) {
            const log = new T.Mesh(wood, [bark, ends, ends]);
            log.scale.set(7.5, 0.69, 0.78);
            log.position.y = 0.35 + k * 0.65;
            log.castShadow = log.receiveShadow = true;
            group.add(log);
          }
        continue;
      }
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
  // One render slot per live row. Templates share geometry and materials.
  const obstacles = [...createCourse(), ...sprintRows()].map((_, i) => {
    const mesh = templates[i].clone();
    scene.add(mesh);
    return { mesh, index: i };
  });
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
    fitting,
    actors: actors(scene, fitting.load),
    bonus: bonus(scene),
    mud: mudEffects(scene),
    chase: chaseProps(scene),
    updateWater,
    draw(distance: number, lane: number, rows: Row[], lift: number, feet: number,
      score: number, elapsed: number, washing: boolean) {
      for (const material of deckMaterials.values()) material.opacity = 1;
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i],
          slot = obstacles[i];
        if (slot.index !== row.pattern) {
          scene.remove(slot.mesh);
          slot.mesh = templates[row.pattern].clone();
          slot.index = row.pattern;
          scene.add(slot.mesh);
        }
        const group = slot.mesh;
        const z = distance - row.at;
        gates[i].visible =
          !washing && isWall(row) && !row.skipped && !row.launched && z > -70 && z < 0;
        gates[i].position.set(
          0,
          0.1 * Math.sin(distance * 0.72),
          z + approachBone,
        );
        group.visible = !washing && !row.skipped && z > -65 && z < (row.section?.end ?? 0) + 5;
        group.position.z = z;
        const section = row.section;
        if (
          group.visible &&
          section?.kind === "boardwalk" &&
          Math.abs(lane - section.lane) * laneWidth < section.width / 2 + 0.22 &&
          feet + 0.04 < boardwalkHeight(section, z)
        )
          deckMaterials.get(row.pattern)!.opacity = 0.35;
        if (group.visible)
          for (const child of group.children)
            if (child.name === "cart") child.position.z = cartShift(z);
        // Tip struck obstacles out of the way so the chase remains visible.
        group.scale.y =
          row.hit && !row.section && !row.items.some((o) => o.kind === "monster") ? 0.12 : 1;
      }
      camera.position.y = 5.2 + lift * 0.83;
      camera.position.x = lane * Math.max(0, 1 - camera.aspect) * 1.4;
      landscape.draw(distance, score, elapsed);
      renderer.render(scene, camera);
    },
  };
}
