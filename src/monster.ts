import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// A plum-coloured forest troll with an oversized fist facing the camera.
// Bake the fixed pose into a single draw call per visible monster.
export function monster() {
  const pieces: T.BufferGeometry[] = [];
  const purple = 0x66359c,
    lilac = 0xae73dc,
    peach = 0xf49c60,
    dark = 0x3f1b3d;
  function shape(
    col: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle = 0,
    cone = false,
  ) {
    const g = cone
      ? new T.ConeGeometry(0.5, 1, 12)
      : new T.SphereGeometry(0.5, 14, 10);
    g.scale(w, h, d).rotateZ(angle).translate(x, y, z);
    const c = new T.Color(col);
    const data = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < data.length; i += 3) c.toArray(data, i);
    g.setAttribute("color", new T.BufferAttribute(data, 3));
    pieces.push(g);
  }
  shape(purple, 0, 1.08, 0, 1.54, 1.86, 1.05);
  shape(lilac, 0, 1, 0.32, 1.17, 1.38, 0.55);
  shape(purple, 0, 2, 0, 1.66, 1.35, 1.09);
  for (const s of [-1, 1]) {
    shape(purple, s * 0.42, 0.29, 0, 0.62, 0.65, 0.82);
    shape(0xffc448, s * 0.55, 2.65, 0, 0.39, 0.69, 0.38, -s * 0.34, true);
    shape(0xfffbda, s * 0.315, 2.14, 0.443, 0.49, 0.5, 0.28);
    shape(dark, s * 0.292, 2.135, 0.575, 0.185, 0.254, 0.111);
    shape(dark, s * 0.314, 2.364, 0.565, 0.64, 0.105, 0.16, s * 0.34);
    shape(purple, s * 0.684, 1.24, 0.226, 0.46, 1.024, 0.52, s * 0.38);
  }
  shape(dark, 0, 1.773, 0.478, 0.646, 0.307, 0.157);
  for (const s of [-1, 1])
    shape(0xfff9d4, s * 0.161, 1.777, 0.57, 0.119, 0.19, 0.09, Math.PI, true);
  // Curled index above the thumb, three folded fingers below.
  shape(0xc36843, 0.31, 1.11, 0.714, 1.13, 1.19, 0.67);
  for (const [i, y] of [1.584, 1.16, 0.9, 0.68].entries()) {
    shape(peach, 0.322, y, 0.985, 1.016 - i * 0.055, 0.319, 0.394, -0.04);
    shape(0xe88754, 0.689 - i * 0.03, y, 1.047, 0.333, 0.289, 0.315);
  }
  shape(0xffb378, 0.04, 1.362, 1.186, 0.879, 0.289, 0.34, 0.12);
  shape(0xffd5a5, -0.232, 1.34, 1.336, 0.261, 0.151, 0.057, 0.12);
  const mesh = new T.Mesh(
    mergeGeometries(pieces),
    new T.MeshStandardMaterial({ vertexColors: true }),
  );
  mesh.castShadow = true;
  // Paint the blocked lane directly in front of the fist.
  const canvas = document.createElement("canvas");
  canvas.width = 192;
  canvas.height = 320;
  const c = canvas.getContext("2d")!;
  const fade = c.createLinearGradient(0, 0, 0, 320);
  fade.addColorStop(0, "#ca2137de");
  fade.addColorStop(1, "#e4364400");
  c.fillStyle = fade;
  c.fillRect(0, 0, 192, 320);
  c.fillStyle = "#ffba52";
  for (let y = 0; y < 240; y += 41) {
    c.globalAlpha = 1 - y / 270;
    for (const x of [3, 172]) c.fillRect(x, y, 17, 25);
  }
  c.globalAlpha = 1;
  c.lineCap = "round";
  c.lineWidth = 20;
  c.strokeStyle = "#fff6dc";
  c.beginPath();
  c.moveTo(58, 103);
  c.lineTo(134, 191);
  c.moveTo(58, 191);
  c.lineTo(134, 103);
  c.stroke();
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const warning = new T.Mesh(
    new T.PlaneGeometry(2.12, 3.8),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  );
  warning.rotation.x = -Math.PI / 2;
  warning.position.set(0, 0.032, 1.9);
  mesh.add(warning);
  return mesh;
}
