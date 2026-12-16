import * as T from "three";
import { altitude, isWall, laneWidth, treats } from "./course";
import type { Run } from "./game";

// One shared atlas for the coin replacements, including the gold rim.
function token() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 192;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#ffdf76";
  c.strokeStyle = "#ffac26";
  c.lineWidth = 7;
  c.beginPath();
  c.arc(96, 96, 88, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.font = "126px system-ui";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText("💩", 96, 101);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return new T.SpriteMaterial({ map, alphaTest: 0.1 });
}

export function bonus(scene: T.Scene) {
  const icon = token();
  const pool = Array.from({ length: 12 }, () => {
    const sprite = new T.Sprite(icon);
    sprite.scale.setScalar(1.05);
    scene.add(sprite);
    return sprite;
  });
  const aura = new T.Group();
  const mask = document.createElement("canvas");
  mask.width = mask.height = 192;
  const ctx = mask.getContext("2d")!;
  const spectrum = ctx.createConicGradient(0, 96, 96);
  for (let i = 0; i <= 12; i++)
    spectrum.addColorStop(i / 12, "hsl(" + i * 30 + " 100% 58%)");
  ctx.fillStyle = spectrum;
  ctx.fillRect(0, 0, 192, 192);
  ctx.globalCompositeOperation = "destination-in";
  const fade = ctx.createRadialGradient(96, 96, 0, 96, 96, 96);
  fade.addColorStop(0, "#0000");
  fade.addColorStop(0.4, "#0002");
  fade.addColorStop(0.59, "#000c");
  fade.addColorStop(1, "#0000");
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 192, 192);
  const map = new T.CanvasTexture(mask);
  map.colorSpace = T.SRGBColorSpace;
  const halo = new T.Sprite(new T.SpriteMaterial({ map, depthWrite: false }));
  halo.scale.set(2.5, 2.7, 1);
  aura.add(halo);
  const ribbon = new T.PlaneGeometry(1.02, 2.1, 7, 10);
  const paint = [];
  for (let i = 0; i < ribbon.attributes.position.count; i++) {
    const uv = ribbon.attributes.uv;
    const c = new T.Color().setHSL(uv.getX(i) * 0.83, 1, 0.59);
    paint.push(c.r, c.g, c.b, 0.72 * uv.getY(i));
  }
  ribbon.setAttribute("color", new T.Float32BufferAttribute(paint, 4));
  const trail = new T.Mesh(
    ribbon,
    new T.MeshBasicMaterial({
      transparent: true,
      vertexColors: true,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  trail.rotation.x = -Math.PI / 2;
  trail.position.set(0, -0.58, 1.64);
  aura.add(trail);
  const glow = new T.PointLight(0xffcc00, 0, 4);
  glow.position.y = 1;
  aura.add(glow);
  scene.add(aura);
  return (run: Run) => {
    let used = 0;
    for (const row of run.rows) {
      if (row.skipped) continue;
      const trail = treats(row);
      for (let i = 0; i < trail.length; i++) {
        const z = run.distance - row.at - trail[i].offset;
        if (z < -52 || z > 4 || row.eaten & (1 << i)) continue;
        const sprite = pool[used++];
        sprite.visible = true;
        sprite.position.set(
          trail[i].lane * laneWidth,
          (isWall(row) ? altitude : 0) +
            0.85 +
            0.11 * Math.sin(run.distance + i),
          z,
        );
      }
    }
    for (let i = used; i < pool.length; i++) pool[i].visible = false;
    aura.visible = run.rainbow > 0;
    if (!aura.visible) return;
    aura.position.set(
      run.x * laneWidth,
      run.y + 0.78 + (run.carry ? 1.09 : 0),
      0,
    );
    glow.intensity = 4;
    glow.color.setHSL((run.distance * 0.06) % 1, 1, 0.57);
    halo.material.rotation = run.distance * 0.18;
    const vertices = ribbon.attributes.position;
    for (let i = 0; i < vertices.count; i++) {
      const t = 1 - ribbon.attributes.uv.getY(i);
      vertices.setZ(i, 0.1 * t * Math.sin(10 * t - run.distance));
      vertices.setX(i, (ribbon.attributes.uv.getX(i) - 0.5) * (1 - t * 0.58));
    }
    vertices.needsUpdate = true;
  };
}
