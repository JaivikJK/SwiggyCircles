import { Cart, dishes, menu, people, places, restaurants } from "./data";
export const users = ["Jaivik", ...people];
export type Payment = { who: string; r: number; items: Cart; charged: number };
export type Event = { at: number; text: string };
export type Session = {
  id: string;
  host: string;
  address: string;
  slot: string;
  delivery: number;
  end: number;
  forced?: number;
  cancelled?: number;
  refunds?: Record<number, { ticket: string; payments: Payment[] }>;
  stages?: Record<number, number>;
  joined: string[];
  drafts: Record<string, Cart>;
  paid: Payment[];
  events: Event[];
  tickets: Record<number, string>;
};
export type Circle = {
  name: string;
  members: string[];
  order?: Session;
  archive?: Session[];
};
export const uid = () => crypto.randomUUID().slice(0, 8).toUpperCase();
export const closeAt = (o: Session) => o.cancelled ?? o.forced ?? o.end;
export const time = (at: number) =>
  new Date(at).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
export function countdown(o: Session, now: number) {
  const seconds = Math.ceil((closeAt(o) - now) / 1000);
  return seconds <= 0
    ? "Locked"
    : [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
        .map((n) => String(n).padStart(2, "0"))
        .join(":");
}
export const money = (p: number) =>
  (p < 0 ? "−₹" : "₹") +
  (Math.abs(p) / 100).toLocaleString("en-IN", {
    minimumFractionDigits: p % 100 ? 2 : 0,
    maximumFractionDigits: 2,
  });
export function start(
  host: string,
  address: string,
  slot: string,
  delivery: number,
  end: number,
): Session {
  return {
    id: uid(),
    host,
    address,
    slot,
    delivery,
    end,
    joined: [host],
    drafts: {},
    paid: [],
    tickets: {},
    events: [
      {
        at: Date.now(),
        text:
          host +
          " started a Circle Order · " +
          slot +
          " · Order by " +
          time(end),
      },
    ],
  };
}
export const basket = (cart: Cart, r: number) =>
  Object.fromEntries(
    menu[r].filter((i) => cart[i] > 0).map((i) => [i, cart[i]]),
  );
export const amount = (cart: Cart) =>
  Object.entries(cart).reduce((a, [i, q]) => a + dishes[+i][1] * q * 100, 0);
export const tiers = [
  [100000, 5000],
  [200000, 10000],
  [300000, 20000],
];
// All bill math uses integer paise. Largest remainders keep the shared reward exact.
export function ledger(paid: Payment[]) {
  const gross = paid.map((p) => amount(p.items)),
    total = gross.reduce((a, b) => a + b, 0);
  const reward = tiers.filter(([t]) => total >= t).at(-1)?.[1] ?? 0;
  const shares = gross.map((v) => Math.floor((reward * v) / total));
  const rank = gross
    .map((v, i) => ({ i, rem: (reward * v) % total }))
    .sort((a, b) => b.rem - a.rem);
  const remainder = reward - shares.reduce((a, b) => a + b, 0);
  for (let i = 0; i < remainder; i++) shares[rank[i].i]++;
  const rows = restaurants.map((_, r) => {
    const orders = paid.filter((p) => p.r === r),
      count = new Set(orders.map((p) => p.who)).size;
    return {
      r,
      count,
      rate: Math.min(15, Math.max(0, count - 1) * 5),
      value: orders.reduce((a, b) => a + amount(b.items), 0),
    };
  });
  const bills = paid.map((p, i) => {
    const rate = rows[p.r].rate,
      off = Math.round((gross[i] * rate) / 100),
      share = shares[i],
      net = gross[i] - off - share,
      tax = Math.round(net * 0.05);
    return { ...p, gross: gross[i], rate, off, share, tax, due: net + tax };
  });
  return {
    rows,
    total,
    reward,
    bills,
    savings: reward + bills.reduce((a, b) => a + b.off, 0),
  };
}
export function log(o: Session, text: string): Session {
  return { ...o, events: [...o.events, { at: Date.now(), text }] };
}
export function join(o: Session, who: string) {
  return o.joined.includes(who) || Date.now() >= closeAt(o)
    ? o
    : log({ ...o, joined: [...o.joined, who] }, who + " joined the order");
}
export function edit(o: Session, who: string, i: number, delta: number) {
  if (
    Date.now() >= closeAt(o) ||
    o.refunds?.[menu.findIndex((ids) => ids.includes(i))]
  )
    return o;
  const cart = o.drafts[who] || {},
    next = { ...cart, [i]: Math.max(0, (cart[i] || 0) + delta) };
  const changed = { ...join(o, who), drafts: { ...o.drafts, [who]: next } };
  return delta > 0 ? log(changed, who + " added " + dishes[i][0]) : changed;
}
export function quote(o: Session, who: string, r: number) {
  if (o.refunds?.[r] || o.cancelled) return;
  const items = basket(o.drafts[who] || {}, r);
  if (!amount(items)) return;
  return ledger([...o.paid, { who, r, items, charged: 0 }]).bills.at(-1);
}
export function payBasket(o: Session, who: string, r: number) {
  const bill = quote(o, who, r);
  if (!bill || Date.now() >= closeAt(o)) return o;
  const cart = { ...o.drafts[who] };
  menu[r].forEach((i) => delete cart[i]);
  const paid = [...o.paid, { who, r, items: bill.items, charged: bill.due }];
  const name = restaurants[r][0],
    before = ledger(o.paid),
    after = ledger(paid);
  let next = log(
    {
      ...join(o, who),
      paid,
      drafts: { ...o.drafts, [who]: cart },
      tickets: { ...o.tickets, [r]: o.tickets[r] || uid() },
    },
    who + " paid " + money(bill.due) + " at " + name,
  );
  if (after.rows[r].rate > before.rows[r].rate)
    next = log(next, after.rows[r].rate + "% unlocked at " + name);
  if (after.reward > before.reward)
    next = log(next, money(after.reward) + " group discount unlocked");
  return next;
}
export function tracking(o: Session, now: number) {
  return Object.entries(o.tickets).map(([r, ticket], i) => {
    const lock = closeAt(o),
      eta = o.delivery + (5 + Number(r) * 3) * 60000;
    // Accelerate the delivery window when the presenter skips the deadline.
    const finish = o.forced ? lock + 24000 + Number(r) * 4000 : eta;
    const pickup = o.forced
      ? finish - 8000
      : Math.max(lock, finish - 10 * 60000);
    const prep = o.forced ? pickup - 8000 : Math.max(lock, finish - 25 * 60000);
    const stage =
      o.stages?.[+r] ??
      (now >= finish ? 3 : now >= pickup ? 2 : now >= prep ? 1 : 0);
    return { r: +r, ticket, eta, finish, pickup, stage };
  });
}
export function events(o: Session, now: number) {
  if (o.cancelled) return [...o.events].reverse();
  const end = closeAt(o);
  const list = [
    ...o.events,
    {
      at: Math.max(o.events[0].at, end - 300000),
      text: "Deadline approaching · 5 minutes or less left",
    },
    { at: end, text: "Order locked · Unpaid baskets excluded" },
  ];
  if (!o.stages)
    for (const x of tracking(o, now)) {
      const name = restaurants[x.r][0] + " #" + x.ticket;
      list.push(
        { at: x.pickup, text: name + " dispatched" },
        { at: x.finish, text: name + " delivered" },
      );
    }
  return list
    .filter((e) => e.at <= now)
    .reverse()
    .sort((a, b) => b.at - a.at);
}
export function demo(): Circle[] {
  const delivery = new Date(Date.now() + 3600000);
  delivery.setSeconds(0, 0);
  let o = start(
    "Rahul",
    places[0],
    delivery.toLocaleDateString("en-IN", { day: "numeric", month: "short" }) +
      " · " +
      time(+delivery) +
      " – " +
      time(+delivery + 1800000),
    +delivery,
    Date.now() + 1200000,
  );
  for (const [who, r, items] of [
    ["Rahul", 0, { 0: 1, 2: 1 }],
    ["Priya", 1, { 3: 1 }],
    ["Aman", 2, { 6: 1 }],
    ["Neha", 0, { 1: 1, 2: 1 }],
  ] as [string, number, Cart][]) {
    o = payBasket({ ...o, drafts: { ...o.drafts, [who]: items } }, who, r);
  }
  return [
    { name: "Hostel Gang", members: users.slice(0, 5), order: o },
    { name: "College Friends", members: [users[0], ...people.slice(1, 6)] },
    { name: "Project Team", members: [users[0], ...people.slice(5, 8)] },
  ];
}

export function cancel(o: Session, r?: number): Session {
  const now = Date.now();
  if (
    o.cancelled ||
    (r === undefined
      ? now >= closeAt(o)
      : !tracking(o, now).some((t) => t.r === r && t.stage < 2))
  )
    return o;
  const affected = (index: number) => r === undefined || index === r;
  const tickets = { ...o.tickets };
  const refunds = { ...o.refunds };
  for (const key of Object.keys(tickets).map(Number).filter(affected)) {
    refunds[key] = {
      ticket: tickets[key],
      payments: o.paid.filter((p) => p.r === key),
    };
    delete tickets[key];
  }
  const drafts = Object.fromEntries(
    Object.entries(o.drafts).map(([who, cart]) => [
      who,
      r === undefined
        ? {}
        : Object.fromEntries(
            Object.entries(cart).filter(([i]) => !menu[r].includes(+i)),
          ),
    ]),
  );
  return log(
    {
      ...o,
      paid: o.paid.filter((p) => !affected(p.r)),
      tickets,
      refunds,
      drafts,
      cancelled: r === undefined ? now : undefined,
    },
    (r === undefined ? "Circle Order" : restaurants[r][0]) +
      " cancelled · Paid baskets refunded",
  );
}
export function leave(c: Circle, who: string): Circle {
  const members = c.members.filter((n) => n !== who);
  if (!members.length) return c;
  const o = c.order;
  if (!o) return { ...c, members };
  const drafts = { ...o.drafts };
  delete drafts[who];
  const host = o.host === who ? members[0] : o.host;
  return {
    ...c,
    members,
    order: log(
      { ...o, host, drafts, joined: o.joined.filter((n) => n !== who) },
      who +
        " left the Circle" +
        (host !== o.host ? " · " + host + " is now host" : ""),
    ),
  };
}
export function manual(o: Session, now: number): Session {
  return {
    ...o,
    forced: Math.min(now, closeAt(o)),
    stages: Object.fromEntries(tracking(o, now).map((t) => [t.r, t.stage])),
  };
}
export function advanceTicket(o: Session, r: number) {
  if (!o.stages || !o.tickets[r] || o.stages[r] >= 3) return o;
  const stage = o.stages[r] + 1;
  return log(
    { ...o, stages: { ...o.stages, [r]: stage } },
    restaurants[r][0] +
      " #" +
      o.tickets[r] +
      " " +
      ["", "preparing", "dispatched", "delivered"][stage],
  );
}
