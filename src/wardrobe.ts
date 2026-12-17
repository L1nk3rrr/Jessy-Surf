export const catalog = {
  visor: { name: "Сонячний козирок", slot: "head", price: 5_000 },
  shades: { name: "Медові окуляри", slot: "eyes", price: 12_500 },
  swirl: { name: "Какулько", slot: "head", price: 25_000 },
  slasher: { name: "Костюм вбивці", slot: "body", price: 50_000 },
} as const;
export type Item = keyof typeof catalog;
export const items = Object.keys(catalog) as Item[];
export type Outfit = Partial<Record<(typeof catalog)[Item]["slot"], Item>>;
export type Wallet = { points: number; owned: Item[]; wear: Outfit };
export function restore(raw: string | null): Wallet {
  const state: Wallet = { points: 0, owned: [], wear: {} };
  try {
    const data = JSON.parse(raw || "{}");
    if (Number.isSafeInteger(data?.points) && data.points > 0)
      state.points = data.points;
    for (const id of items)
      if (Array.isArray(data?.owned) && data.owned.includes(id)) {
        state.owned.push(id);
        const slot = catalog[id].slot;
        if (data.wear?.[slot] === id) state.wear[slot] = id;
      }
  } catch {}
  return state;
}
export function equip(state: Wallet, id: Item) {
  const { price, slot } = catalog[id];
  if (!state.owned.includes(id)) {
    if (state.points < price) return false;
    state.points -= price;
    state.owned.push(id);
  }
  if (state.wear[slot] === id) delete state.wear[slot];
  else state.wear[slot] = id;
  return true;
}
export function earnings(points: number, practice: boolean) {
  return practice || !Number.isFinite(points)
    ? 0
    : Math.max(0, Math.floor(points));
}
