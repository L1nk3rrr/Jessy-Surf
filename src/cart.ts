import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// A compact park utility cart with a canopy, lamps and a striped front buffer.
export function parkCart() {
  const parts: T.BufferGeometry[] = [];
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    tilt = 0,
  ) {
    const g = new T.BoxGeometry(w, h, d).rotateZ(tilt).translate(x, y, z);
    const c = new T.Color(color);
    const pixels = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < pixels.length; i += 3) c.toArray(pixels, i);
    g.setAttribute("color", new T.BufferAttribute(pixels, 3));
    parts.push(g);
  }
  const dark = 0x203138,
    paint = 0xf97825,
    white = 0xfff0cc;
  box(0, 0.64, 0, 1.77, 0.68, 1.69, paint);
  box(0, 0.48, 0.89, 1.85, 0.23, 0.17, dark);
  box(0, 1.37, -0.55, 1.62, 0.92, 0.16, 0x35616b);
  box(0, 1.16, -0.16, 1.38, 0.49, 0.25, dark);
  box(0, 1.98, 0, 1.95, 0.16, 1.85, paint);
  box(0, 2.14, 0, 0.33, 0.2, 0.3, 0xffbf22);
  for (const s of [-1, 1]) {
    for (const z of [-0.57, 0.57]) {
      box(s * 0.81, 0.32, z, 0.32, 0.61, 0.53, 0x202229);
      box(s * 0.79, 1.45, z, 0.089, 1, 0.092, dark);
    }
    box(s * 0.59, 0.78, 0.86, 0.37, 0.18, 0.1, white);
    for (let i = 0; i < 3; i++)
      box(
        s * (0.19 + 0.26 * i),
        0.48,
        0.99,
        0.14,
        0.21,
        0.03,
        0xffd34d,
        -s * 0.43,
      );
  }
  const mesh = new T.Mesh(
    mergeGeometries(parts),
    new T.MeshStandardMaterial({ vertexColors: true }),
  );
  mesh.castShadow = true;
  return mesh;
}
