const assert = require("node:assert/strict");
const esbuild = require("esbuild");
const { outputFiles } = esbuild.buildSync({
  entryPoints: ["src/engine.ts"],
  platform: "node",
  bundle: true,
  write: false,
});
const mod = { exports: {} };
new Function("module", outputFiles[0].text)(mod);
const {
  ledger,
  edit,
  demo,
  payBasket,
  tracking,
  events,
  quote,
  start,
  amount,
} = mod.exports;
let o = demo()[0].order;
assert.equal(o.paid.length, 4);
assert.equal(ledger(o.paid).total, 113400);
assert.equal(ledger(o.paid).reward, 5000);
assert.equal(ledger(o.paid).rows[0].rate, 5);
assert.equal(new Set(Object.values(o.tickets)).size, 3);
const seed = o;
o = start("A", "Home", "Evening", Date.now() + 3600000, Date.now() + 90000);
for (const [n, rate] of [
  ["A", 0],
  ["A", 0],
  ["B", 5],
  ["C", 10],
  ["D", 15],
  ["E", 15],
]) {
  const before = ledger(o.paid);
  o = edit(edit(o, n, 0, 1), n, 3, 1);
  assert.deepEqual(ledger(o.paid), before);
  const q = quote(o, n, 0);
  o = payBasket(o, n, 0);
  assert.equal(o.paid.at(-1).charged, q.due);
  assert.equal(ledger(o.paid).rows[0].rate, rate);
  assert.ok(o.drafts[n][3]);
  assert.equal(payBasket(o, n, 0), o);
}
assert.equal(Object.keys(o.tickets).length, 1);
o = payBasket(o, "A", 1);
assert.equal(ledger(o.paid).rows[1].rate, 0);
for (let count = 1; count < 45; count++) {
  const x = ledger(Array(count).fill(o.paid[0]));
  assert.equal(
    x.reward,
    x.total >= 300000
      ? 20000
      : x.total >= 200000
        ? 10000
        : x.total >= 100000
          ? 5000
          : 0,
  );
  assert.equal(
    x.bills.reduce((s, b) => s + b.share, 0),
    x.reward,
  );
  for (const b of x.bills)
    assert.equal(b.gross - b.off - b.share + b.tax, b.due);
}
const now = Date.now();
o = { ...o, end: now - 1 };
assert.equal(edit(o, "B", 0, 1), o);
assert.equal(payBasket(o, "B", 1), o);
assert.ok(events(o, now).some((x) => x.text.includes("locked")));
assert.ok(events(o, now).some((x) => x.text.includes("approaching")));
for (const [seconds, stage] of [
  [0, 0],
  [9, 1],
  [17, 2],
  [25, 3],
])
  assert.equal(
    tracking({ ...seed, forced: now }, now + seconds * 1000)[0].stage,
    stage,
  );
console.log("Engine checks passed");
const { cancel, leave, manual, advanceTicket } = mod.exports;
let active = edit(seed, "Jaivik", 0, 1);
const partial = cancel(active, 0);
assert.equal(partial.paid.length, 2);
assert.equal(ledger(partial.paid).reward, 0);
assert.equal(ledger(partial.paid).total, 62800);
assert.equal(partial.refunds[0].payments.length, 2);
assert.equal(edit(partial, "Jaivik", 0, 1), partial);
assert.equal(tracking(partial, now).length, 2);
const stopped = cancel(active);
assert.equal(stopped.paid.length, 0);
assert.equal(tracking(stopped, now).length, 0);
assert.equal(edit(stopped, "Neha", 4, 1), stopped);
const c = { name: "Test", order: active, members: ["Rahul", "Jaivik"] };
assert.equal(leave(c, "Rahul").order.host, "Jaivik");
assert.equal(leave(c, "Rahul").order.paid.length, 4);
assert.equal(leave(c, "Jaivik").order.drafts.Jaivik, undefined);
let m = manual(active, Date.now());
for (let x = 1; x <= 3; x++) m = advanceTicket(m, 0);
assert.deepEqual(
  tracking(m, Date.now()).map((x) => x.stage),
  [3, 0, 0],
);
assert.equal(cancel(m, 0), m);
assert.equal(cancel(m), m);
assert.equal(cancel(m, 1).paid.length, 3);
