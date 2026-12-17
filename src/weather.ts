import * as T from "three";
import { seeded } from "./course";

const scoreInterval = 10_000;
const transitionPoints = 1_000;

const conditions = [
  { sky: 1, azimuth: -11, elevation: 14, sun: 2.4, sunColor: 0xffe2b3, ambient: 1.56, fill: 0.83, fog: 0.025, fogColor: 0xd7e2d4, rain: 0 },
  { sky: 0.68, azimuth: -5, elevation: 16, sun: 0.82, sunColor: 0xc3d5ee, ambient: 1.2, fill: 0.72, fog: 0.041, fogColor: 0xa2b4c1, rain: 0.62 },
  { sky: 0.72, azimuth: 13, elevation: 8, sun: 2.15, sunColor: 0xffa767, ambient: 1.23, fill: 0.71, fog: 0.039, fogColor: 0xc5ac9e, rain: 0 },
  { sky: 0.32, azimuth: 7, elevation: 15, sun: 0.55, sunColor: 0xa4baff, ambient: 0.96, fill: 0.63, fog: 0.047, fogColor: 0x7d93ad, rain: 0.31 },
  { sky: 0.9, azimuth: -13, elevation: 8, sun: 1.85, sunColor: 0xffc690, ambient: 1.48, fill: 0.81, fog: 0.028, fogColor: 0xd7d8ca, rain: 0 },
];

export function valleyWeather(
  scene: T.Scene,
  fog: T.FogExp2,
  sun: T.DirectionalLight,
  ambient: T.HemisphereLight,
  fill: T.DirectionalLight,
) {
  const random = seeded(913);
  const drops = Array.from({ length: 270 }, () => ({
    x: (random() - 0.5) * 31,
    y: random() * 12,
    z: random() * 51,
    length: 0.14 + random() * 0.36,
  }));
  const lines = new Float32Array(drops.length * 6);
  const geometry = new T.BufferGeometry();
  const positions = new T.BufferAttribute(lines, 3).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute("position", positions);
  const material = new T.LineBasicMaterial({
    color: 0xc6def2,
    transparent: true,
    depthWrite: false,
  });
  const rain = new T.LineSegments(geometry, material);
  rain.frustumCulled = false;
  rain.visible = false;
  scene.add(rain);

  for (const [i, drop] of drops.entries()) {
    lines[i * 6] = drop.x;
    lines[i * 6 + 3] = drop.x - 0.075;
  }

  const mix = T.MathUtils.lerp;
  const color = new T.Color();
  let appliedScore = -1;
  let appliedTime = -1;
  let appliedDistance = -1;

  return (distance: number, score: number, elapsed: number) => {
    if (score !== appliedScore) {
      appliedScore = score;
      const interval = Math.floor(score / scoreInterval);
      const current = conditions[interval % conditions.length];
      const previous = interval ? conditions[(interval - 1) % conditions.length] : current;
      const t = T.MathUtils.smoothstep(score % scoreInterval, 0, transitionPoints);
      scene.backgroundIntensity = mix(previous.sky, current.sky, t);
      sun.intensity = mix(previous.sun, current.sun, t);
      sun.position.set(
        mix(previous.azimuth, current.azimuth, t),
        mix(previous.elevation, current.elevation, t),
        -5,
      );
      ambient.intensity = mix(previous.ambient, current.ambient, t);
      fill.intensity = mix(previous.fill, current.fill, t);
      sun.color.setHex(previous.sunColor).lerp(color.setHex(current.sunColor), t);
      fog.color.setHex(previous.fogColor).lerp(color.setHex(current.fogColor), t);
      fog.density = mix(previous.fog, current.fog, t);
      material.opacity = mix(previous.rain, current.rain, t);
      rain.visible = material.opacity > 0;
    }
    if (!rain.visible || (elapsed === appliedTime && distance === appliedDistance)) return;
    appliedTime = elapsed;
    appliedDistance = distance;
    drops.forEach((drop, i) => {
      const y = 12 - (drop.y + elapsed * 16) % 12;
      const z = 7 - (drop.z + 51 - distance % 51) % 51;
      lines[i * 6 + 1] = y;
      lines[i * 6 + 2] = z;
      lines[i * 6 + 4] = y + drop.length;
      lines[i * 6 + 5] = z - 0.1;
    });
    positions.needsUpdate = true;
  };
}
