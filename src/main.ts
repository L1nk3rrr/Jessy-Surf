import { seeded } from "./course";
import { record } from "./record";
import { createScene } from "./scene";
import { Run, step, type Action } from "./game";
import anya from "../design/characters/anya.json";
import jessie from "../design/characters/jessie.json";
import slavik from "../design/characters/slavik.json";
import "./style.css";

const canvas = document.querySelector("canvas")!;
const view = createScene(canvas);
const player = view.marker(jessie.placeholder.color);
const helper = view.marker(anya.placeholder.color);
const pursuer = view.marker(slavik.placeholder.color);
const perf = document.querySelector("#perf")!;
const button = document.querySelector("button")!;
const meters = document.querySelector("#meters")!;
const message = document.querySelector("#message")!;
const title = document.querySelector("h2")!;
const charge = document.querySelector<HTMLElement>("#charge")!;
const label = charge.querySelector("b")!;
const paws = charge.querySelectorAll("svg");
const mudHint = document.querySelector("#mudHint")!;
const best = document.querySelector("#record")!;
const foam = document.querySelector("#foam")!;
for (let i = 0; i < 36; i++) {
  const bubble = document.createElement("i");
  bubble.style.left = ((i * 37) % 105) - 5 + "%";
  bubble.style.width = 32 + ((i * 43) % 105) + "px";
  bubble.style.animationDelay = -(i * 0.31) + "s";
  foam.append(bubble);
}
const query = new URLSearchParams(location.search);
const newRun = () =>
  new Run(query.has("seed") ? seeded(Number(query.get("seed"))) : undefined);
let run = newRun();
function update() {
  const phase = run.phase;
  document.body.dataset.phase = phase;
  const metres = Math.floor(run.distance + 1e-8);
  const high = record(phase === "caught" ? metres : 0);
  best.textContent =
    (phase === "caught" ? metres + " м   ·   " : "") + "Рекорд " + high + " м";
  if (phase === "caught")
    mudHint.textContent = "Перекатів у ліпешках: " + run.mudRolls;
  if (phase === "paused") mudHint.textContent = "3 лапки захищають від удару";
  button.textContent = {
    ready: "Старт ▶",
    running: "Ⅱ",
    paused: "Продовжити ▶",
    caught: "Ще раз ↻",
  }[phase];
  button.ariaLabel = phase === "running" ? "Пауза" : button.textContent;
  title.textContent = {
    ready: "Втікай, Джессі!",
    paused: "Пауза",
    caught: "Час купатися!",
    running: "",
  }[phase];
}
function toggle() {
  start = undefined;
  if (run.phase === "caught") run = newRun();
  run.phase = run.phase === "running" ? "paused" : "running";
  update();
}
button.onclick = toggle;
document.addEventListener("visibilitychange", () => {
  if (document.hidden && run.phase === "running") toggle();
});
const keys: Record<string, Action> = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "jump",
  ArrowDown: "roll",
  Space: "jump",
};
window.addEventListener("keydown", (e) => {
  if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
  if (
    e.code === "Escape" ||
    e.code === "Enter" ||
    (e.code === "Space" && run.phase !== "running")
  ) {
    e.preventDefault();
    toggle();
  } else if (keys[e.code]) {
    e.preventDefault();
    run.act(keys[e.code]);
  }
});
let start: PointerEvent | undefined;
canvas.onpointerdown = (e) => {
  if (!e.isPrimary || run.phase !== "running" || run.carry) return;
  canvas.setPointerCapture(e.pointerId);
  start = e;
};
canvas.onpointercancel = () => {
  start = undefined;
};
canvas.onpointermove = canvas.onpointerup = (e: PointerEvent) => {
  if (!start || e.pointerId !== start.pointerId) return;
  const dx = e.clientX - start.clientX,
    dy = e.clientY - start.clientY;
  if (Math.max(Math.abs(dx), Math.abs(dy)) >= 24) {
    run.act(
      Math.abs(dx) > Math.abs(dy)
        ? dx > 0
          ? "right"
          : "left"
        : dy > 0
          ? "roll"
          : "jump",
    );
    start = undefined;
  }
  if (e.type === "pointerup") start = undefined;
};
update();
let last = performance.now(),
  sample = last,
  frames = 0,
  acc = 0;
function frame(now: number) {
  acc += Math.min((now - last) / 1000, 0.25);
  last = now;
  while (acc >= step) {
    run.tick();
    acc -= step;
  }
  if (document.body.dataset.phase !== run.phase) update();
  player(run.x, 0, run.carry ? 1.28 : run.y, run.rolling ? 0.48 : 1);
  pursuer(run.slavikX, run.phase === "caught" ? 0.7 : run.gap, 0, 1.03);
  helper(run.anyaLane, run.anyaZ, 0, 1.12);
  view.mud(run);
  if (charge.dataset.charges !== String(run.charges)) {
    charge.dataset.charges = String(run.charges);
    paws.forEach((paw, i) => paw.classList.toggle("filled", i < run.charges));
    label.textContent = run.shielded ? "Щит активний" : run.charges + " / 3";
  }
  view.draw(run.distance, run.x, run.rows);
  const info = run.shieldBreak
    ? "Щит поглинув удар!"
    : run.splash && run.shielded
      ? "Брудна Джессі!"
      : run.distance < 13 && !run.mudRolls
        ? "↓ Перекат у ліпешці"
        : run.carry
          ? "Аня • ×1,5"
          : run.anyaZ > -50
            ? "Аня • " + ["ліворуч", "по центру", "праворуч"][run.anyaLane + 1]
            : run.danger
              ? "Славік поруч!"
              : run.distance < 20
                ? "↑ Перестрибни колоду"
                : run.distance >= 36 && run.distance < 53
                  ? "↑ Перестрибни низький кущ"
                  : run.distance >= 66 && run.distance < 84
                    ? "← Обійди високий кущ →"
                    : "";
  if (message.textContent !== info) message.textContent = info;
  const score = Math.floor(run.distance + 1e-8) + " м";
  if (meters.textContent !== score) meters.textContent = score;
  if (++frames >= 60) {
    if (run.phase === "running" && (now - sample) / frames > 23)
      view.reduceResolution();
    if (import.meta.env.DEV)
      perf.textContent = ((now - sample) / frames).toFixed(1) + " ms";
    frames = 0;
    sample = now;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
