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
const ink = 0x211d26,
  cream = 0xfff3d9,
  tan = 0xe69339,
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
          ? new T.CylinderGeometry(0.13, 0.5, 1, 7)
          : new T.SphereGeometry(0.5, 10, 7);
  geo = geo.toNonIndexed();
  geo.scale(w, h, d);
  geo.rotateZ(tilt);
  geo.rotateX(pitch);
  geo.translate(x, y, z);
  const color = new T.Color(col);
  const rgb = new Uint8Array(geo.attributes.position.count * 3);
  for (let i = 0; i < rgb.length; i += 3)
    color.toArray().forEach((v, k) => (rgb[i + k] = Math.round(v * 255)));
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
part(head, cream, 0, 0.017, 0.399, 0.123, 0.48, 0.08, 0.08);
part(head, cream, 0, -0.09, 0.45, 0.5, 0.31, 0.34);
part(head, ink, 0, -0.052, 0.6, 0.21, 0.145, 0.115);
part(head, ink, 0, -0.25, 0.464, 0.35, 0.17, 0.1);
part(head, 0xfa7280, 0, -0.32, 0.52, 0.185, 0.21, 0.09);
for (const s of [-1, 1]) {
  const ear = joint(head, "ear" + s, s * 0.33, 0.235, 0);
  part(ear, tan, s * 0.094, 0.19, 0, 0.395, 0.56, 0.25, -s * 0.44, "cone");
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
    0xf6a09a,
    s * 0.09,
    0.165,
    0.118,
    0.185,
    0.27,
    0.135,
    -s * 0.44,
    "cone",
  );
  part(head, ink, s * 0.246, 0.04, 0.367, 0.145, 0.192, 0.086);
  part(head, 0xffffff, s * 0.246 - 0.02, 0.08, 0.407, 0.053, 0.061, 0.028);
  part(head, cream, s * 0.235, 0.184, 0.333, 0.142, 0.046, 0.048, -s * 0.16);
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
  part(body, shirt, 0, 0.38, 0, 0.69, 0.97, 0.45);
  part(body, skin, 0, 0.83, 0, 0.26, 0.38, 0.25);
  const face = joint(body, "face", 0, 1.13, 0);
  part(face, skin, 0, 0, 0.02, 0.72, 0.81, 0.68);
  part(face, hair, 0, 0.145, -0.057, 0.784, 0.737, 0.727);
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
    part(face, ink, s * 0.147, 0.021, 0.34, 0.066, 0.094, 0.035);
    part(face, hair, s * 0.147, 0.119, 0.331, 0.143, 0.029, 0.035, -s * 0.11);
    if (!female) {
      part(face, ink, s * 0.158, 0.02, 0.38, 0.315, 0.27, 0.31, 0, "ring");
      part(face, ink, s * 0.325, 0.046, 0.19, 0.04, 0.044, 0.417, 0, "box");
      part(body, cream, s * 0.155, 0.539, 0.208, 0.024, 0.285, 0.022, 0, "box");
    } else
      part(face, hair, s * 0.344, -0.282, 0.031, 0.13, 1.09, 0.217, s * 0.1);
    const leg = joint(body, "leg" + s, s * 0.155, 0, 0);
    const pants = female ? 0x473b48 : 0x293346;
    part(leg, pants, 0, -0.205, 0, 0.26, 0.566, 0.289);
    const shin = joint(leg, "shin" + s, 0, -0.415, 0);
    part(shin, pants, 0, -0.141, 0, 0.21, 0.419, 0.205);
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
