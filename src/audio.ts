import cues from "./cues.json";
import type { Cue } from "./soundtrack";

type Channel = "music" | "effects";
function enabled(channel: Channel) {
  try {
    return localStorage.getItem("jessie." + channel) !== "off";
  } catch {
    return true;
  }
}

export function gameAudio() {
  const on = { music: enabled("music"), effects: enabled("effects") };
  let ctx: AudioContext | undefined, music: AudioBufferSourceNode | undefined;
  let bus: GainNode,
    track: AudioBuffer | undefined,
    bank: AudioBuffer | undefined;
  let running = false,
    loadingTrack = false,
    loadingBank = false;
  // One movement layer and one foreground layer. Duck music only briefly
  // on significant events, never on every footstep or repeated pickup.
  const active = new Map<string, AudioBufferSourceNode>();
  let scoreGain: GainNode | undefined;
  let quietUntil = 0;
  let lastPickup = -Infinity;
  function play(name: Cue, pitch = 1, level = 1) {
    if (!ctx || !bank || !on.effects || (!running && name !== "caught")) return;
    const now = ctx.currentTime;
    const clock = performance.now() / 1000;
    const movement =
      name.startsWith("paw") ||
      ["shoe", "turn", "wind", "land", "jump", "dive", "slide"].includes(name);
    if (
      movement &&
      clock < quietUntil &&
      (name.startsWith("paw") || name === "shoe" || name === "turn")
    )
      return;
    if (name === "snack") {
      if (clock - lastPickup < 0.175 || clock < quietUntil) return;
      lastPickup = clock;
    } else if (!movement) {
      quietUntil = clock + 0.19;
      const param = scoreGain?.gain;
      if (param) {
        param.cancelScheduledValues(now);
        param.setTargetAtTime(0.108, now, 0.022);
        param.setTargetAtTime(0.195, now + 0.2, 0.095);
      }
    }
    if (movement && !name.startsWith("paw") && name !== "shoe")
      quietUntil = Math.max(quietUntil, clock + 0.1);
    const layer = movement ? "motion" : "event";
    active.get(layer)?.stop();
    const source = ctx.createBufferSource(),
      gain = ctx.createGain();
    source.buffer = bank;
    source.playbackRate.value = pitch;
    gain.gain.value = level * 0.84;
    source.connect(gain).connect(bus);
    active.set(layer, source);
    source.onended = () => {
      if (active.get(layer) === source) active.delete(layer);
    };
    const [offset, length] = cues[name];
    source.start(0, offset, length);
  }
  function stopEffects() {
    for (const source of active.values()) source.stop();
    lastPickup = -Infinity;
    quietUntil = 0;
    active.clear();
  }
  function loop() {
    if (!ctx || !track || !running || !on.music || music) return;
    music = ctx.createBufferSource();
    music.buffer = track;
    music.loop = true;
    const gain = ctx.createGain();
    scoreGain = gain;
    gain.gain.value = 0.195;
    music.connect(gain).connect(bus);
    music.start();
  }
  async function load(file: string) {
    const res = await fetch(import.meta.env.BASE_URL + "audio/" + file);
    if (!res.ok) throw Error(file);
    return ctx!.decodeAudioData(await res.arrayBuffer());
  }
  function unlock() {
    if (!on.music && !on.effects) return;
    try {
      if (!ctx) {
        ctx = new AudioContext({ latencyHint: "interactive" });
        bus = ctx.createGain();
        const limiter = ctx.createDynamicsCompressor();
        limiter.threshold.value = -6;
        limiter.knee.value = 6;
        limiter.ratio.value = 8;
        bus.connect(limiter).connect(ctx.destination);
      }
      void ctx.resume().catch(() => {});
      if (on.effects && !bank && !loadingBank) {
        loadingBank = true;
        load("foley.wav?v=2")
          .then((b) => {
            bank = b;
            play("start");
          })
          .catch(() => {})
          .finally(() => {
            loadingBank = false;
          });
      }
      if (on.music && !track && !loadingTrack) {
        loadingTrack = true;
        load("park-dash.mp3?v=2")
          .then((b) => {
            track = b;
            loop();
          })
          .catch(() => {})
          .finally(() => {
            loadingTrack = false;
          });
      }
      loop();
    } catch {
      /* Devices without Web Audio can still play. */
    }
  }
  for (const key of ["music", "effects"] as const) {
    const button = document.querySelector<HTMLButtonElement>("#" + key)!;
    const paint = () => button.setAttribute("aria-pressed", String(on[key]));
    paint();
    button.onclick = () => {
      on[key] = !on[key];
      paint();
      try {
        localStorage.setItem("jessie." + key, on[key] ? "on" : "off");
      } catch {}
      if (!on[key]) {
        if (key === "music") {
          music?.stop();
          music = undefined;
        } else stopEffects();
      } else if (running) {
        unlock();
        if (key === "effects") play("letter", 1, 0.7);
      }
      button.blur();
    };
  }
  return {
    play,
    start(fresh: boolean) {
      running = true;
      if (fresh) stopEffects();
      unlock();
      if (fresh) play("start");
    },
    pause() {
      running = false;
      void ctx?.suspend().catch(() => {});
    },
    caught() {
      running = false;
      music?.stop();
      music = undefined;
      stopEffects();
      play("caught");
    },
  };
}
