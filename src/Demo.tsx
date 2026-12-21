import {
  Session,
  advanceTicket,
  amount,
  basket,
  closeAt,
  log,
  manual,
  money,
  quote,
  tracking,
} from "./engine";
import { restaurants } from "./data";
export function Demo({
  o,
  who,
  now,
  update,
  pay,
  notify,
  track,
}: {
  o: Session;
  who: string;
  now: number;
  update: (next: Session) => void;
  pay: (r: number) => void;
  notify: (next: Session) => void;
  track: (next: Session) => void;
}) {
  const open = now < closeAt(o);
  const drafts = restaurants.filter((x) =>
    amount(basket(o.drafts[who] || {}, x[4])),
  );
  return (
    <div className="demoTools">
      {open && (
        <>
          <button
            onClick={() =>
              notify(log(o, o.host + " invited you to order · " + o.slot))
            }
          >
            Trigger invitation
          </button>
          {drafts.length ? (
            drafts.map(([name, , , , i]) => (
              <button key={i} onClick={() => pay(i)}>
                Simulate payment · {name} · {money(quote(o, who, i)!.due)}
              </button>
            ))
          ) : (
            <p>Add an item to simulate a payment.</p>
          )}
          <button onClick={() => track({ ...o, forced: Date.now() })}>
            Advance to deadline · Auto delivery
          </button>
        </>
      )}
      {!o.stages && (
        <button onClick={() => track(manual(o, Date.now()))}>
          {open ? "Lock & track manually" : "Switch to manual tracking"}
        </button>
      )}
      {o.stages &&
        tracking(o, now).map((t) => (
          <button
            key={t.r}
            disabled={t.stage === 3}
            onClick={() => update(advanceTicket(o, t.r))}
          >
            {["Prepare", "Dispatch", "Deliver", "Delivered"][t.stage]} ·{" "}
            {restaurants[t.r][0]}
          </button>
        ))}
    </div>
  );
}
