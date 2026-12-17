import { shop } from "./shop";
import { gameAudio } from "./audio";
import { Soundtrack } from "./soundtrack";
import { wordReward } from "./word";
import { isWall, seeded } from "./course";
import { record } from "./record";
import { createScene } from "./scene";
import { Run, step, type Action } from "./game";
import { saloCost } from "./chase";
import { washDuration } from "./wash";
import "./style.css";

const canvas = document.querySelector("canvas")!;
const view = createScene(canvas);
const store = shop(canvas, view.fitting);
const word = document.querySelector<HTMLElement>("#word b")!;
const points = document.querySelector("#points")!;
const perf = document.querySelector("#perf")!;
const button = document.querySelector<HTMLButtonElement>("section button")!;
const audio = gameAudio();
let soundtrack = new Soundtrack(audio.play);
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
const practice =
  query.get("practice") === "anya" ? "anya" : query.get("practice") === "5000";
const newRun = () =>
  new Run(
    query.has("seed") ? seeded(Number(query.get("seed"))) : undefined,
    practice,
  );
let run = newRun();
let washAge = 0;
const salo = document.querySelector<HTMLElement>("#salo")!;
const washStatus = document.querySelector<HTMLElement>("#wash-status")!;
const poopAction = document.querySelector<HTMLButtonElement>("#poop-action")!;
const ballAction = document.querySelector<HTMLButtonElement>("#ball-action")!;
const ballTime = ballAction.querySelector("b")!;
poopAction.onclick = () => run.act("poop");
ballAction.onclick = () => run.act("ball");

