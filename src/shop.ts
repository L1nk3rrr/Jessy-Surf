import {
  catalog,
  items,
  restore,
  equip,
  earnings,
  type Item,
  type Outfit,
} from "./wardrobe";
import type { studio } from "./studio";
import "./shop.css";
const icons: Record<Item, string> = {
  visor:
    '<path fill="#f3a90d" d="M12 34Q9 9 37 10T65 36Z"/><path fill="#ffcd33" d="M5 36Q32 17 70 35Q82 51 60 46Q39 35 15 46Q-1 48 5 36Z"/><path stroke="#fff1a7" stroke-width="2.5" d="M13 34Q39 22 64 34"/><path fill="#ee71a7" d="M34 19q-5-7 3-7q5-7 8 2q8 1 2 7q2 7-6 4q-5 5-7-2q-6-2 0-4"/><circle fill="#fff" cx="40" cy="19" r="3.5"/>',
  shades:
    '<path stroke="#80512c" stroke-width="4" d="M6 30L15 10M70 30L61 10M29 30Q38 17 48 30"/><g fill="#e99b1c" stroke="#ab6723" stroke-width="3"><circle cx="20" cy="31" r="14"/><circle cx="56" cy="31" r="14"/></g><path stroke="#ffedac" stroke-width="4" d="M13 29l6-6m30 6l6-6"/>',
  swirl:
    '<path fill="#8d4226" d="M11 45Q1 39 15 30Q10 21 29 18Q38 15 35 4Q51 6 52 19Q68 20 62 31Q77 40 65 46Q39 53 11 45"/><path stroke="#bb6741" stroke-width="5" d="M17 29Q23 23 54 23M13 39Q14 34 31 34"/><g fill="white"><ellipse cx="30" cy="28" rx="5" ry="6"/><ellipse cx="48" cy="28" rx="5" ry="6"/></g><path stroke="#352121" stroke-width="4" d="M30 28v1m18-1v1"/><path stroke="white" stroke-width="3" d="M34 38q6 6 12 0"/>',
  slasher:
    '<path fill="#df3a3b" d="M7 26L22 9L29 6Q38 15 47 6L55 9L69 26L58 34L52 28V48H24V28L18 34Z"/><path stroke="#fff6e3" stroke-width="4" d="M15 20L24 25H53L62 20M21 13L27 17H50L56 13"/><path fill="#406db8" d="M24 7L31 8V28H46V8L53 7V50H24Z"/><path fill="#90beef" d="M32 33H45V41L39 45L32 41Z"/><path stroke="#ffdb6b" stroke-width="4" d="M28 27h.1M49 27h.1"/>',
};
const key = "jessie.wardrobe.v1";
const el = (id: string) => document.getElementById(id)!;
const money = (n: number) => n.toLocaleString("uk-UA");
export function shop(
  canvas: HTMLCanvasElement,
  fitting: ReturnType<typeof studio>,
) {
  const modal = el("shop") as HTMLDialogElement,
    stage = el("studio"),
    buy = el("purchase") as HTMLButtonElement;
  let state = restore(null),
    selected: Item = "visor",
    preview: Outfit = {},
    temporary = false;
  const load = () => {
    try {
      if (!temporary) state = restore(localStorage.getItem(key));
    } catch {
      temporary = true;
    }
  };
  const save = () => {
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {
      temporary = true;
    }
  };
  const cards = items.map((id) => {
    const b = document.createElement("button");
    b.id = "item-" + id;
    b.innerHTML =
      '<svg viewBox="0 0 76 56" fill="none" stroke-linecap="round">' +
      icons[id] +
      "</svg><b>" +
      catalog[id].name +
      "</b><em></em>";
    b.onclick = () => {
      selected = id;
      paint();
    };
    el("products").append(b);
    return b;
  });
  function paint() {
    fitting.wear(state.wear);
    el("balance").textContent = money(state.points) + " оч.";
    el("wallet").textContent = money(state.points);
    const item = catalog[selected],
      has = state.owned.includes(selected),
      on = state.wear[item.slot] === selected;
    preview = { ...state.wear, [item.slot]: selected };
    cards.forEach((card, i) => {
      const id = items[i],
        item = catalog[id];
      card.setAttribute("aria-pressed", String(id === selected));
      card.querySelector("em")!.textContent =
        state.wear[item.slot] === id
          ? "✓ Одягнено"
          : state.owned.includes(id)
            ? "У шафі"
            : money(item.price) + " оч.";
    });
    const missing = item.price - state.points;
    buy.disabled = !has && missing > 0;
    buy.textContent = on
      ? "Зняти"
      : has
        ? "Одягнути"
        : "Купити й одягнути · " + money(item.price) + " оч.";
    el("shop-info").textContent = temporary
      ? "Зміни збережуться лише до перезавантаження"
      : buy.disabled
        ? "Бракує " + money(missing) + " оч. Збирай їх у звичайних забігах."
        : on
          ? "На Джессі • можна зняти безкоштовно"
          : has
            ? "Річ уже твоя"
            : "Лише зовнішній вигляд • без зміни швидкості";
  }
  buy.onclick = () => {
    const cost = state.owned.includes(selected) ? 0 : catalog[selected].price;
    const before = state.wear[catalog[selected].slot];
    load();
    if (
      cost === (state.owned.includes(selected) ? 0 : catalog[selected].price) &&
      before === state.wear[catalog[selected].slot] &&
      equip(state, selected)
    )
      save();
    paint();
    preview = { ...state.wear };
  };
  const anchor = document.createComment("trail canvas");
  canvas.before(anchor);
  el("shop-open").onclick = () => {
    load();
    paint();
    fitting.reset();
    stage.prepend(canvas);
    modal.showModal();
    modal.scrollTop = 0;
  };
  el("shop-close").onclick = () => modal.close();
  modal.onclose = () => {
    anchor.after(canvas);
    el("shop-open").blur();
  };
  el("left-turn").onclick = () => fitting.turn(-Math.PI / 4);
  el("right-turn").onclick = () => fitting.turn(Math.PI / 4);
  let lastX = 0;
  stage.onpointerdown = (e) => {
    if (e.target !== canvas) return;
    lastX = e.clientX;
    stage.setPointerCapture(e.pointerId);
  };
  stage.onpointermove = (e) => {
    if (!stage.hasPointerCapture(e.pointerId)) return;
    fitting.turn((e.clientX - lastX) * 0.016);
    lastX = e.clientX;
  };
  load();
  paint();
  const link = new URLSearchParams(location.search).get("shop");
  if (link) {
    selected = items.find((id) => id === link) ?? "visor";
    el("shop-open").click();
  }
  window.addEventListener("storage", (e) => {
    if (e.key === key) {
      load();
      paint();
    }
  });
  return {
    get open() {
      return modal.open;
    },
    render(now: number) {
      el("loading").hidden = document.body.dataset.jessie === "loaded";
      if (document.body.dataset.jessie === "fallback")
        el("loading").textContent = "Примірка недоступна";
      fitting.draw(preview, canvas.clientWidth / canvas.clientHeight, now);
    },
    credit(points: number, practice: boolean) {
      const value = earnings(points, practice);
      if (value) {
        load();
        state.points += value;
        save();
        paint();
      }
    },
  };
}
