import * as T from "three";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { writeFile } from "node:fs/promises";

// The exporter uses this DOM interface for binary buffers.
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend();
  }
};
const ink = 0x18181e,
  cream = 0xfff3df,
  tan = 0xc47c3e,
  skin = 0xf0b78d;
const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 });
function joint(parent, name, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.name = name;
  g.position.set(x, y, z);
  parent?.add(g);
  return g;
}
const shapes = new Map();
function part(
  parent,
  col,
  x,
  y,
  z,
  w,
  h,
  d,
  tilt = 0,
  kind = "round",
  pitch = 0,
) {
  let geo =
    kind === "box"
      ? new T.BoxGeometry()
      : kind === "ring"
        ? new T.TorusGeometry(0.44, 0.06, 5, 14)
        : kind === "cone"
          ? new T.CylinderGeometry(0.038, 0.5, 1, 16)
          : new T.SphereGeometry(0.5, w > 0.3 ? 22 : 14, w > 0.3 ? 16 : 10);

  geo.scale(w, h, d);
  geo.rotateZ(tilt);
  geo.rotateX(pitch);
  geo.translate(x, y, z);
  const color = new T.Color(col);
  const rgb = new Uint8Array(geo.attributes.position.count * 3);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i),
      v = pos.getY(i),
      z1 = pos.getZ(i);
    const shade = 0.91 + (0.24 * (v - y)) / h;
    const paint = color.clone();
    if (parent.name === "head" && col === tan) {
      const mask = Math.exp(
        -59 * ((Math.abs(u) - 0.241) ** 2 + 0.95 * (v - 0.03) ** 2),
      );
      paint.lerp(new T.Color(0x432513), mask * 0.94);
      if (z1 > 0)
        paint.lerp(
          new T.Color(0xffefd7),
          Math.max(0, Math.min(1, (-v - 0.06) * 6)),
        );
    }
    if (parent.name === "spine" && col === ink)
      paint.lerp(new T.Color(0x533428), Math.max(0, 0.35 - v * 1.6));
    if (parent.name === "face" && col === skin)
      paint.lerp(new T.Color(0xc76655), Math.max(0, -v) * 0.9);
    paint
      .multiplyScalar(shade)
      .toArray()
      .forEach((c, k) => (rgb[i * 3 + k] = Math.min(255, Math.round(c * 255))));
  }
  geo.setAttribute("color", new T.BufferAttribute(rgb, 3, true));
  if (!shapes.has(parent)) shapes.set(parent, []);
  shapes.get(parent).push(geo);
}
async function save(root) {
  for (const [g, list] of shapes) {
    const geo = mergeGeometries(list);
    g.add(new T.Mesh(geo, mat));
  }
  shapes.clear();
  const data = await new GLTFExporter().parseAsync(root, { binary: true });
  await writeFile("public/models/" + root.name + ".glb", new Uint8Array(data));
}
const dog = joint(null, "jessie");
const spine = joint(dog, "spine", 0, 0.57, 0);
part(spine, tan, 0, 0, 0, 0.81, 0.76, 1.44);
part(spine, ink, 0, 0.115, -0.06, 0.83, 0.62, 1.32);
part(spine, cream, 0, 0.035, 0.43, 0.85, 0.85, 0.54);
const head = joint(spine, "head", 0, 0.42, 0.55);
part(head, tan, 0, 0, 0, 1.06, 0.91, 0.86);
part(head, cream, 0, -0.17, 0.23, 0.91, 0.51, 0.5);
head.scale.set(0.91, 0.89, 1.05);
part(head, tan, 0, 0.017, 0.392, 0.31, 0.32, 0.12, 0.08);
part(head, cream, 0, -0.09, 0.45, 0.48, 0.32, 0.49);
part(head, ink, 0, -0.032, 0.667, 0.222, 0.154, 0.148);
part(head, ink, 0, -0.25, 0.511, 0.35, 0.17, 0.1);
part(head, 0xe26e78, 0, -0.3, 0.564, 0.15, 0.166, 0.082);
for (const s of [-1, 1]) {
  const ear = joint(head, "ear" + s, s * 0.33, 0.235, 0);
  part(ear, tan, s * 0.094, 0.19, 0, 0.425, 0.63, 0.25, -s * 0.44, "cone");
  part(
    ear,
    0x964938,
    s * 0.094,
    0.18,
    0.073,
    0.27,
    0.39,
    0.19,
    -s * 0.44,
    "cone",
  );
  part(
    ear,
    0xd99481,
    s * 0.09,
    0.165,
    0.118,
    0.185,
    0.27,
    0.135,
    -s * 0.44,
    "cone",
  );
  part(head, 0x563325, s * 0.246, 0.04, 0.367, 0.16, 0.152, 0.091);
  part(head, ink, s * 0.246, 0.04, 0.386, 0.122, 0.132, 0.075);
  part(head, 0x080809, s * 0.054, -0.031, 0.733, 0.045, 0.03, 0.021);
  for (let k = 0; k < 3; k++)
    part(
      head,
      0x624333,
      s * (0.092 + 0.029 * k),
      -0.106 - 0.028 * k,
      0.661 - 0.025 * k,
      0.013,
      0.012,
      0.014,
    );
  for (let k = 0; k < 5; k++)
    part(
      spine,
      cream,
      s * (0.15 + k * 0.035),
      0.025,
      0.61 - 0.017 * k,
      0.135,
      0.44 - 0.016 * k,
      0.16,
      s * (2.84 - k * 0.09),
      "cone",
    );
  for (let k = 0; k < 4; k++)
    part(
      head,
      0xe3aa6c,
      s * (0.389 + k * 0.022),
      -0.126 + 0.03 * k,
      0.115,
      0.108,
      0.216,
      0.127,
      s * 1.87,
      "cone",
    );
  part(head, 0xffffff, s * 0.246 - 0.02, 0.075, 0.418, 0.037, 0.038, 0.028);
  part(head, 0xd59952, s * 0.235, 0.164, 0.333, 0.142, 0.048, 0.048, -s * 0.16);
  part(spine, tan, s * 0.22, -0.064, -0.434, 0.44, 0.62, 0.55);
  for (const f of [-1, 1]) {
    const leg = joint(spine, "paw" + s + "x" + f, s * 0.246, -0.15, f * 0.44);
    part(leg, tan, 0, -0.095, 0, 0.25, 0.43, 0.26);
    part(leg, cream, 0, -0.317, 0.037, 0.24, 0.21, 0.33);
  }
}
const tail = joint(spine, "tail", 0, 0.064, -0.59);
part(tail, tan, 0, 0.16, -0.16, 0.27, 0.57, 0.29, 0, "round", -0.62);
part(tail, 0xffc477, 0, 0.41, -0.22, 0.29, 0.43, 0.33, 0, "round", 0.44);
part(tail, cream, 0, 0.553, -0.094, 0.25, 0.24, 0.37, 0, "round", -0.43);
await save(dog);
for (const female of [false, true]) {
  const root = joint(null, female ? "anya" : "slavik");
  const body = joint(root, "body", 0, 0.86, 0);
  const shirt = female ? 0x231e33 : 0x857f82,
    hair = female ? 0x754331 : 0x432d24;
  part(body, shirt, 0, 0.38, 0, 0.72, 1.01, 0.47);
  part(body, skin, 0, 0.83, 0, 0.26, 0.38, 0.25);
  const face = joint(body, "face", 0, 1.13, 0);
  face.scale.setScalar(0.81);
  for (let k = 0; k < 8; k++) {
    part(
      face,
      hair,
      -0.295 + 0.069 * k,
      0.308 + 0.092 * Math.sin(k * 0.47),
      0.154,
      0.128,
      0.24,
      0.364,
      -0.58,
    );
    if (female)
      part(
        face,
        0x915837,
        -0.333 + k * 0.095,
        -0.492,
        -0.36,
        0.138,
        1.52 - (k % 3) * 0.045,
        0.234,
        0.05 * Math.cos(k),
      );
  }
  part(face, skin, 0, 0, 0.02, 0.72, 0.81, 0.68);
  part(face, hair, 0, 0.145, -0.057, 0.758, 0.725, 0.719);
  part(face, hair, -0.1, 0.363, 0.14, 0.67, 0.308, 0.46, 0.21);
  part(face, hair, 0.233, 0.295, 0.12, 0.324, 0.26, 0.39, -0.64);
  part(face, 0xd18c66, 0, -0.056, 0.36, 0.1, 0.116, 0.085);
  part(face, 0x8c4334, 0, -0.18, 0.319, 0.155, 0.04, 0.039);
  if (!female) {
    part(face, 0x61473c, 0, -0.284, 0.058, 0.548, 0.251, 0.44);
    part(face, ink, 0, 0.026, 0.398, 0.12, 0.036, 0.035, 0, "box");
    part(body, 0x123676, 0, 0.415, 0.18, 0.265, 0.75, 0.115);
    part(body, 0x635e64, 0, 0.671, -0.154, 0.701, 0.446, 0.483);
    part(body, 0xa39ca0, 0, 0.715, -0.202, 0.668, 0.343, 0.433);
  } else {
    part(body, cream, 0, 0.02, 0, 0.89, 0.45, 0.72, 0, "cone");
    part(body, cream, 0, 0.121, 0, 0.81, 0.35, 0.64, 0, "cone");
    part(face, hair, 0, -0.386, -0.27, 0.777, 1.43, 0.335);
  }
  for (const s of [-1, 1]) {
    part(face, skin, s * 0.35, -0.021, 0, 0.131, 0.205, 0.117);
    part(face, ink, s * 0.147, 0.021, 0.34, 0.069, 0.078, 0.04);
    part(face, 0xffffff, s * 0.147 - 0.009, 0.039, 0.36, 0.018, 0.018, 0.012);
    part(
      face,
      0x99473f,
      s * 0.076,
      -0.169,
      0.307,
      0.061,
      0.023,
      0.029,
      s * 0.3,
    );
    part(face, hair, s * 0.147, 0.119, 0.331, 0.143, 0.029, 0.035, -s * 0.11);
    if (!female) {
      part(face, ink, s * 0.158, 0.02, 0.38, 0.315, 0.27, 0.31, 0, "ring");
      part(face, ink, s * 0.325, 0.046, 0.19, 0.04, 0.044, 0.417, 0, "box");
      part(body, cream, s * 0.155, 0.539, 0.208, 0.024, 0.285, 0.022, 0, "box");
    } else
      part(face, hair, s * 0.344, -0.282, 0.031, 0.13, 1.09, 0.217, s * 0.1);
    const leg = joint(body, "leg" + s, s * 0.155, 0, 0);
    const pants = female ? 0x473b48 : 0x293346;
    part(leg, pants, 0, -0.205, 0, 0.278, 0.604, 0.289);
    const shin = joint(leg, "shin" + s, 0, -0.415, 0);
    part(shin, pants, 0, -0.141, 0, 0.236, 0.496, 0.215);
    part(shin, cream, 0, -0.35, 0.067, 0.25, 0.197, 0.395);
    const arm = joint(body, "arm" + s, s * 0.341, 0.65, 0);
    part(arm, shirt, s * 0.034, -0.163, 0, 0.207, 0.487, 0.23);
    part(
      arm,
      shirt,
      s * 0.042,
      -0.35,
      0.127,
      0.19,
      0.177,
      0.414,
      0,
      "round",
      0.28,
    );
    part(arm, skin, s * 0.04, -0.29, 0.341, 0.174, 0.19, 0.187);
    part(shin, 0x877761, 0, -0.415, 0.071, 0.241, 0.077, 0.372);
    if (!female && s === -1)
      part(arm, ink, s * 0.042, -0.314, 0.24, 0.207, 0.194, 0.075);
    if (!female && s === 1) {
      part(arm, cream, 0.077, -0.513, 0.358, 0.285, 0.61, 0.151, 0.105, "box");
      part(
        arm,
        0x45b7bc,
        0.103,
        -0.731,
        0.364,
        0.29,
        0.069,
        0.17,
        0.105,
        "box",
      );
    }
  }
  await save(root);
}
