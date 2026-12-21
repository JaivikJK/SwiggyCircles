import {
  BadgePercent,
  Clock,
  CheckCircle2,
  FastForward,
  Truck,
} from "lucide-react";
import { restaurants as rs, dishes, Cart } from "./data";
import {
  Session,
  ledger,
  tracking,
  tiers,
  money,
  time,
  countdown,
  closeAt,
  amount,
  basket,
  quote,
} from "./engine";
import type { ReactNode } from "react";
export function Window({ o, now }: { o: Session; now: number }) {
  if (o.cancelled)
    return <p>Order cancelled. Paid baskets have been refunded.</p>;
  const left = countdown(o, now);
  return (
    <div className="window">
      {left !== "Locked" && closeAt(o) - now <= 300000 && (
        <b role="status">Deadline approaching · Finish payment soon</b>
      )}
      <p>
        <b>Delivery window</b> · {o.slot}
        <br />
        {o.address}
      </p>
      <div className="pair">
        <span>Order by {time(o.end)}</span>
        <b>
          <Clock size={15} /> {left}
        </b>
      </div>
      {left === "Locked" && (
        <p role="status">Order locked. Only paid baskets are confirmed.</p>
      )}
    </div>
  );
}
function Pair({ label, value }: { label: string; value: number }) {
  return (
    <div className="pair">
      <span>{label}</span>
      <b>{money(value)}</b>
    </div>
  );
}
type Bill = ReturnType<typeof ledger>["bills"][number];
function BillLines({ bill: b, paid = false }: { bill: Bill; paid?: boolean }) {
  return (
    <>
      <Pair label="Subtotal" value={b.gross} />
      <div className="green">
        <Pair label={"Restaurant · " + b.rate + "%"} value={-b.off} />
        <Pair label="Group reward share" value={-b.share} />
      </div>
      <Pair label="Delivery" value={0} />
      <Pair label="Tax · 5%" value={b.tax} />
      <hr className="my-3" />
      <Pair label={paid ? "Adjusted total" : "To pay"} value={b.due} />
      {paid && (
        <>
          <Pair label="Paid at checkout" value={b.charged} />
          {b.charged !== b.due && (
            <Pair
              label={
                b.charged > b.due ? "Demo credit" : "Demo balance adjustment"
              }
              value={Math.abs(b.charged - b.due)}
            />
          )}
        </>
      )}
    </>
  );
}
function items(cart: Cart) {
  return Object.entries(cart)
    .map(([i, n]) => n + " × " + dishes[+i][0])
    .join(", ");
}
function Progress({ value, reward }: { value: number; reward: number }) {
  const next = tiers.find(([n]) => n > value);
  return (
    <>
      <Pair label="Confirmed group subtotal" value={value} />
      <progress max={next?.[0] || 300000} value={value} />
      <p>
        {next
          ? money(next[0] - value) + " more for " + money(next[1]) + " off"
          : "Highest tier reached"}
      </p>
      <div className="reward">
        <BadgePercent size={20} />
        {reward
          ? money(reward) + " group reward unlocked"
          : "Reach ₹1,000 to save ₹50"}
      </div>
    </>
  );
}
function Restaurant({ r }: { r: number }) {
  return (
    <h3 className="restName">
      <span
        className="photo"
        style={{
          backgroundPosition:
            ((r % 4) * 100) / 3 + "% " + Math.floor(r / 4) * 50 + "%",
        }}
      />
      {rs[r][0]}
    </h3>
  );
}
export function Journey({
  o,
  who,
  now,
  page,
  r,
  go,
  choose,
  browse,
  advance,
  qty,
  pay,
  busy,
  members,
  cancelOrder,
}: {
  o: Session;
  who: string;
  now: number;
  page: string;
  r: number;
  go: (s: string) => void;
  choose: (r: number, p: string) => void;
  browse: () => void;
  advance: () => void;
  qty: (i: number) => ReactNode;
  pay: () => void;
  busy: boolean;
  members: string[];
  cancelOrder?: (r?: number) => void;
}) {
  const locked = now >= closeAt(o),
    { rows, bills, total, reward, savings } = ledger(o.paid),
    tracks = tracking(o, now),
    draft = o.drafts[who] || {};
  const preview = quote(o, who, r),
    mine = bills.filter((b) => b.who === who);
  const refunds = Object.entries(o.refunds || {}).map(([i, refund]) => (
    <section key={i}>
      <Restaurant r={+i} />
      <p>Cancelled · #{refund.ticket}</p>
      {refund.payments.map((p, j) => (
        <Pair key={j} label={p.who + " · Refunded"} value={p.charged} />
      ))}
    </section>
  ));
  if (o.cancelled)
    return (
      <>
        <section>
          <h3>Circle Order cancelled</h3>
          <p>All payments refunded. Start a new order in Circle details.</p>
        </section>
        {refunds}
      </>
    );
  const receipts = (
    <>
      <h2>Group reward by member</h2>
      {Array.from(new Set(bills.map((b) => b.who))).map((n) => (
        <Pair
          key={n}
          label={n}
          value={bills
            .filter((b) => b.who === n)
            .reduce((v, b) => v + b.share, 0)}
        />
      ))}
      <h2>Paid receipts</h2>
      <p>
        The shared reward follows each receipt’s share of confirmed spending.
        Later payments update simulated balances automatically.
      </p>
      {bills.map((b, i) => (
        <details key={i}>
          <summary>
            {b.who} · {rs[b.r][0]} · {money(b.due)}
          </summary>
          <p>{items(b.items)}</p>
          <BillLines bill={b} paid />
        </details>
      ))}
    </>
  );
  if (page === "paid")
    return (
      <>
        <section className="receipt">
          <div className="celebrate">
            <CheckCircle2 size={44} /> <b>Payment successful</b>
            <strong>{money(mine.at(-1)!.charged)}</strong>
          </div>
          {mine.at(-1)!.off + mine.at(-1)!.share > 0 && (
            <div className="reward">
              <BadgePercent /> You saved{" "}
              {money(mine.at(-1)!.off + mine.at(-1)!.share)} on this basket
            </div>
          )}
          <h2>{rs[r][0]}</h2>
          <p>Restaurant order #{o.tickets[r]}</p>
          <BillLines bill={mine.at(-1)!} paid />
        </section>
        <button className="primary" onClick={() => go("order")}>
          View Circle Order
        </button>
        <button className="outline" onClick={() => go("delivery")}>
          Track restaurants
        </button>
      </>
    );
  if (page === "bill")
    return (
      <>
        <section>
          <Restaurant r={r} />
          <Window o={o} now={now} />
        </section>
        {!locked && preview ? (
          <>
            <section>
              {Object.entries(preview.items).map(([i, q]) => (
                <div className="line" key={i}>
                  <span className="flex-1">{dishes[+i][0]}</span>
                  {qty(+i)}
                  {money(q * dishes[+i][1] * 100)}
                </div>
              ))}
              <h3 className="pt-3">If you pay now</h3>
              <BillLines bill={preview} />
              <p>
                Includes only confirmed orders plus this payment. Your reward
                share updates as others pay.
              </p>
            </section>
            <footer>
              <button disabled={busy} className="primary" onClick={pay}>
                {busy ? "Processing…" : "Pay Now · " + money(preview.due)}
              </button>
              <p className="text-center">Simulated payment</p>
            </footer>
          </>
        ) : (
          <button className="outline" onClick={() => go("order")}>
            Return to Circle Order
          </button>
        )}
      </>
    );
  if (page === "delivery")
    return (
      <>
        <section className="tint">
          <h3>
            <Truck /> {tracks.filter((x) => x.stage === 3).length} of{" "}
            {tracks.length} delivered
          </h3>
          <p>
            {o.slot} · {o.address}
          </p>
          Each restaurant delivers independently.
          {o.stages ? (
            <p>Use Demo Mode to advance each delivery.</p>
          ) : (
            o.forced && <p>Demo clock accelerated</p>
          )}
        </section>
        {refunds}
        {!tracks.length && <p>No confirmed orders.</p>}
        {tracks.map((x) => (
          <section key={x.r}>
            <div className="pair">
              <Restaurant r={x.r} />#{x.ticket}
            </div>
            <p>
              ETA {time(x.eta)} · {money(rows[x.r].value)}
            </p>
            <b className="green">
              {
                ["Order Confirmed", "Preparing", "Picked Up", "Delivered"][
                  x.stage
                ]
              }
            </b>
            <progress max={4} value={x.stage + 1} />
            {cancelOrder && who === o.host && x.stage < 2 && (
              <button className="danger" onClick={() => cancelOrder(x.r)}>
                Cancel {rs[x.r][0]} order
              </button>
            )}
            {bills
              .filter((b) => b.r === x.r)
              .map((b, i) => (
                <p key={i}>
                  {b.who} · {items(b.items)}
                </p>
              ))}
          </section>
        ))}
      </>
    );
  if (page === "discount")
    return (
      <>
        <section className="tint">
          <h2>{money(savings)} saved together</h2>
          <Progress value={total} reward={reward} />
          {tiers.map(([n, v]) => (
            <p key={n}>
              {money(n)} → {money(v)} {total >= n ? "✓" : "· Upcoming"}
            </p>
          ))}
          Highest tier only
        </section>
        <h2>Restaurant savings</h2>
        <p>2 paid members save 5% · 3 save 10% · 4+ save 15%</p>
        {rows.map((x) => (
          <div className="line" key={x.r}>
            <b className="flex-1">{rs[x.r][0]}</b>
            {x.count} paid <b className="green">{x.rate}%</b>
          </div>
        ))}
        {receipts}
      </>
    );
  return (
    <>
      <section className="tint">
        <div className="pair">
          <b>
            {locked ? "Locked" : "Active"} · #{o.id}
          </b>
          Hosted by {o.host}
        </div>
        <Window o={o} now={now} />
        <p>
          One delivery window, separate couriers. Pay for each restaurant
          individually.
        </p>
      </section>
      {!locked && (
        <button className="primary" onClick={browse}>
          Browse restaurants
        </button>
      )}
      <section className="savings">
        <h3>{money(savings)} saved together</h3>
        <Progress value={total} reward={reward} />
        <button className="link" onClick={() => go("discount")}>
          Savings breakdown →
        </button>
      </section>
      <div className="pair">
        <h3>Restaurant orders</h3>
        <button className="green" onClick={() => go("delivery")}>
          Track orders →
        </button>
      </div>
      {refunds}
      {rows
        .slice()
        .sort(
          (a, b) =>
            Number(!!amount(basket(draft, b.r))) -
            Number(!!amount(basket(draft, a.r))),
        )
        .map((x) => {
          const pending = members.filter((n) =>
            amount(basket(o.drafts[n] || {}, x.r)),
          );
          if (!x.count && (!pending.length || locked)) return null;
          const myCart = amount(basket(draft, x.r));
          return (
            <section key={x.r}>
              <div className="pair">
                <Restaurant r={x.r} />
                <b>{money(x.value)}</b>
              </div>
              <b className="green">
                {x.count} paid ·{" "}
                {x.rate ? x.rate + "% unlocked" : "No discount yet"}
              </b>
              <progress value={x.count} max={4} />
              {!locked && x.count < 4 && (
                <p>
                  {Math.max(2, x.count + 1) - x.count} more for {x.rate + 5}%
                  off
                </p>
              )}
              {bills
                .filter((b) => b.r === x.r)
                .map((b, i) => (
                  <div key={i}>
                    <Pair label={b.who + " · Paid"} value={b.gross} />
                    <p>{items(b.items)}</p>
                  </div>
                ))}
              {!locked &&
                pending.map((n) => (
                  <Pair
                    key={n}
                    label={n + " · Unpaid"}
                    value={amount(basket(o.drafts[n], x.r))}
                  />
                ))}
              {!locked && (
                <>
                  <button className="link" onClick={() => choose(x.r, "menu")}>
                    {myCart ? "Edit basket" : "Add items"} →
                  </button>
                  {!!myCart && (
                    <button
                      className="primary"
                      onClick={() => choose(x.r, "bill")}
                    >
                      Checkout · {rs[x.r][0]}
                    </button>
                  )}
                </>
              )}
            </section>
          );
        })}
      {!total && (
        <p>No paid orders yet. Unpaid baskets don’t count toward discounts.</p>
      )}
      <h2>Members · {members.length}</h2>
      {members.map((n) => (
        <div key={n} className="pair">
          <b>
            {n}
            {n === who ? " (you)" : ""}
          </b>
          {[
            o.paid.some((p) => p.who === n) && "Paid",
            !!amount(o.drafts[n] || {}) && (locked ? "Excluded" : "Unpaid"),
          ]
            .filter(Boolean)
            .join(" · ") || (o.joined.includes(n) ? "Joined" : "Invited")}
        </div>
      ))}
      {!locked && (
        <button className="subtle" onClick={advance}>
          <FastForward size={17} /> DEMO ADVANCE TIME
        </button>
      )}
      {!locked && who === o.host && cancelOrder && (
        <button className="danger" onClick={() => cancelOrder()}>
          Cancel Circle Order
        </button>
      )}
    </>
  );
}
