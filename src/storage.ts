import { users, demo } from "./engine";
import { dishes, places, Order } from "./data";
function record(x: any) {
  return x && typeof x === "object" && !Array.isArray(x);
}
function cart(x: any) {
  return (
    record(x) &&
    Object.entries(x).every(
      ([i, n]) => dishes[+i] && Number.isSafeInteger(n) && Number(n) >= 0,
    )
  );
}
function order(o: any): boolean {
  return (
    record(o) &&
    typeof o.id === "string" &&
    Number.isFinite(o.end) &&
    Number.isFinite(o.delivery) &&
    Array.isArray(o.joined) &&
    record(o.drafts) &&
    Object.values(o.drafts).every(cart) &&
    Array.isArray(o.paid) &&
    o.paid.every(
      (p: any) =>
        p && cart(p.items) && Number.isInteger(p.r) && p.r >= 0 && p.r < 8,
    ) &&
    record(o.tickets) &&
    Array.isArray(o.events) &&
    o.events.length > 0 &&
    o.events.every((e: any) => typeof e.text === "string")
  );
}
export function restore<T>(key: string, init: T): T {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? "null");
    if (v == null) return init;
    switch (key) {
      case "groups":
      case "circles-v2":
        if (
          !Array.isArray(v) ||
          !v.length ||
          !v.every(
            (c) =>
              typeof c.name === "string" &&
              Array.isArray(c.members) &&
              c.members.every((n: string) => users.includes(n)) &&
              (key === "groups" ||
                ((!c.order || order(c.order)) &&
                  (!c.archive || c.archive.every(order)))),
          )
        )
          return init;
        break;
      case "perspective":
        if (!users.includes(v)) return init;
        break;
      case "address":
        if (!places.includes(v)) return init;
        break;
      case "personal-v2":
        if (!record(v) || !Object.values(v).every((o: any) => cart(o.cart)))
          return init;
        break;
      case "current":
        if (!Number.isInteger(v)) return init;
        break;
      case "likes":
        if (!Array.isArray(v)) return init;
        break;
      case "read":
        if (!record(v)) return init;
        break;
    }
    return v;
  } catch {
    return init;
  }
}

// The keys mirror existing installations. Generate IDs and deadlines at reset time.
export function initialDemoState() {
  return {
    "circles-v2": demo(),
    perspective: users[0],
    current: 0,
    "personal-v2": {} as Record<string, Order>,
    address: places[0],
    likes: [] as number[],
    read: {} as Record<string, number>,
  };
}
export type DemoState = ReturnType<typeof initialDemoState>;
export const resetKey = "swiggy-circles-reset";
export function loadDemo() {
  const state = initialDemoState();
  const legacy = restore<{ name: string; members: string[] }[]>("groups", []);
  for (const c of legacy) {
    const existing = state["circles-v2"].find((x) => x.name === c.name);
    if (existing)
      existing.members = Array.from(
        new Set([...existing.members, ...c.members]),
      );
    else
      state["circles-v2"].push({
        name: c.name,
        members: [users[0], ...c.members],
      });
  }
  function read<K extends keyof DemoState>(key: K) {
    state[key] = restore(key, state[key]);
  }
  for (const key of Object.keys(state) as (keyof DemoState)[]) read(key);
  return state;
}
export function resetDemo() {
  const state = initialDemoState();
  const entries = Object.entries(state).map(([k, v]) => [k, JSON.stringify(v)]);
  // Remove only this app's keys, including the old migration sources.
  const keys = [...Object.keys(state), "groups", "single", resetKey];
  const backup = keys.map((k) => [k, localStorage.getItem(k)] as const);
  try {
    for (const key of keys) if (key !== resetKey) localStorage.removeItem(key);
    for (const [k, v] of entries) localStorage.setItem(k, v);
    localStorage.setItem(resetKey, crypto.randomUUID());
  } catch (error) {
    for (const [key, value] of backup)
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    throw error;
  }
  return state;
}
