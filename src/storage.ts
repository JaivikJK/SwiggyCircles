import { users } from "./engine";
import { dishes, places } from "./data";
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
