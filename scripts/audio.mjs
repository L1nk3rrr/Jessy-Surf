// Original score and CC0 Foley for Jessie Surf. The game ships the rendered assets.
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
    if (!bridge && i % 4 === 2)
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
    if ((bridge ? [0, 7] : [2, 10]).includes(i))
      chord.forEach((note, j) =>
        pluck(at + j * 0.007, note, 0.038, bridge ? 0.84 : 0.226, 0.4),
      );
    let note = leads[k % 8][i];
    if (k >= 8 && k < 16 && i % 4 !== 0) note = 0;
    if (bridge || k % 4 === 3 || i % 2) note = 0;
    if (note) {
      const pitch = note - (k >= 8 && k < 16 ? 12 : 0);
      pluck(at, pitch, 0.072, 0.36);
      pluck(at + beat * 0.75, pitch, 0.012, 0.42, 0.3);
      if (k >= 24) pluck(at, pitch - 12, 0.026, 0.34);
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
// Trim leading silence and fade the end of each take before packing.
function take(name, file, duration, peak, rate = 1) {
  const job = spawnSync("ffmpeg", [
    "-v",
    "error",
    "-i",
    "design/foley/" + file + ".ogg",
    "-af",
    "highpass=f=75,lowpass=f=7200,silenceremove=start_periods=1:start_threshold=-47dB:start_silence=0.004",
    "-ar",
    String(Math.round(sr / rate)),
    "-ac",
    "1",
    "-f",
    "f32le",
    "-",
  ]);
  if (job.status !== 0) throw Error(job.stderr.toString());
  const raw = new Float32Array(
    job.stdout.buffer,
    job.stdout.byteOffset,
    job.stdout.length / 4,
  );
  cue(name, duration, peak, () => {
    const n = Math.min(raw.length, samples.length);
    for (let i = 0; i < n; i++)
      samples[i] = raw[i] * Math.min(1, (n - i) / (sr * 0.035));
  });
}
for (let i = 0; i < 4; i++)
  take("paw" + i, "footstep_grass_00" + i, 0.137, 0.16, 1.32);
take("shoe", "footstep_concrete_000", 0.115, 0.21);
take("land", "dropLeather", 0.24, 0.32);
take("slide", "footstep_snow_000", 0.34, 0.33, 0.92);
take("turn", "cloth2", 0.155, 0.16, 1.32);
take("jump", "cloth1", 0.29, 0.29, 1.23);
take("dive", "bookFlip1", 0.2, 0.23, 1.38);
take("water", "splash_02", 0.73, 0.54);
take("mud", "mud_05", 0.49, 0.49);
take("snack", "bubble_01", 0.14, 0.36, 1.35);
take("thud", "impactWood_medium_000", 0.31, 0.45);
take("fright", "impactSoft_medium_000", 0.17, 0.48, 0.78);
take("warning", "footstep_carpet_000", 0.16, 0.33, 0.85);
take("break", "impactGlass_light_000", 0.23, 0.41);
cue("wind", 2, 0.19, () => {
  noise(0, 2, 1, 0.14, 0.018, 0.8, 0.42);
  noise(0.75, 1.25, 0.56, 0.27, 0.065, 1, 0.35);
});
for (const [name, notes, delay] of [
  ["start", [62, 69, 74], 0.085],
  ["shield", [74, 81], 0.075],
  ["letter", [76, 83], 0.088],
  ["word", [74, 77, 81, 84, 86], 0.12],
  ["flight", [69, 74], 0.065],
  ["anya", [65, 72], 0.105],
  ["arrival", [69, 72], 0.12],
  ["release", [77, 74], 0.12],
  ["caught", [69, 65, 62, 57, 50], 0.148],
  ["clear", [67, 74], 0.095],
]) {
  cue(name, notes.length * delay + 0.24, 0.22, () => {
    notes.forEach((note, i) => pluck(i * delay, note, 0.4, 0.21, 0.35));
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
