import * as T from "three";

export const washDuration = 3.2;
export const washWaterEntry = 1.14;

export function bathPose(time: number, x: number) {
  const centre = Math.max(-1.25, Math.min(1.25, x));
  return {
    dogX: T.MathUtils.lerp(x, centre, T.MathUtils.smoothstep(time, 0, 1.0)),
    dogY: -0.19 * T.MathUtils.smoothstep(time, washWaterEntry, 1.54),
    dogZ: -3.1 * T.MathUtils.smoothstep(time, 0.1, 1.65),
    guideX: T.MathUtils.lerp(x, centre + 0.76, T.MathUtils.smoothstep(time, 0, 1.0)),
    guideZ: -1.05 - 2.98 * T.MathUtils.smoothstep(time, 0, 1.6),
    walking: time < 1.65,
  };
}