function updateActions() {
  const running = run.phase === "running";
  const count = "Сало " + run.salo + "/" + saloCost;
  if (salo.textContent !== count) salo.textContent = count;
  poopAction.hidden = !run.canPoop;
  ballAction.hidden = !running || !run.ballOffer || run.flying || !!run.carry;
  if (
    (poopAction.hidden && document.activeElement === poopAction) ||
    (ballAction.hidden && document.activeElement === ballAction)
  ) canvas.focus({ preventScroll: true });
  const seconds = Math.ceil(run.ballOffer * step) + " с";
  if (ballTime.textContent !== seconds) ballTime.textContent = seconds;
}
function update() {
  const phase = run.phase;
  document.body.dataset.phase = phase;
  const metres = Math.floor(run.distance + 1e-8);
  const high = record(!practice && phase === "caught" ? metres : 0);
  best.textContent =
    (phase === "caught" ? metres + " м   ·   " : "") + "Рекорд " + high + " м";
  if (practice) {
    best.textContent = "Тренування • без рекорду";
    if (phase === "ready")
      mudHint.textContent =
        practice === "anya"
          ? "Свайпай вбік або натискай ← →"
          : "Синя планка — ковзай ↓ · Колода — стрибай ↑";
  }
  if (phase === "caught")
    mudHint.textContent =
      Math.floor(run.points) +
      " очок · 💩 " +
      run.snacks +
      " · Ковзань: " +
      run.mudSlides;
  if (phase === "paused") mudHint.textContent = "3 лапки захищають від удару";
  button.textContent = {
    ready: "Старт ▶",
    running: "Ⅱ",
    paused: "Продовжити ▶",
    caught: "Ще раз ↻",
  }[phase];
  button.ariaLabel = phase === "running" ? "Пауза" : button.textContent;
  title.textContent = {
    ready:
      practice === "anya"
        ? "Слалом з Анею"
        : practice
          ? "Старт з 5 км"
          : "Втікай, Джессі!",
    paused: "Пауза",
    caught: "Час купатися!",
    running: "",
  }[phase];
}
function toggle() {
  if (run.phase === "caught" && washAge < washDuration) return;
  start = undefined;
  const fresh = run.phase === "ready" || run.phase === "caught";
  if (run.phase === "caught") {
    run = newRun();
    washAge = 0;
    soundtrack = new Soundtrack(audio.play);
  }
  if (run.phase === "running") audio.pause();
  else audio.start(fresh);
  run.phase = run.phase === "running" ? "paused" : "running";
  update();
  if (run.phase === "running") canvas.focus({ preventScroll: true });
}
button.onclick = toggle;
document.addEventListener("visibilitychange", () => {
  if (document.hidden && run.phase === "running") toggle();
});
const keys: Record<string, Action> = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "jump",
  ArrowDown: "slide",
  Space: "jump",
  KeyP: "poop",
  KeyB: "ball",
};
window.addEventListener("keydown", (e) => {
  if (store.open) return;
  if (
    e.target instanceof HTMLElement &&
    e.target.closest("button, input, select, textarea, [contenteditable]") &&
    (e.code === "Enter" || e.code === "Space")
  ) return;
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
  if (!e.isPrimary || run.phase !== "running") return;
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
          ? "slide"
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
  if (store.open) {
    last = now;
    store.render(now);
    requestAnimationFrame(frame);
    return;
  }
  const delta = Math.min((now - last) / 1000, 0.25);
  if (!document.hidden && run.phase === "caught" && washAge < washDuration)
    washAge = Math.min(washDuration, washAge + delta);
  acc += delta;
  last = now;
  while (acc >= step) {
    run.tick();
    acc -= step;
  }
  const washing = run.phase === "caught" && washAge < washDuration;
  document.body.toggleAttribute("data-washing", washing);
  washStatus.hidden = !washing;
  if (document.body.dataset.phase !== run.phase) {
    if (run.phase === "caught") {
      audio.caught();
      store.credit(run.points, !!practice);
    }
    update();
  }
  soundtrack.update(run);
  updateActions();
  view.actors(run, now, washAge);
  view.mud(run);
  view.updateWater(run, washAge);
  view.chase(run);
  view.bonus(run);
  const hunt = run.hunt;
  if (word.dataset.progress !== hunt.word + hunt.count) {
    word.dataset.progress = hunt.word + hunt.count;
    word.replaceChildren(
      ...Array.from(hunt.word, (char, i) => {
        const tile = document.createElement("i");
        tile.textContent = char;
        tile.className =
          i < hunt.count ? "found" : i === hunt.count ? "next" : "";
        return tile;
      }),
    );
    if (!hunt.letter) word.append(" +" + wordReward);
  }
  const total =
    Math.floor(run.points + 1e-8) +
    " оч.  ·  💩 " +
    run.snacks +
    "  ×" +
    run.multiplier +
    (run.rainbow ? " • " + Math.ceil(run.rainbow * step) + " с" : "");
  if (points.textContent !== total) points.textContent = total;
  points.classList.toggle("lit", run.rainbow > 0);
  if (charge.dataset.charges !== String(run.charges)) {
    charge.dataset.charges = String(run.charges);
    paws.forEach((paw, i) => paw.classList.toggle("filled", i < run.charges));
    label.textContent = run.charges === 3 ? "Бруд захищає" : run.charges + " / 3";
  }
  view.draw(
    run.distance, run.x, run.visibleRows,
    run.phase === "caught" ? 0 : run.flying ? run.y : run.groundHeight, run.y,
    run.points, run.elapsed, run.phase === "caught",
  );
  const info = hint(run);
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

function hint(r: Run) {
  const scooter = r.events.find((event) =>
    event.kind === "scooter" && !event.resolved && event.targetLane !== undefined);
  if (scooter) {
    const lane = scooter.targetLane!;
    return r.lane === lane
      ? "Кур’єр! Зміни смугу " + (lane < 0 ? "→" : lane > 0 ? "←" : "← →")
      : "Кур’єр! Тримайся іншої смуги";
  }
  if (r.fright && r.shieldBreak) return "Дуля! Щит поглинув удар!";
  if (r.fright) return "Дуля відкинула! Славік поруч!";
  if (r.shieldBreak && !r.carry) return "Щит поглинув удар!";
  if (r.carry) {
    const next = r.sprint.find(
      (row) => !row.skipped && row.at > r.distance - 1.2,
    );
    const lane = next
      ? [-1, 0, 1].find((l) => !next.items.some((item) => item.lane === l))
      : undefined;
    return (
      (r.shieldBreak ? "Щит!  " : r.danger ? "Обережно!  " : "Аня • ×1,5  ") +
      (lane === undefined
        ? ""
        : lane === r.lane
          ? "Прямо"
          : lane < r.lane
            ? "← Ліворуч"
            : "Праворуч →")
    );
  }
  if (r.flying) return "Політ • збирай 💩";
  const warning = r.monsterWarning;
  if (warning) return warning;
  if (
    r.rows.some(
      (row) =>
        !row.skipped &&
        !row.hit &&
        row.at > r.distance &&
        row.at - r.distance < 21 &&
        row.items.some((o) => o.kind === "cart" && o.lane === r.lane),
    )
  )
    return "Візок! Зміни смугу";
  if (r.slow) return "Вода • швидкість −40%";
  if (r.anyaZ > -50)
    return "Аня • " + ["ліворуч", "по центру", "праворуч"][r.anyaLane + 1];
  if (r.splash && r.shielded) return "Брудна Джессі!";
  if (
    r.rows.some(
      (row) =>
        isWall(row) &&
        !row.skipped &&
        !row.launched &&
        row.at - r.distance < 36 &&
        row.at > r.distance,
    )
  )
    return "Кісточка дає політ!";
  if (
    r.distance < 1600 &&
    r.rows.some(
      (row) =>
        !row.skipped &&
        row.at - r.distance > 0 &&
        row.at - r.distance < 22 &&
        !row.section &&
        row.items.every((i) => i.kind === "beam"),
    )
  )
    return "↓ Ковзай під планкою";
  if (r.ballBoost) return "М’яч • захист і швидкість " + Math.ceil(r.ballBoost * step) + " с";
  if (r.cleanup) return "Славік прибирає";
  if (r.fishPause) return r.fishPause * step > 9 ? "Славік їсть сушену рибу" : "Славік відстав";
  if (r.canPoop) return "Славік поруч! Залиш купку";

  if (r.danger) return "Славік поруч!";
  if (r.rainbow) return "Веселка • швидкість +25%";
  if (r.distance < 13 && !r.mudSlides) return "↓ Ковзай у багнюці";
  if (r.distance < 20) return "↑ Перестрибни колоду";
  if (r.distance >= 28 && r.distance < 40) return "💩 дає очки й прискорення";
  if (r.distance >= 40 && r.distance < 53) return "↑ Перестрибни низький кущ";

  return "";
}
