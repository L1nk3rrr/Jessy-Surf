import * as T from "three";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { writeFile } from "node:fs/promises";

globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend();
  }
};
const shapes = new Map();
const color = (n) => new T.Color(n);
const clamp = (x) => Math.min(1, Math.max(0, x));
const mix = (a, b, t) => color(a).lerp(color(b), clamp(t));
const ink = 0x17171c,
  cream = 0xfff3d9,
  tan = 0xc68140,
  skin = 0xe6a57d;
const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 });
function joint(parent, name, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.name = name;
  g.position.set(x, y, z);
  parent?.add(g);
  return g;
}
function add(parent, geo, paint) {
  const pos = geo.attributes.position,
    rgb = new Uint8Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const c =
      typeof paint === "function"
        ? paint(pos.getX(i), pos.getY(i), pos.getZ(i))
        : color(paint);
    rgb.set(
      c.toArray().map((v) => Math.round(clamp(v) * 255)),
      i * 3,
    );
  }
  geo.setAttribute("color", new T.BufferAttribute(rgb, 3, true));
  if (!shapes.has(parent)) shapes.set(parent, []);
  shapes.get(parent).push(geo);
}
function ball(g, col, x, y, z, w, h, d, angle = 0, pitch = 0) {
  const geo = new T.SphereGeometry(1, 12, 9);
  geo
    .scale(w / 2, h / 2, d / 2)
    .rotateZ(angle)
    .rotateX(pitch)
    .translate(x, y, z);
  add(g, geo, col);
}
function line(g, col, r, ...coords) {
  const curve = new T.CatmullRomCurve3(coords.map((p) => new T.Vector3(...p)));
  add(
    g,
    new T.TubeGeometry(curve, Math.max(6, coords.length * 3), r, 6, false),
    col,
  );
}
// Each ring specifies station, horizontal radius, depth radius and centre offsets.
// Use cubic interpolation to blend the contours of the cheeks, muzzle and ribs.
function loft(
  parent,
  paint,
  rings,
  { along = false, n = 28, steps = 3, deform } = {},
) {
  const positions = [],
    indices = [],
    uv = [];
  const count = (rings.length - 1) * steps;
  const sample = (i, j) =>
    rings[Math.max(0, Math.min(i, rings.length - 1))][j] ?? 0;
  for (let k = 0; k <= count; k++) {
    const i = Math.floor(k / steps),
      t = k / steps - i;
    const [u, w, h, centre, dx] = [0, 1, 2, 3, 4].map((j) => {
      const a = sample(i - 1, j),
        b = sample(i, j),
        c = sample(i + 1, j),
        d = sample(i + 2, j);
      return (
        b +
        0.5 *
          t *
          (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))
      );
    });
    for (let v = 0; v <= n; v++) {
      const a = (v / n - 0.5) * Math.PI * 2;
      const x = dx + Math.max(0.0005, w) * Math.sin(a),
        z = centre + Math.max(0.0005, h) * Math.cos(a);
      const p = along ? [x, z, u] : [x, u, z];
      if (deform) deform(p, a);
      positions.push(...p);
      uv.push(v / n, k / count);
      if (k < count && v < n) {
        const l = k * (n + 1) + v,
          r = l + n + 1;
        indices.push(
          ...(along
            ? [l, r, l + 1, r, r + 1, l + 1]
            : [l, l + 1, r, r, l + 1, r + 1]),
        );
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  add(parent, geo, paint);
}
async function save(root) {
  for (const [g, list] of shapes) g.add(new T.Mesh(mergeGeometries(list), mat));
  shapes.clear();
  const data = await new GLTFExporter().parseAsync(root, { binary: true });
  await writeFile("public/models/" + root.name + ".glb", new Uint8Array(data));
}
const dog = joint(null, "jessie"),
  spine = joint(dog, "spine", 0, 0.56, 0);
const ripple = (x, y, z) =>
  0.014 * Math.sin(x * 77 + y * 54 + z * 28) +
  0.009 * Math.cos(z * 93 + x * 38);
loft(
  spine,
  (x, y, z) => {
    const border = y + 0.09 + 0.09 * Math.sin(z * 4) + ripple(x, y, z);
    const saddle = mix(tan, 0x15191e, (border - 0.1 * Math.max(0, z * 3)) * 25);
    return saddle
      .lerp(
        color(cream),
        clamp((z - 0.37 + x * 0.17 + y * 0.1 + ripple(x, y, z)) * 8) + 0,
      )
      .multiplyScalar(0.82 + 0.46 * y);
  },
  [
    [-0.847, 0.01, 0.012, 0.08],
    [-0.787, 0.22, 0.174, 0.059],
    [-0.66, 0.301, 0.277, 0.04],
    [-0.45, 0.325, 0.31, 0.04],
    [-0.13, 0.304, 0.307, 0.018],
    [0.22, 0.338, 0.349],
    [0.45, 0.36, 0.4, 0.031],
    [0.62, 0.31, 0.375, 0.104],
    [0.74, 0.22, 0.27, 0.15],
    [0.815, 0.01, 0.02, 0.17],
  ],
  { along: true, n: 44, steps: 4 },
);
loft(
  spine,
  (x, y, z) => mix(cream, tan, (0.42 - z) * 8),
  [
    [0.02, 0.29, 0.26, 0.45],
    [0.22, 0.343, 0.315, 0.49],
    [0.36, 0.282, 0.276, 0.538],
    [0.58, 0.22, 0.23, 0.55],
  ],
  { n: 32 },
);
const head = joint(spine, "head", 0, 0.486, 0.56);
loft(
  head,
  (x, y, z) => {
    const eye = Math.exp(
      -168 * ((Math.abs(x) - 0.162) ** 2 + (y - 0.024) ** 2 + (z - 0.246) ** 2),
    );
    const cheeks = clamp(
      (-y - 0.056 - 0.055 * z + 0.1 * Math.abs(x) + ripple(x, y, z) * 0.4) * 14,
    );
    const face = mix(tan, 0x321f18, eye * 1.18);
    face.lerp(color(cream), cheeks);
    face.lerp(
      color(0x513524),
      clamp((z - 0.397) * 5) * clamp((y + 0.165) * 11),
    );
    return face.multiplyScalar(0.94 + y * 0.27);
  },
  [
    [-0.34, 0.005, 0.01, 0.03],
    [-0.27, 0.23, 0.2, 0.04],
    [-0.12, 0.335, 0.283, 0.031],
    [0.015, 0.348, 0.285, 0.022],
    [0.145, 0.3, 0.24, 0.013],
    [0.21, 0.268, 0.2, -0.009],
    [0.255, 0.217, 0.151, -0.049],
    [0.313, 0.162, 0.126, -0.076],
    [0.406, 0.137, 0.105, -0.095],
    [0.522, 0.113, 0.083, -0.093],
    [0.556, 0.07, 0.058, -0.085],
    [0.562, 0.005, 0.005, -0.085],
  ],
  { along: true, n: 52, steps: 4 },
);
// Tapered lower jaw and lip line.
ball(head, cream, 0, -0.214, 0.258, 0.33, 0.138, 0.48, 0, 0.03);
ball(head, 0x361d1e, 0, -0.192, 0.357, 0.283, 0.079, 0.364);
ball(head, 0xcf6a73, 0, -0.245, 0.48, 0.126, 0.095, 0.191, 0, 0.54);
loft(
  head,
  0x191819,
  [
    [-0.156, 0.009, 0.014, 0.543],
    [-0.12, 0.068, 0.054, 0.555],
    [-0.07, 0.098, 0.067, 0.556],
    [-0.031, 0.088, 0.059, 0.553],
    [-0.015, 0.046, 0.032, 0.55],
    [-0.011, 0.001, 0.001, 0.55],
  ],
  { n: 20 },
);
for (const s of [-1, 1]) {
  const ear = joint(head, "ear" + s, s * 0.203, 0.165, -0.062);
  loft(
    ear,
    (x, y, z) => {
      const inside =
        clamp((z + 0.009) * 60) *
        clamp((0.386 - y) * 20) *
        clamp((y - 0.036) * 14);
      return mix(y > 0.32 ? 0x9b622f : tan, 0x532c20, inside).lerp(
        color(0xd89881),
        inside * clamp((y - 0.09) * 5) * 0.8,
      );
    },
    [
      [-0.06, 0.094, 0.069],
      [0.04, 0.159, 0.079, 0, s * 0.029],
      [0.14, 0.161, 0.076, 0.008, s * 0.075],
      [0.26, 0.119, 0.058, -0.004, s * 0.148],
      [0.353, 0.072, 0.036, -0.018, s * 0.207],
      [0.397, 0.037, 0.023, -0.026, s * 0.232],
      [0.408, 0.002, 0.003, -0.03, s * 0.241],
    ],
    {
      n: 26,
      deform: (p, a) => {
        if (Math.cos(a) > 0) p[2] -= 0.054 * Math.cos(a) ** 3;
      },
    },
  );
  line(
    head,
    0x613618,
    0.007,
    [s * 0.105, 0.036, 0.258],
    [s * 0.159, 0.082, 0.231],
    [s * 0.222, 0.047, 0.186],
  );
  ball(head, 0x251916, s * 0.16, 0.028, 0.226, 0.139, 0.108, 0.073, s * 0.15);
  ball(head, 0x583a26, s * 0.16, 0.027, 0.248, 0.096, 0.092, 0.042);
  ball(head, 0x0d1016, s * 0.158, 0.031, 0.257, 0.089, 0.084, 0.037);
  ball(head, 0xffffff, s * 0.146, 0.052, 0.275, 0.023, 0.022, 0.011);
  ball(head, 0x050404, s * 0.056, -0.081, 0.609, 0.043, 0.029, 0.019, -s * 0.2);
  line(
    head,
    0x31201a,
    0.008,
    [s * 0.115, -0.164, 0.415],
    [s * 0.153, -0.15, 0.315],
    [s * 0.19, -0.137, 0.234],
  );
  for (const f of [-1, 1]) {
    const upper = joint(
      spine,
      "paw" + s + "x" + f,
      s * (f < 0 ? 0.227 : 0.209),
      -0.035,
      f * (f < 0 ? 0.584 : 0.515),
    );
    const rear = f === -1;
    loft(
      upper,
      (x, y, z) =>
        mix(tan, 0x916232, clamp(y + 0.25)).lerp(
          color(cream),
          rear ? clamp((-z - 0.05) * 6) : 0,
        ),
      [
        [-0.308, 0.054, 0.061, rear ? 0.052 : -0.048],
        [-0.234, 0.091, 0.101, rear ? 0.067 : -0.027],
        [-0.103, rear ? 0.153 : 0.116, rear ? 0.248 : 0.136, 0.012],
        [0.035, rear ? 0.152 : 0.115, rear ? 0.236 : 0.139],
        [0.157, 0.092, 0.13],
        [0.207, 0.002, 0.003],
      ],
      { n: 16 },
    );
    const lower = joint(
      upper,
      "wrist" + s + "x" + f,
      0,
      -0.255,
      rear ? 0.06 : -0.04,
    );
    loft(
      lower,
      (x, y) => mix(tan, cream, (-y - 0.06) * 14),
      [
        [-0.22, 0.058, 0.071],
        [-0.14, 0.066, 0.071, rear ? -0.067 : 0.016],
        [-0.06, 0.077, 0.077, rear ? -0.039 : 0.009],
        [0.025, 0.081, 0.084],
        [0.063, 0.01, 0.01],
      ],
      { n: 16 },
    );
    ball(lower, cream, 0, -0.209, 0.033, 0.175, 0.126, 0.234);
    for (let k = -1; k <= 1; k++)
      ball(
        lower,
        cream,
        k * 0.05,
        -0.221,
        0.105 - 0.015 * Math.abs(k),
        0.073,
        0.087,
        0.107,
      );
  }
}
// Sweep a single tapered plume over the hindquarters.
const tail = joint(spine, "tail", 0, 0.064, -0.76);
const arc = new T.CatmullRomCurve3(
  [
    [0, 0, 0],
    [0, 0.135, -0.211],
    [0, 0.39, -0.248],
    [0, 0.565, -0.102],
    [0, 0.586, 0.117],
    [0, 0.511, 0.256],
  ].map((p) => new T.Vector3(...p)),
);
const plume = new T.TubeGeometry(arc, 34, 1, 24, false);
const verts = plume.attributes.position;
for (let i = 0; i < verts.count; i++) {
  const t = plume.attributes.uv.getX(i);
  const p = arc.getPointAt(t);
  const v = new T.Vector3().fromBufferAttribute(verts, i).sub(p);
  const radius = 0.093 + 0.053 * Math.sin(t * Math.PI) - 0.092 * t ** 8;
  v.multiplyScalar(radius * (1 + 0.045 * Math.sin(i * 12))).add(p);
  verts.setXYZ(i, v.x, v.y, v.z);
}
plume.computeVertexNormals();
add(tail, plume, (x, y, z) =>
  mix(tan, cream, (y - 0.22) * 2 + z * 2).lerp(
    color(ink),
    clamp((0.19 - y) * 6),
  ),
);
// Short tapered guard hairs follow the surface normals around the ruff,
// cheeks and plume. Bake them into the same meshes as the moving joints.
function guardHairs(parent, geo, count, reach) {
  const points = [],
    normals = [],
    tints = [],
    uv = [],
    indices = [];
  const { position, normal, color } = geo.attributes;
  let state = 3281;
  const random = () =>
    (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < count; i++) {
    const k = Math.floor((random() * geo.index.count) / 3) * 3;
    const base = new T.Vector3(),
      out = new T.Vector3(),
      tint = new T.Vector3();
    const a = random(),
      b = (1 - a) * random();
    for (const [offset, w] of [a, b, 1 - a - b].entries()) {
      const vertex = geo.index.getX(k + offset);
      for (const [value, attr] of [
        [base, position],
        [out, normal],
        [tint, color],
      ])
        value.addScaledVector(
          new T.Vector3().fromBufferAttribute(attr, vertex),
          w,
        );
    }
    if (parent === head && base.z > 0.165) continue;
    out.normalize();
    const width = new T.Vector3()
      .crossVectors(out, new T.Vector3(0, 1, 0.3))
      .normalize()
      .multiplyScalar(0.004 + 0.005 * random());
    const direction = out
      .clone()
      .multiplyScalar(0.48)
      .add(new T.Vector3(0, -0.52, -0.65));
    if (parent === tail)
      direction
        .set(0, -base.z - 0.09, base.y - 0.31)
        .normalize()
        .addScaledVector(out, 0.45);
    const tip = base
      .clone()
      .addScaledVector(direction, reach * (0.42 + 0.58 * random()));
    const j = points.length / 3;
    for (const p of [base.clone().sub(width), base.clone().add(width), tip]) {
      points.push(...p.toArray());
      normals.push(...out.toArray());
      uv.push(random() * 0.1, random() * 0.1);
      tints.push(
        ...tint
          .toArray()
          .map((c) => Math.round(255 * clamp(c * (p === tip ? 1.18 : 0.82)))),
      );
    }
    indices.push(j, j + 1, j + 2, j + 2, j + 1, j);
  }
  const hairs = new T.BufferGeometry();
  for (const [name, data, size] of [
    ["position", points, 3],
    ["normal", normals, 3],
    ["uv", uv, 2],
  ])
    hairs.setAttribute(name, new T.Float32BufferAttribute(data, size));
  hairs.setAttribute(
    "color",
    new T.BufferAttribute(new Uint8Array(tints), 3, true),
  );
  hairs.setIndex(indices);
  shapes.get(parent).push(hairs);
}
guardHairs(head, shapes.get(head)[0], 850, 0.046);
guardHairs(spine, shapes.get(spine)[1], 580, 0.058);
guardHairs(spine, shapes.get(spine)[0], 760, 0.052);
guardHairs(tail, plume, 680, 0.083);
await save(dog);

for (const female of [false, true]) {
  const root = joint(null, female ? "anya" : "slavik");
  const body = joint(root, "body", 0, 1.1, 0);
  const shirt = female ? 0x201c29 : 0x928984,
    hair = female ? 0x633f2e : 0x36231c;
  const pants = female ? 0x564549 : 0x2a303b;
  const torso = female ? 0.86 : 1;
  loft(
    body,
    (x, y, z) =>
      !female && z > 0.07 && Math.abs(x) < 0.096 + y * 0.055
        ? color(0x143772)
        : color(shirt),
    [
      [-0.074, 0.221, 0.15],
      [0.027, 0.255, 0.183],
      [0.07, 0.26, 0.183],
      [0.095, 0.252, 0.175],
      [0.197, 0.268, 0.185],
      [0.25, 0.25, 0.175],
      [0.4, 0.258, 0.174],
      [0.57, 0.289, 0.199, 0.01],
      [0.69, 0.303, 0.16],
      [0.73, 0.266, 0.144],
      [0.78, 0.122, 0.115],
      [0.79, 0.084, 0.093],
    ],
    {
      n: 40,
      deform: (p, a) => {
        p[0] *= torso;
        if (female && p[1] < 0.155) {
          p[0] *= 0.86;
          p[2] *= 0.78;
        }
        p[2] += 0.008 * Math.cos(a * 11 + p[1] * 9);
      },
    },
  );
  loft(
    body,
    skin,
    [
      [0.732, 0.115, 0.104],
      [0.863, 0.099, 0.098, 0.01],
      [0.95, 0.104, 0.096, 0.033],
    ],
    { n: 16 },
  );
  const face = joint(body, "face", 0, 1.03, 0.036);
  face.scale.setScalar(female ? 0.96 : 1);
  // Sculpt the orbital sockets, cheekbones and bridge into the head surface.
  loft(
    face,
    (x, y, z) => {
      const tint = mix(
        skin,
        0xb05d47,
        Math.exp(-500 * ((Math.abs(x) - 0.096) ** 2 + (y + 0.048) ** 2)) * 0.48,
      );
      if (!female)
        tint.lerp(
          color(0x593e32),
          clamp((-y - 0.105 + 0.32 * Math.abs(x)) * 12) * 0.76,
        );
      return tint;
    },
    [
      [-0.185, 0.012, 0.034, 0.092],
      [-0.172, 0.063, 0.078, 0.073],
      [-0.13, female ? 0.098 : 0.12, 0.122, 0.038],
      [-0.086, 0.132, 0.149, 0.012],
      [-0.023, 0.148, 0.158, 0.001],
      [0.045, 0.151, 0.161],
      [0.104, 0.151, 0.158, -0.003],
      [0.165, 0.122, 0.136, -0.016],
      [0.205, 0.068, 0.084, -0.016],
      [0.22, 0.004, 0.005],
    ],
    {
      n: 42,
      steps: 4,
      deform: (p, a) => {
        if (Math.cos(a) < 0) return;
        const x = Math.abs(p[0]),
          y = p[1],
          g = (u, v, w, h) =>
            Math.exp(-(((x - u) / w) ** 2 + ((y - v) / h) ** 2));
        p[2] +=
          0.063 * g(0, -0.045, 0.023, 0.04) +
          0.024 * g(0, 0.01, 0.021, 0.061) -
          0.017 * g(0.063, 0.006, 0.04, 0.019) +
          0.014 * g(0.062, 0.04, 0.053, 0.019) +
          0.015 * g(0.084, -0.037, 0.041, 0.039);
      },
    },
  );
  for (const s of [-1, 1]) {
    ball(face, skin, s * 0.15, -0.019, -0.01, 0.047, 0.096, 0.061, s * 0.16);
    ball(face, 0xac6352, s * 0.158, -0.019, 0.011, 0.021, 0.064, 0.019);
    ball(
      face,
      0xf4decb,
      s * 0.062,
      0.004,
      0.14,
      0.074,
      0.028,
      0.022,
      s * 0.065,
    );
    ball(face, 0x42322b, s * 0.06, 0.004, 0.15, 0.027, 0.028, 0.011);
    ball(face, ink, s * 0.06, 0.006, 0.155, 0.018, 0.019, 0.009);
    ball(face, cream, s * 0.06 - 0.005, 0.01, 0.159, 0.007, 0.007, 0.004);
    line(
      face,
      hair,
      0.004,
      [s * 0.029, 0.002, 0.156],
      [s * 0.06, 0.018, 0.154],
      [s * 0.096, 0.008, 0.137],
    );
    line(
      face,
      hair,
      female ? 0.006 : 0.008,
      [s * 0.026, 0.041, 0.171],
      [s * 0.07, 0.055, 0.156],
      [s * 0.112, 0.04, 0.122],
    );
    ball(face, 0x8c4f39, s * 0.016, -0.065, 0.182, 0.014, 0.006, 0.013);
    line(
      face,
      female ? 0x953f43 : 0x8b5041,
      0.006,
      [0, -0.103, 0.166],
      [s * 0.023, -0.102, 0.165],
      [s * 0.052, -0.096, 0.153],
    );
    if (!female) {
      line(
        face,
        ink,
        0.008,
        [s * 0.012, 0.025, 0.193],
        [s * 0.027, 0.038, 0.193],
        [s * 0.105, 0.036, 0.17],
        [s * 0.113, 0.018, 0.168],
        [s * 0.097, -0.027, 0.175],
        [s * 0.038, -0.03, 0.19],
        [s * 0.012, 0.025, 0.193],
      );
      line(
        face,
        ink,
        0.007,
        [s * 0.112, 0.025, 0.17],
        [s * 0.158, 0.018, 0.07],
        [s * 0.16, 0.01, -0.02],
      );
    }
  }
  if (!female)
    line(
      face,
      ink,
      0.007,
      [-0.018, 0.021, 0.193],
      [0, 0.028, 0.194],
      [0.018, 0.021, 0.193],
    );
  ball(face, hair, 0, 0.074, -0.057, 0.325, 0.34, 0.29);
  for (let k = 0; k < 13; k++) {
    const t = k / 12,
      x = (t - 0.5) * 0.277;
    const side = female ? (t < 0.48 ? -1 : 1) : 1;
    line(
      face,
      mix(hair, 0x996c49, 0.08 + (k % 4) * 0.06),
      0.022,
      [x, 0.122 - 0.045 * Math.abs(t - 0.5), 0.107 - 0.04 * Math.abs(t - 0.5)],
      [x - 0.025 * side, 0.193 + 0.032 * Math.sin(t * 3), 0.076],
      [x * 0.75 - 0.04 * side, 0.221, -0.018],
      [x, 0.147, -0.129],
    );
    if (female) {
      line(
        face,
        mix(hair, 0xb87e53, (k % 4) * 0.12),
        0.04,
        [x, 0.11, -0.116],
        [x * 1.1, 0.015, -0.176],
        [x * 1.2, -0.25, -0.211],
        [x * 1.39, -0.52, -0.274],
        [x * 1.22, -0.74 + 0.05 * Math.sin(k), -0.25],
      );
    }
  }
  if (female) {
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++)
        line(
          face,
          mix(hair, 0x98603f, i * 0.18),
          0.027,
          [s * 0.093, 0.18, 0.07],
          [s * (0.146 + i * 0.01), 0.02, 0.049],
          [s * (0.155 + i * 0.016), -0.21, 0.044],
          [s * (0.188 + i * 0.022), -0.39, 0.15],
          [s * 0.169, -0.62 + i * 0.036, 0.18],
        );
    for (const y of [-0.16, -0.036]) {
      loft(
        body,
        (x, v) =>
          mix(
            cream,
            0xe29d88,
            Math.sin(x * 165) * Math.sin(v * 94) > 0.96 ? 0.72 : 0,
          ),
        [
          [y - 0.08, 0.307, 0.234],
          [y - 0.07, 0.316, 0.242],
          [y + 0.054, 0.265, 0.194],
          [y + 0.16, 0.22, 0.17],
        ],
        {
          n: 54,
          deform: (p, a) => {
            const fold = 1 + 0.071 * Math.sin(a * 14);
            p[0] *= fold;
            p[2] *= fold;
            p[1] += 0.012 * Math.sin(7 * a);
          },
        },
      );
    }
  } else {
    loft(body, 0x736b6a, [
      [0.386, 0.021, 0.026, -0.197],
      [0.47, 0.157, 0.081, -0.196],
      [0.654, 0.238, 0.14, -0.132],
      [0.783, 0.207, 0.158, -0.082],
      [0.805, 0.158, 0.132, -0.069],
    ]);
    for (const s of [-1, 1]) {
      line(
        body,
        0xded7c7,
        0.008,
        [s * 0.106, 0.056, 0.162],
        [s * 0.116, 0.423, 0.157],
        [s * 0.131, 0.634, 0.18],
        [s * 0.129, 0.753, 0.118],
      );
      line(
        body,
        cream,
        0.008,
        [s * 0.15, 0.706, 0.157],
        [s * 0.166, 0.593, 0.18],
        [s * 0.162, 0.48, 0.187],
      );
    }
  }
  for (const s of [-1, 1]) {
    const thigh = joint(body, "leg" + s, s * 0.124, 0, 0);
    const width = female ? 0.8 : 1;
    loft(
      thigh,
      pants,
      [
        [-0.55, 0.085, 0.085],
        [-0.46, 0.096, 0.104],
        [-0.26, 0.112, 0.127],
        [-0.085, 0.129, 0.15],
        [0.049, 0.135, 0.136],
        [0.09, 0.076, 0.073],
      ],
      {
        n: 16,
        deform: (p) => {
          p[0] *= width;
        },
      },
    );
    const shin = joint(thigh, "shin" + s, 0, -0.498, 0);
    loft(
      shin,
      pants,
      [
        [-0.49, 0.066, 0.073],
        [-0.438, 0.072, 0.077],
        [-0.42, 0.082, 0.084],
        [-0.299, 0.083, 0.086, -0.013],
        [-0.172, 0.099, 0.105, -0.023],
        [-0.046, 0.089, 0.092],
        [0.038, 0.089, 0.099],
      ],
      {
        n: 16,
        deform: (p) => {
          p[0] *= width;
        },
      },
    );
    const shoe = joint(shin, "shoe" + s, 0, -0.481, 0);
    loft(
      shoe,
      cream,
      [
        [-0.118, 0.062, 0.141, 0.064],
        [-0.098, 0.089, 0.171, 0.071],
        [-0.063, 0.087, 0.164, 0.065],
        [-0.028, 0.081, 0.129, 0.033],
        [0.029, 0.073, 0.085],
        [0.056, 0.067, 0.067],
      ],
      { n: 16 },
    );
    line(
      shoe,
      female ? 0xdbb39b : 0x233d58,
      0.012,
      [s * 0.075, -0.023, 0.003],
      [s * 0.085, -0.067, 0.095],
      [s * 0.063, -0.051, 0.15],
    );
    const upper = joint(body, "arm" + s, s * (female ? 0.24 : 0.292), 0.666, 0);
    const aw = female ? 0.74 : 1;
    loft(
      upper,
      shirt,
      [
        [-0.43, 0.067, 0.071],
        [-0.373, 0.093, 0.092],
        [-0.228, 0.1, 0.101],
        [-0.079, 0.108, 0.107],
        [0.008, 0.097, 0.097],
        [0.075, 0.046, 0.048],
        [0.077, 0.002, 0.002],
      ],
      {
        n: 16,
        deform: (p) => {
          p[0] *= aw;
          p[2] *= aw;
        },
      },
    );
    const elbow = joint(upper, "elbow" + s, 0, -0.391, 0);
    loft(
      elbow,
      shirt,
      [
        [-0.354, 0.066, 0.061],
        [-0.299, 0.066, 0.071],
        [-0.285, 0.081, 0.081],
        [-0.183, 0.083, 0.087],
        [-0.029, 0.088, 0.092],
        [0.051, 0.08, 0.08],
      ],
      {
        n: 16,
        deform: (p) => {
          p[0] *= aw;
          p[2] *= aw;
        },
      },
    );
    ball(elbow, skin, 0, -0.409, 0.004, 0.095, 0.173, 0.124);
    ball(elbow, skin, -s * 0.038, -0.412, 0.048, 0.048, 0.101, 0.049);
    if (!female && s === 1) {
      const towel = joint(elbow, "towel", 0, -0.415, 0);
      loft(
        towel,
        (x, y) => color(y < -0.42 && y > -0.456 ? 0x399a9a : cream),
        [
          [-0.53, 0.135, 0.055],
          [-0.429, 0.13, 0.048],
          [-0.193, 0.104, 0.058],
          [0.015, 0.067, 0.043],
          [0.043, 0.031, 0.023],
        ],
        {
          deform: (p, a) => {
            p[2] += 0.032 * Math.sin(4 * a);
            p[1] += 0.019 * Math.sin(a * 3);
          },
        },
      );
    } else if (!female) {
      ball(elbow, ink, 0, -0.332, 0, 0.159, 0.055, 0.148);
    }
  }
  await save(root);
}
