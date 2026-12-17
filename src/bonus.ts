import * as T from "three";
import { boneHeight, boneTrail, laneWidth, snackHeight, treats, type Bone } from "./course";
import type { Run } from "./game";

// One shared atlas for the coin replacements, including the gold rim.
function token(letter = "") {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 192;
  const c = canvas.getContext("2d")!;
  c.fillStyle = letter ? "#1d5468" : "#ffdf76";
  c.strokeStyle = letter ? "#8fffea" : "#ffac26";
  c.lineWidth = 7;
  c.beginPath();
  c.arc(96, 96, 88, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.font = "126px system-ui";
  c.textAlign = "center";
  c.textBaseline = "middle";
  if (letter) {
    c.fillStyle = "#fffbd8";
    c.font = "900 112px system-ui";
  }
  c.fillText(letter || "💩", 96, 101);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return new T.SpriteMaterial({ map, alphaTest: 0.1 });
}

export function bonus(scene: T.Scene) {
  const icon = token();
  const letters = new Map<string, T.SpriteMaterial>();
  const badge = new T.Sprite(icon);
  badge.scale.setScalar(1.16);
  scene.add(badge);
  const pool = Array.from({ length: 32 }, () => {
    const sprite = new T.Sprite(icon);
    sprite.scale.setScalar(1.05);
    scene.add(sprite);
    return sprite;
  });
  const flightPool = Array.from({ length: 21 }, () => {
    const sprite = new T.Sprite(icon);
    sprite.scale.setScalar(0.9);
    scene.add(sprite);
    return sprite;
  });
  let activeBone: Bone | undefined;
  let flightTrail: ReturnType<typeof boneTrail> = [];
  // Camera-facing half rainbow. No lower arc or rotating halo around Jessie.
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 176;
  const ctx = canvas.getContext("2d")!;
  const colors = [
    "#ff414c",
    "#ff8828",
    "#ffdb37",
    "#47d575",
    "#27bfff",
    "#4660eb",
    "#ae4bde",
  ];
  ctx.lineWidth = 14;
  colors.forEach((color, i) => {
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.arc(160, 150, 139 - i * 13, Math.PI, 2 * Math.PI);
    ctx.stroke();
  });
  for (const x of [59, 261]) {
    ctx.fillStyle = "#fff";
    for (const [dx, dy, r] of [
      [-30, 0, 20],
      [0, -9, 29],
      [30, 0, 20],
    ]) {
      ctx.beginPath();
      ctx.arc(x + dx, 149 + dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const archMap = new T.CanvasTexture(canvas);
  archMap.colorSpace = T.SRGBColorSpace;
  const rainbow = new T.Sprite(
    new T.SpriteMaterial({ map: archMap, depthWrite: false }),
  );
  rainbow.scale.set(1.28, 0.704, 1);
  scene.add(rainbow);
  return (run: Run) => {
    if (run.phase === "caught") {
      badge.visible = rainbow.visible = false;
      for (const sprite of pool) sprite.visible = false;
      for (const sprite of flightPool) sprite.visible = false;
      return;
    }
    const { at, lane, letter } = run.hunt;
    badge.visible = !!at;
    if (at) {
      if (!letters.has(letter)) letters.set(letter, token(letter));
      badge.material = letters.get(letter)!;
      badge.position.set(
        lane * laneWidth,
        1.08 + 0.12 * Math.sin(run.distance * 0.55),
        run.distance - at,
      );
    }
    let used = 0;
    for (const row of run.rows) {
      if (row.skipped) continue;
      const trail = treats(row);
      for (let i = 0; i < trail.length; i++) {
        const z = run.distance - row.at - trail[i].offset;
        if (used >= pool.length || z < -52 || z > 4 || row.eaten & (1 << i)) continue;
        const sprite = pool[used++];
        sprite.visible = true;
        sprite.scale.setScalar(0.82);
        const height = 0.51 + snackHeight(row, trail[i].offset);
        sprite.position.set(
          trail[i].lane * laneWidth,
          height + 0.11 * Math.sin(run.distance + i),
          z,
        );
      }
    }
    for (let i = used; i < pool.length; i++) pool[i].visible = false;
    if (run.activeBone !== activeBone) {
      activeBone = run.activeBone;
      flightTrail = activeBone ? boneTrail(activeBone) : [];
    }
    for (let i = 0; i < flightPool.length; i++) {
      const sprite = flightPool[i], treat = flightTrail[i];
      sprite.visible = false;
      if (!activeBone || !treat || activeBone.eaten & (1 << i)) continue;
      const { at, lane } = treat;
      const z = run.distance - at;
      sprite.visible = z >= -52 && z <= 4;
      if (sprite.visible)
        sprite.position.set(lane * laneWidth, boneHeight(activeBone, at) + 0.45, z);
    }
    rainbow.visible = run.rainbow > 0;
    rainbow.position.set(
      run.x * laneWidth + 1.08,
      run.y + 1.56 + (run.carry ? 0.75 : 0) - run.slideDepth * 0.25,
      0.65,
    );
  };
}
