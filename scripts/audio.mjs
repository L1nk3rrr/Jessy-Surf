// Original score and Foley for Jessie Surf. The game ships the rendered assets.
import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
const sr = 24000,
  tau = 2 * Math.PI,
  sin = Math.sin,
  exp = Math.exp;
let seed = 1709;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const beat = 60 / 128,
  bar = beat * 4;
let samples = new Float32Array(sr * bar * 32);
function add(start, duration, volume, fn, attack = 0.002) {
  const offset = Math.round(sr * start),
    n = Math.round(sr * duration);
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    samples[(offset + i) % samples.length] +=
      volume *
      Math.min(1, t / attack, (n - i) / (sr * 0.012)) *
      fn(t, t / duration);
  }
}
function noise(start, duration, volume, low, high, decay = 3, attack = 0.004) {
  let a = 0,
    b = 0;
  add(
    start,
    duration,
    volume,
    (t, u) => {
      a += low * (random() * 2 - 1 - a);
      b += high * (a - b);
      return (a - b) * exp(-decay * u);
    },
    attack,
  );
}
function bend(start, duration, volume, from, to, decay = 4) {
  add(
    start,
    duration,
    volume,
    (t, u) =>
      sin(tau * t * (to + (from - to) * (1 - u + (u * u) / 3))) *
      exp(-decay * u),
  );
}
function pluck(at, note, v, d = 0.4, tone = 0.7) {
  const f = tau * hz(note);
  add(
    at,
    d,
    v,
    (t, u) =>
      exp(-4 * u) *
      (sin(f * t + tone * exp(-16 * t) * sin(f * t * 2.002)) +
        0.25 * sin(f * t * 1.005) +
        0.16 * sin(f * t * 3.01) * exp(-12 * t)),
    0.005,
  );
}
function encode(file, pcm, options) {
  const job = spawnSync(
    "ffmpeg",
    [
      "-hide_banner",
      "-loglevel",
      "error",
      "-y",
      "-f",
      "f32le",
      "-ar",
      String(sr),
      "-ac",
      "1",
      "-i",
      "pipe:0",
      ...options,
      "public/audio/" + file,
    ],
    { input: Buffer.from(pcm.buffer) },
  );
  if (job.status !== 0) throw Error(job.error || job.stderr.toString());
}
// Four eight-bar phrases, syncopated breakbeat, muted keys, bass and mallet hook.
const chords = [
  [38, 53, 57, 60, 64],
  [34, 53, 57, 60, 62],
  [41, 53, 57, 60, 67],
  [36, 52, 55, 60, 62],
  [38, 53, 57, 60, 64],
  [43, 53, 58, 62, 69],
  [34, 53, 57, 60, 62],
  [36, 52, 55, 58, 62],
];
const leads = [
  [74, 0, 77, 0, 0, 81, 0, 79, 0, 77, 0, 74, 0, 0, 72, 0],
  [0, 74, 0, 0, 77, 0, 0, 72, 0, 0, 69, 0, 0, 0, 0, 0],
  [69, 0, 72, 0, 0, 77, 0, 79, 0, 81, 0, 0, 79, 0, 77, 0],
  [76, 0, 0, 72, 0, 0, 67, 0, 0, 0, 0, 0, 0, 0, 72, 0],
  [74, 0, 0, 77, 0, 81, 0, 0, 84, 0, 81, 0, 0, 77, 0, 0],
  [79, 0, 0, 0, 77, 0, 74, 0, 0, 70, 0, 74, 0, 0, 0, 0],
  [0, 0, 77, 0, 0, 74, 0, 72, 0, 69, 0, 0, 70, 0, 69, 0],
  [67, 0, 0, 0, 72, 0, 0, 0, 76, 0, 0, 0, 0, 0, 0, 0],
];
for (let k = 0; k < 32; k++) {
  const [root, ...chord] = chords[k % 8],
    bridge = k >= 16 && k < 20;
  for (let i = 0; i < 16; i++) {
    const at = k * bar + ((i + (i % 2 ? 0.084 : 0)) * beat) / 4;
    if ((bridge ? [0, 10] : [0, 6, 10, k % 2 ? 14 : 11]).includes(i)) {
      add(
        at,
        0.31,
        0.52,
        (t) => sin(tau * (51 * t + 2.6 * (1 - exp(-46 * t)))) * exp(-14 * t),
      );
      noise(at, 0.026, 0.26, 0.9, 0.13);
    }
    if (i === 4 || i === 12 || (!bridge && k % 8 === 7 && i === 15)) {
      bend(at, 0.13, 0.185, 245, 162);
      for (const dt of [0, 0.013, 0.024])
        noise(at + dt, 0.153, 0.21, 0.9, 0.3, 4);
    }
    if (!bridge || i % 4 === 2)
      noise(
        at,
        i === 14 ? 0.13 : 0.052,
        i % 4 === 2 ? 0.162 : i % 2 ? 0.053 : 0.083,
        1,
        0.68,
        3,
      );
    if ([0, 3, 6, 8, 11, 14].includes(i)) {
      const freq =
        tau *
        hz(root + (i === 3 ? 12 : i === 11 ? 7 : i === 14 && k % 2 ? 10 : 0));
      add(
        at,
        i === 6 || i === 14 ? 0.19 : 0.263,
        0.245,
        (t, u) =>
          (sin(freq * t) +
            0.38 * sin(2 * freq * t) +
            0.15 * sin(3 * freq * t)) *
          exp(-1.85 * u),
        0.011,
      );
    }
    if ((bridge ? [0, 7] : [2, 7, 10, 14]).includes(i))
      chord.forEach((note, j) =>
        pluck(at + j * 0.007, note, 0.055, bridge ? 0.84 : 0.226, 0.4),
      );
    let note = leads[k % 8][i];
    if (k >= 8 && k < 16 && i % 4 !== 0) note = 0;
    if (bridge) note = 0;
    if (note) {
      const pitch = note - (k >= 8 && k < 16 ? 12 : 0);
      pluck(at, pitch, 0.115, 0.45);
      pluck(at + beat * 0.75, pitch, 0.029, 0.42, 0.3);
      if (k >= 24) pluck(at, pitch - 12, 0.056, 0.34);
    }
    if (k % 8 === 7 && i === 12) noise(at, 0.46, 0.25, 0.5, 0.08, -0.13, 0.45);
  }
}
for (let i = 0; i < samples.length; i++)
  samples[i] = 0.88 * Math.tanh(samples[i] * 1.48);
