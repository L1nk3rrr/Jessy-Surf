import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { items, catalog, type Outfit, type Item } from "./wardrobe.ts";

// Build in joint-local coordinates. Only the plush arms need independent pivots.
function accessory(id: Item) {
  const parts: T.BufferGeometry[] = [];
  const group = new T.Group();
  const cloth = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.69,
  });
  function add(g: T.BufferGeometry, c: number, x = 0, y = 0, z = 0) {
    g.translate(x, y, z);
    const color = new T.Color(c),
      rgb = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < rgb.length; i += 3) color.toArray(rgb, i);
    g.setAttribute("color", new T.BufferAttribute(rgb, 3));
    parts.push(g.index ? g.toNonIndexed() : g);
  }
  function ball(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    add(new T.SphereGeometry(1, 24, 16).scale(w, h, d), c, x, y, z);
  }
  function cord(c: number, r: number, ...points: number[][]) {
    add(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(
          points.map(([x, y, z]) => new T.Vector3(x, y, z)),
        ),
        16,
        r,
        7,
      ),
      c,
    );
  }
  const gold = 0xffbd12,
    cream = 0xfff6df,
    ink = 0x291e1a;
  if (id === "visor") {
    ball(gold, 0, 0.225, 0.014, 0.305, 0.114, 0.245);
    const brim = new T.SphereGeometry(1, 48, 18).scale(0.486, 0.023, 0.255);
    const p = brim.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = p.getZ(i);
      p.setY(
        i,
        p.getY(i) - x * x * 0.35 + 0.025 * Math.cos(x * 16) + z * 0.085,
      );
    }
    brim.computeVertexNormals();
    add(brim, gold, 0, 0.216, 0.23);
    cord(
      0xffda4e,
      0.012,
      [-0.29, 0.21, 0.065],
      [0, 0.25, 0.25],
      [0.29, 0.21, 0.065],
    );
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      ball(
        0xff72a9,
        0.049 * Math.sin(a),
        0.292 + 0.045 * Math.cos(a),
        0.235,
        0.043,
        0.04,
        0.021,
      );
    }
    ball(cream, 0, 0.292, 0.256, 0.033, 0.033, 0.017);
  }
  if (id === "shades") {
    for (const s of [-1, 1]) {
      const x = s * 0.163;
      add(new T.TorusGeometry(0.129, 0.012, 8, 36), 0xe5a44b, x, 0.024, 0.314);
      const lens = new T.Mesh(
        new T.CircleGeometry(0.125, 40),
        new T.MeshStandardMaterial({
          color: 0xffa500,
          transparent: true,
          opacity: 0.42,
          roughness: 0.16,
          side: T.DoubleSide,
        }),
      );
      lens.position.set(x, 0.024, 0.312);
      group.add(lens);
      cord(
        cream,
        0.005,
        [x - 0.09, 0.079, 0.32],
        [x - 0.072, 0.104, 0.32],
        [x - 0.044, 0.118, 0.32],
      );
      cord(
        0xcd8a37,
        0.011,
        [s * 0.29, 0.025, 0.31],
        [s * 0.364, 0.038, 0.12],
        [s * 0.35, 0.044, -0.061],
        [s * 0.31, -0.004, -0.154],
      );
    }
    cord(
      0xf4bd62,
      0.011,
      [-0.036, 0.04, 0.315],
      [0, 0.071, 0.326],
      [0.036, 0.04, 0.315],
    );
  }
  if (id === "swirl") {
    const brown = 0x8e4524;
    ball(0x65311e, 0, 0.282, 0, 0.29, 0.097, 0.241);
    ball(brown, 0, 0.36, 0, 0.288, 0.114, 0.225);
    ball(0xa65229, 0.013, 0.471, 0, 0.224, 0.108, 0.188);
    ball(0xb65b30, -0.016, 0.556, 0, 0.153, 0.089, 0.133);
    add(
      new T.ConeGeometry(0.102, 0.172, 24).rotateZ(-0.46),
      0xb65b30,
      0.024,
      0.648,
      0,
    );
    for (const side of [-1, 1]) {
      for (const s of [-1, 1]) {
        ball(cream, 0.09 * s, 0.436, 0.191 * side, 0.052, 0.059, 0.022);
        ball(ink, 0.09 * s, 0.432, 0.211 * side, 0.027, 0.035, 0.01);
      }
      cord(
        cream,
        0.013,
        [-0.06, 0.36, 0.226 * side],
        [0, 0.336, 0.228 * side],
        [0.06, 0.36, 0.226 * side],
      );
    }
  }
  if (id === "slasher") {
    const red = 0xc1212b,
      blue = 0x3064af;
    // Striped raglan shirt, denim bib, suspenders and plush prop arms.
    ball(blue, 0, 0.016, -0.165, 0.372, 0.374, 0.626);
    // End the bib exactly at the lower hem so it never cuts through the stripes.
    add(
      new T.SphereGeometry(
        1,
        32,
        14,
        0,
        Math.PI * 2,
        Math.acos(0.04 / 0.378),
        Math.PI - Math.acos(0.04 / 0.378),
      ).scale(0.383, 0.378, 0.385),
      blue,
      0,
      0,
      0.461,
    );
    for (let i = 0; i < 7; i++) {
      const y = 0.068 + i * 0.056;
      add(
        new T.CylinderGeometry(0.375 - i * 0.011, 0.386 - i * 0.011, 0.057, 32),
        i % 2 ? cream : red,
        0,
        y,
        0.461,
      );
    }
    for (const s of [-1, 1]) {
      const x = s * 0.21;
      cord(
        blue,
        0.047,
        [x, -0.035, 0.788],
        [x, 0.115, 0.782],
        [x, 0.326, 0.707],
        [x, 0.386, 0.36],
        [x, 0.325, 0.16],
      );
      ball(0xffb52c, x, -0.01, 0.818, 0.045, 0.045, 0.026);
      const start = parts.length;
      const stripe = (i: number) =>
        add(
          new T.CylinderGeometry(0.085, 0.085, 0.081, 14).rotateZ(s * 1.03),
          i % 2 ? cream : red,
          s * (0.337 + i * 0.066),
          0.232 - i * 0.04,
          0.49,
        );
      const segment = (name: string, x: number, y: number) => {
        const mesh = new T.Mesh(
          mergeGeometries(parts.splice(start)).translate(-x, -y, -0.49),
          cloth,
        );
        mesh.castShadow = true;
        mesh.name = name + s;
        return mesh;
      };
      for (let i = 0; i < 3; i++) stripe(i);
      ball(red, s * 0.502, 0.132, 0.49, 0.084, 0.084, 0.084);
      const upper = segment("sleeve", s * 0.315, 0.245);
      upper.position.set(s * 0.315, 0.245, 0.49);
      group.add(upper);
      for (let i = 3; i < 6; i++) stripe(i);
      ball(cream, s * 0.739, -0.016, 0.5, 0.122, 0.104, 0.108);
      ball(cream, s * 0.704, 0.051, 0.572, 0.061, 0.061, 0.061);
      if (s === -1) {
        add(
          new T.BoxGeometry(0.204, 0.064, 0.069).rotateZ(0.41),
          ink,
          -0.77,
          -0.026,
          0.513,
        );
        const blade = new T.Shape();
        blade.moveTo(0, 0.05);
        blade.lineTo(-0.36, 0.05);
        blade.quadraticCurveTo(-0.25, -0.08, 0, -0.072);
        blade.closePath();
        add(
          new T.ExtrudeGeometry(blade, {
            depth: 0.027,
            bevelEnabled: false,
          }).rotateZ(0.41),
          0xc6d8dd,
          -0.86,
          -0.066,
          0.5,
        );
      }
      const cuff = segment("cuff", s * 0.502, 0.132);
      cuff.position.set(s * 0.187, -0.113, 0);
      upper.add(cuff);
    }
    for (let i = 0; i < 4; i++)
      add(
        new T.CylinderGeometry(0.402, 0.402, 0.067, 32).rotateX(Math.PI / 2),
        i % 2 ? cream : red,
        0,
        0.015,
        0.15 + i * 0.064,
      );
    for (const s of [-1, 1])
      cord(
        0x78a6e2,
        0.008,
        [s * 0.165, 0.342, 0.152],
        [s * 0.17, 0.391, -0.11],
        [s * 0.16, 0.33, -0.43],
      );
    ball(red, 0, 0.392, -0.084, 0.081, 0.017, 0.071);
    for (const x of [-0.085, -0.028, 0.028, 0.085])
      ball(red, x, 0.395, 0.023, 0.024, 0.017, 0.032);
  }
  const mesh = new T.Mesh(mergeGeometries(parts), cloth);
  mesh.castShadow = true;
  group.add(mesh);
  group.name = "look-" + id;
  return group;
}

export function dress(model: T.Object3D) {
  const pieces = items.map((id) => {
    const part = accessory(id);
    model.getObjectByName(id === "slasher" ? "spine" : "head")!.add(part);
    return { id, part };
  });
  return (look: Outfit) => {
    for (const { id, part } of pieces)
      part.visible = look[catalog[id].slot] === id;
  };
}