encode("park-dash.mp3", samples, [
  "-c:a",
  "libmp3lame",
  "-b:a",
  "80k",
  "-metadata",
  "title=Park Dash — Jessie Surf",
]);

// Short mono cues in one lossless sprite, with silent guard frames.
const cues = {},
  buffers = [];
let cursor = 0;
function cue(name, duration, peak, draw) {
  samples = new Float32Array(Math.round(duration * sr));
  draw();
  let max = 0;
  for (const x of samples) max = Math.max(max, Math.abs(x));
  if (!max) throw Error(name);
  for (let i = 0; i < samples.length; i++)
    samples[i] *=
      (peak / max) * Math.min(1, i / 24, (samples.length - i) / 240);
  cues[name] = [cursor / sr, samples.length / sr];
  buffers.push(samples);
  cursor += samples.length + 480;
}
for (let i = 0; i < 4; i++)
  cue("paw" + i, 0.145, 0.27, () => {
    const pitch = 134 + random() * 60;
    bend(0.005, 0.072, 0.44, pitch, 76);
    noise(0.001, 0.105, 1, 0.43, 0.06, 4);
    for (let j = 0; j < 3; j++)
      noise(0.014 + j * 0.009, 0.019, 0.37, 0.78, 0.28);
    noise(0.032, 0.096, 0.42, 0.18, 0.012);
  });
cue("land", 0.26, 0.55, () => {
  bend(0, 0.18, 0.55, 172, 54);
  noise(0.004, 0.19, 1, 0.53, 0.025);
  noise(0.048, 0.19, 0.72, 0.24, 0.02);
});
cue("shoe", 0.2, 0.36, () => {
  bend(0, 0.16, 0.42, 118, 54);
  noise(0, 0.18, 1, 0.38, 0.032);
  noise(0.062, 0.12, 0.58, 0.68, 0.14);
});
cue("slide", 0.54, 0.48, () => {
  noise(0, 0.5, 1, 0.27, 0.03, 1.9, 0.04);
  noise(0.08, 0.44, 0.49, 0.69, 0.12, 3, 0.06);
  bend(0, 0.2, 0.11, 149, 72);
});
cue("turn", 0.16, 0.27, () => noise(0, 0.16, 1, 0.48, 0.054, 2, 0.07));
cue("jump", 0.32, 0.42, () => {
  bend(0.01, 0.27, 0.26, 282, 710, 2.4);
  noise(0, 0.27, 1, 0.36, 0.065, 2, 0.07);
});
cue("dive", 0.22, 0.31, () => {
  noise(0, 0.21, 1, 0.38, 0.03, 2, 0.04);
  bend(0, 0.18, 0.17, 530, 155);
});
cue("water", 0.92, 0.78, () => {
  noise(0, 0.41, 1.35, 0.27, 0.015, 3, 0.014);
  noise(0.022, 0.65, 0.74, 0.92, 0.16, 3.8, 0.05);
  noise(0.11, 0.73, 0.68, 0.42, 0.083, 3, 0.075);
  for (let i = 0; i < 118; i++) {
    const t = random() ** 1.65 * 0.77,
      f = 280 + random() ** 1.8 * 2200;
    bend(t, 0.025 + random() * 0.067, 0.14 * (1 - t), f, f * 1.35);
    noise(t, 0.046, 0.33 * (1 - t), 0.88, 0.21);
  }
});
cue("mud", 0.64, 0.8, () => {
  noise(0, 0.31, 1.25, 0.25, 0.016);
  for (let i = 0; i < 35; i++) {
    const t = random() ** 1.4 * 0.48,
      f = 65 + random() * 225;
    bend(
      t,
      0.064 + random() * 0.09,
      0.36 * (1 - t),
      f,
      f * (i % 3 ? 2.3 : 0.43),
      3,
    );
    noise(t, 0.085, 0.73, 0.37, 0.04);
  }
  bend(0.22, 0.32, 0.29, 121, 345, 2);
});
cue("snack", 0.23, 0.52, () => {
  bend(0, 0.099, 0.6, 162, 502, 2);
  noise(0.01, 0.054, 0.72, 0.52, 0.06);
  pluck(0.044, 81, 0.32, 0.18);
});
cue("thud", 0.38, 0.73, () => {
  noise(0, 0.22, 1, 0.55, 0.033);
  bend(0, 0.24, 0.65, 197, 47);
  bend(0.052, 0.26, 0.23, 253, 86);
});
cue("fright", 0.5, 0.57, () => {
  for (const t of [0, 0.16]) {
    bend(t, 0.235, 0.42, 723, 292, 2.8);
    bend(t, 0.19, 0.29, 561, 220, 3);
    noise(t, 0.14, 0.53, 0.41, 0.035);
  }
});
cue("warning", 0.34, 0.4, () => {
  bend(0, 0.13, 0.42, 362, 288);
  bend(0.14, 0.16, 0.42, 362, 288);
});
cue("break", 0.58, 0.65, () => {
  noise(0, 0.35, 0.76, 0.9, 0.29);
  for (let i = 0; i < 14; i++)
    pluck(random() * 0.24, 74 + random() * 23, 0.13, 0.31, 2.1);
});
cue("wind", 2, 0.19, () => {
  noise(0, 2, 1, 0.14, 0.018, 0.8, 0.42);
  noise(0.75, 1.25, 0.56, 0.27, 0.065, 1, 0.35);
});
for (const [name, notes, delay] of [
  ["start", [62, 69, 74], 0.085],
  ["shield", [69, 74, 77, 81], 0.075],
  ["letter", [76, 83], 0.088],
  ["word", [74, 77, 81, 84, 86], 0.12],
  ["flight", [62, 65, 69, 72, 74, 77], 0.065],
  ["anya", [65, 69, 72, 77], 0.105],
  ["arrival", [69, 72], 0.12],
  ["release", [77, 74], 0.12],
  ["caught", [69, 65, 62, 57, 50], 0.148],
  ["clear", [67, 74], 0.095],
]) {
  cue(name, notes.length * delay + 0.41, 0.48, () => {
    notes.forEach((note, i) => pluck(i * delay, note, 0.46, 0.39, 1.1));
    if (name === "caught")
      for (let i = 0; i < 14; i++)
        bend(random() * 0.8, 0.088, 0.15, 230 + random() * 170, 760);
  });
}
const sprite = new Float32Array(cursor);
let offset = 0;
for (const buffer of buffers) {
  sprite.set(buffer, offset);
  offset += buffer.length + 480;
}
encode("foley.wav", sprite, ["-c:a", "pcm_s16le"]);
writeFileSync("src/cues.json", JSON.stringify(cues, null, 2) + "\n");
