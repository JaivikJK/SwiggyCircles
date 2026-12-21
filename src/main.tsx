import { Demo } from "./Demo";
import { loadDemo, resetDemo, resetKey, DemoState } from "./storage";
import { cancel, leave, ledger, log } from "./engine";
import { Journey, Window } from "./CircleOrder";
import {
  users,
  Circle,
  edit,
  join,
  closeAt,
  countdown,
  time,
  amount,
  basket,
  events,
  start,
  payBasket,
} from "./engine";
import { useRef, useState, useEffect, ReactNode } from "react";
import { createRoot } from "react-dom/client";
import {
  Bell,
  Search,
  Users,
  ArrowRight,
  ArrowLeft,
  ShoppingBag,
  Utensils,
  Store,
  Heart,
  ChevronDown,
  ChevronRight,
  Star,
  CheckCircle2,
  Plus,
  Clock,
  SlidersHorizontal,
  House,
  MapPin,
  TicketPercent,
  UserPlus,
  ShoppingCart,
} from "lucide-react";
import "@fontsource-variable/dm-sans";
import "./style.css";
import {
  restaurants as rs,
  menu,
  dishes as d,
  people,
  places,
  categories,
  Order,
  Cart,
} from "./data";
function useSaved<K extends keyof DemoState>(key: K, initial: DemoState) {
  const [v, set] = useState<DemoState[K]>(() => initial[key]);
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(v));
    } catch {
      document.body.classList.add("unsaved");
    }
  }, [v]);
  return [v, set] as const;
}
function Photo({ i, cat = false }: { i: number; cat?: boolean }) {
  if (!cat && i >= 12)
    return (
      <div
        className="photo"
        style={{
          backgroundImage: "url(/extras.jpg)",
          backgroundSize: "400% 200%",
          backgroundPosition:
            (((i - 12) % 4) * 100) / 3 +
            "% " +
            Math.floor((i - 12) / 4) * 100 +
            "%",
        }}
      />
    );
  return (
    <div
      className={cat ? "category" : "photo"}
      style={{
        backgroundPosition:
          ((i % 4) * 100) / 3 +
          "% " +
          Math.floor(i / 4) * (cat ? 100 : 50) +
          "%",
      }}
    />
  );
}
function portrait(n: string) {
  const i = users.indexOf(n);
  return i >= 0 && i < 9
    ? {
        backgroundImage: "url(/friends.jpg)",
        backgroundSize: "300% 300%",
        backgroundPosition: (i % 3) * 50 + "% " + Math.floor(i / 3) * 50 + "%",
        color: "transparent",
      }
    : {};
}
function Faces({ names }: { names: string[] }) {
  return (
    <span className="faces">
      {names.map((n) => (
        <i key={n} title={n} style={portrait(n)}>
          {n[0]}
        </i>
      ))}
    </span>
  );
}
function Row({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2">{children}</div>
  );
}
function Root() {
  const [session, setSession] = useState(() => ({
    initial: loadDemo(),
    revision: 0,
  }));
  useEffect(() => {
    function sync(e: StorageEvent) {
      if (e.key === resetKey && e.newValue) window.location.reload();
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  function reset() {
    const initial = resetDemo();
    document.body.classList.remove("unsaved");
    setSession((s) => ({ initial, revision: s.revision + 1 }));
    window.scrollTo(0, 0);
  }
  return (
    <App
      key={session.revision}
      initial={session.initial}
      afterReset={session.revision > 0}
      onReset={reset}
    />
  );
}
function App({
  initial,
  afterReset,
  onReset,
}: {
  initial: DemoState;
  afterReset: boolean;
  onReset: () => void;
}) {
  const [groups, setGroups] = useSaved("circles-v2", initial);
  const [who, switchUser] = useSaved("perspective", initial);
  const [now, tick] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const dialog = useRef<HTMLDialogElement>(null);
  const [notice, showNotice] = useState(afterReset);
  const [resetFailed, showFailure] = useState(false);
  useEffect(() => {
    if (afterReset) {
      const timer = setTimeout(() => showNotice(false), 4000);
      return () => clearTimeout(timer);
    }
  }, [afterReset]);
  const [id, select] = useSaved("current", initial),
    [singles, setSingles] = useSaved("personal-v2", initial),
    [addr, address] = useSaved("address", initial),
    [likes, like] = useSaved("likes", initial);
  const [history, setHistory] = useState(
      afterReset ? ["home", "circles"] : ["home"],
    ),
    page = history.at(-1)!;
  const [r, rest] = useState(0),
    [q, query] = useState(""),
    [filter, F] = useState(""),
    [name, N] = useState(""),
    [members, M] = useState<string[]>([]),
    [error, E] = useState(""),
    [busy, B] = useState(false);
  const trail = useRef<{ id: number; r: number }[]>([]);
  const go = (p: string) => {
    if (
      p === "order" &&
      ["browse", "menu", "paid", "bill"].includes(page) &&
      history.includes("order")
    ) {
      setHistory(history.slice(0, history.lastIndexOf("order") + 1));
      E("");
      window.scrollTo(0, 0);
      return;
    }
    trail.current[history.length] = { id, r };
    E("");
    setHistory((h) => (p === "home" ? ["home"] : [...h, p]));
    window.scrollTo(0, 0);
  };
  const back = () => {
    const old = trail.current[history.length - 1];
    if (old) {
      select(old.id);
      rest(old.r);
    }
    E("");
    setHistory((h) => h.slice(0, -1));
  };
  const singleKey = (i: number) => who + "-" + i;
  const solo =
    singles[singleKey(r)] ??
    ({
      slot: "30–40 min",
      deadline: "",
      address: addr,
      host: who,
      cart: {},
      start: Date.now(),
    } as Order);
  const g = groups[id],
    o = solo,
    session = g?.order,
    group = !!g,
    cart = group ? session?.drafts[who] || {} : solo.cart;
  const locked = !!session && now >= closeAt(session);
  const blocked = locked || !!session?.refunds?.[r];

  const patch = (v: Partial<Circle>) =>
    setGroups(groups.map((x, i) => (i === id ? { ...x, ...v } : x)));
  const update = (v: Partial<Order>) =>
    setSingles({ ...singles, [singleKey(r)]: { ...solo, ...v } });
  const open = (i: number, p: string) => {
    select(i);
    go(p);
  };
  const browse = () => {
    query("");
    F("");
    go("browse");
  };
  const add = (i: number, k: number) =>
    session
      ? patch({ order: edit(session, who, i, k) })
      : update({ cart: { ...cart, [i]: (cart[i] || 0) + k } });
  const ids = Object.keys(cart)
    .map(Number)
    .filter((i) => cart[i]);
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  const total = sum(ids.map((i) => cart[i] * d[i][1]));
  const rows = rs
    .map((_, i) => ({ i, mine: amount(basket(cart, i)) / 100 }))
    .filter((x) => x.mine);
  const discount = sum(
      rows.map(({ mine, i }) =>
        i === 1
          ? mine > 499
            ? 100
            : 0
          : Math.min(
              [80, 0, 100, 60, 70, 50, 80, 90][i],
              Math.round(mine * [0.4, 0, 0.5, 0.2, 0.3, 0.15, 0.25, 0.3][i]),
            ),
      ),
    ),
    tax = Math.round((total - discount) * 0.05),
    fee = group ? 0 : 35,
    pay = total - discount + tax + fee;

  const qty = (i: number) =>
    blocked ? (
      <b>{session?.refunds?.[r] ? "Cancelled" : "Locked"}</b>
    ) : (
      <div className="qty">
        {cart[i] ? (
          <>
            <button aria-label="Remove one" onClick={() => add(i, -1)}>
              −
            </button>
            {cart[i]}
            <button aria-label="Add one" onClick={() => add(i, 1)}>
              +
            </button>
          </>
        ) : (
          <button onClick={() => add(i, 1)}>ADD +</button>
        )}
      </div>
    );
  const action = (label: string, fn: () => void) => (
    <button className="primary" disabled={busy} onClick={fn}>
      {label}
      <ArrowRight size={18} />
    </button>
  );
  const title = (s: string) => (
    <h1>
      <button aria-label="Go back" onClick={back}>
        <ArrowLeft />
      </button>
      {s}
    </h1>
  );
  const location = (
    <select value={addr} onChange={(e) => address(e.target.value)}>
      {places.map((x) => (
        <option key={x}>{x}</option>
      ))}
    </select>
  );
  const search = (
    <label className="search">
      <Search size={21} />
      <input
        placeholder="Search for restaurants and food"
        type="search"
        value={q}
        onChange={(e) => query(e.target.value)}
      />
    </label>
  );
  const home = page === "home";
  const nav = (
    <nav>
      {["Food", "Instamart", "Dineout", "Circles"].map((x, i) => (
        <button
          key={x}
          className={
            (!i && home) || (i === 3 && page === "circles") ? "active" : ""
          }
          onClick={() => go(["home", "Instamart", "Dineout", "circles"][i])}
        >
          {[<Utensils />, <ShoppingBag />, <Store />, <Users />][i]}
          {x}
          {i === 3 && <small>NEW</small>}
        </button>
      ))}
    </nav>
  );
  const match = rs.filter(
    (x, i) =>
      [x[0], x[1], ...menu[i].map((j) => d[j][0])]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()) &&
      (!filter ||
        (filter === "Rating 4.5+" && +x[2] >= 4.5) ||
        (filter === "Under 30 min" && parseInt(x[3]) < 30) ||
        (filter === "Saved" && likes.includes(i)) ||
        categories.indexOf(filter) === [2, 1, 0, 3, 4, 5, 6, 7][i]),
  );
  const discovery = (
    <>
      {!q && (
        <>
          <Row>
            <h2>What’s on your mind?</h2>
            <div className="arrows">
              {[-1, 1].map((k) => (
                <button
                  key={k}
                  aria-label={
                    k === 1 ? "Next categories" : "Previous categories"
                  }
                  onClick={() => {
                    const a = document.querySelector(".cats")!;
                    a.scrollBy({ left: k * 270, behavior: "smooth" });
                    if (a.scrollWidth === a.clientWidth) {
                      const b = Array.from(a.children) as HTMLElement[];
                      b.forEach(
                        (c) =>
                          (c.style.order = String(
                            (+c.style.order - k + 8) % 8,
                          )),
                      );
                    }
                  }}
                >
                  {k === 1 ? <ArrowRight /> : <ArrowLeft />}
                </button>
              ))}
            </div>
          </Row>
          <div className="cats">
            {categories.map((x, i) => (
              <button
                key={x}
                style={{ order: i }}
                className={filter === x ? "active" : ""}
                onClick={() => F(filter === x ? "" : x)}
              >
                <Photo cat i={i} />
                {x}
              </button>
            ))}
          </div>
        </>
      )}
      <Row>
        <h2>{q ? "Search results" : "Popular restaurants"}</h2>
        <label className="filter">
          <SlidersHorizontal size={16} />
          {filter || "Filters"}
          <select
            aria-label="Filter restaurants"
            value={filter}
            onChange={(e) => F(e.target.value)}
          >
            <option value="">All restaurants</option>
            {["Rating 4.5+", "Under 30 min", "Saved", ...categories].map(
              (x) => (
                <option key={x}>{x}</option>
              ),
            )}
          </select>
        </label>
      </Row>
      {!match.length && (
        <section>
          No matches.{" "}
          <button
            onClick={() => {
              F("");
              query("");
            }}
          >
            Show all restaurants
          </button>
        </section>
      )}
      <div className="restaurants">
        {match.map((x) => {
          const i = x[4];
          return (
            <article key={i}>
              <button
                className="text-left w-full"
                onClick={() => {
                  rest(i);
                  if (home) {
                    select(-1);
                    if (singles[singleKey(i)]?.paid) {
                      const next = { ...singles };
                      delete next[singleKey(i)];
                      setSingles(next);
                    }
                  }
                  go("menu");
                }}
              >
                <div className="cover">
                  <Photo i={i} />
                  <strong>
                    {page === "browse" && session
                      ? session.refunds?.[i]
                        ? "Cancelled"
                        : ledger(session.paid).rows[i].count +
                          " paid · up to 15% off"
                      : x[5]}
                  </strong>
                </div>
                <h3>{x[0]}</h3>
                <b>
                  <Star size={17} fill="white" /> {x[2]} · {x[3]} min
                </b>
                <p>
                  {x[1]} · ₹{d[menu[i][0]][1]} for one
                </p>
              </button>
              <button
                className="heart"
                aria-label="Save restaurant"
                onClick={() =>
                  like(
                    likes.includes(i)
                      ? likes.filter((j) => j !== i)
                      : [...likes, i],
                  )
                }
              >
                <Heart fill={likes.includes(i) ? "#fc6019" : "#0004"} />
              </button>
            </article>
          );
        })}
      </div>
    </>
  );
  const contacts = users.filter(
    (n) => n !== who && (page !== "invite" || !g.members.includes(n)),
  );
  const enter = (i: number) => {
    const x = groups[i];
    setGroups(
      groups.map((c, j) =>
        j === i ? { ...x, order: join(x.order!, who) } : c,
      ),
    );
    open(i, "order");
  };
  const active = groups.map(
    (x, i) =>
      x.members.includes(who) &&
      x.order && (
        <section key={i}>
          <Row>
            <h3>{x.name}</h3>
            <b className="green">
              {x.order.cancelled
                ? "Cancelled"
                : now >= closeAt(x.order)
                  ? "Locked"
                  : "Active"}
            </b>
          </Row>
          <Faces names={x.members} />
          <p>
            {x.order.host} · Circle Order · #{x.order.id}
          </p>
          <Window o={x.order} now={now} />
          {action(
            now >= closeAt(x.order) || x.order.joined.includes(who)
              ? "View Circle Order"
              : "Join Order",
            () => enter(i),
          )}
        </section>
      ),
  );
  const feed = groups
    .flatMap((x, i) =>
      x.members.includes(who) && x.order
        ? events(x.order, now).map((e) => ({ ...e, i }))
        : [],
    )
    .sort((a, b) => b.at - a.at);
  const [read, mark] = useSaved("read", initial);
  useEffect(() => {
    if (page === "notifications")
      mark((prev) => ({ ...prev, [who]: Date.now() }));
  }, [page, who, feed.length]);
  const resetButton = (
    <>
      <button
        className="link"
        onClick={() => {
          showFailure(false);
          dialog.current?.showModal();
        }}
      >
        Reset Demo
      </button>
      <dialog className="resetDialog" ref={dialog} aria-labelledby="resetTitle">
        <h3 id="resetTitle">Restore Hostel Gang?</h3>
        <p>
          This replaces all Circles, orders, payments, notifications and
          preferences in this browser with the original five-member demo.
        </p>
        {resetFailed && (
          <p role="alert">Reset failed. Allow site storage and try again.</p>
        )}
        <Row>
          <button autoFocus onClick={() => dialog.current?.close()}>
            Cancel
          </button>
          <button
            className="link"
            onClick={() => {
              try {
                onReset();
              } catch {
                showFailure(true);
              }
            }}
          >
            Reset now
          </button>
        </Row>
      </dialog>
    </>
  );
  const switcher = (
    <details className="demo" key={page}>
      <summary>Demo Mode · {who}</summary>
      <div className="switcher">
        <label>
          Viewing as{" "}
          <select
            disabled={busy}
            aria-label="Switch user"
            value={who}
            onChange={(e) => {
              const n = e.target.value;
              if (page === "order" && session && g.members.includes(n))
                patch({ order: join(session, n) });
              switchUser(n);
              E("");

              trail.current = [];
              setHistory([
                "home",
                "circles",
                ...(page === "notifications"
                  ? ["notifications"]
                  : page === "order" && g?.members.includes(n)
                    ? ["order"]
                    : []),
              ]);
              window.scrollTo(0, 0);
            }}
          >
            {users.map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        {resetButton}
      </div>
      {session &&
      g.members.includes(who) &&
      !session.cancelled &&
      ["order", "bill", "delivery", "menu", "browse"].includes(page) ? (
        <Demo
          o={session}
          who={who}
          now={now}
          update={(order) => patch({ order })}
          notify={(order) => {
            patch({ order });
            go("notifications");
          }}
          track={(order) => {
            patch({ order });
            tick(Date.now());
            go("delivery");
          }}
          pay={(i) => {
            rest(i);
            payCircle(i);
          }}
        />
      ) : (
        <p>
          Open a Circle Order for payment, invitation and delivery controls.
        </p>
      )}
    </details>
  );
  function payCircle(index = r) {
    if (!session || busy || Date.now() >= closeAt(session)) return;
    B(true);
    setTimeout(() => {
      const result = payBasket(session, who, index);
      B(false);
      tick(Date.now());
      if (result === session) return E("Deadline reached. Payment cancelled.");
      patch({ order: result });
      trail.current = [];
      setHistory(["home", "circles", "order", "paid"]);
      window.scrollTo(0, 0);
    }, 850);
  }

  const create = () => {
    if (
      !name.trim() ||
      groups.some((x) => x.name.toLowerCase() === name.trim().toLowerCase())
    )
      return E("Choose a unique Circle name.");

    setGroups([...groups, { name: name.trim(), members: [who, ...members] }]);
    open(groups.length, "success");
  };
  return (
    <>
      <div
        ref={(el) => {
          if (el) el.inert = busy;
        }}
        aria-busy={busy}
      >
        <header>
          <div className="bar">
            <button aria-label="Swiggy home" onClick={() => go("home")}>
              <svg width="42" height="46" viewBox="0 0 40 48">
                <path
                  fill="#fc8019"
                  d="M20 47C17 44 1 28 1 18C1 -5 36 -6 39 15H24V5L17 7V21H38L36 26H9L13 32H24V40Z"
                />
                <path fill="#fc8019" d="M24 26H36Q33 34 24 42Z" />
              </svg>
            </button>
            <button className="loc" onClick={() => go("location")}>
              <b>
                {addr.split(",")[0]} <ChevronDown size={17} />
              </b>
              <p>{addr.slice(addr.indexOf(",") + 2)}</p>
            </button>
            {home && search}
            <button
              className={
                feed.some((e) => e.at > (read[who] || 0))
                  ? "bell"
                  : "bell clear"
              }
              aria-label="Notifications"
              onClick={() => go("notifications")}
            >
              <Bell />
            </button>
            <button
              className="profile"
              style={portrait(who)}
              aria-label="Profile"
              onClick={() => go("profile")}
            >
              {who[0]}
            </button>
          </div>
          {home && nav}
        </header>
        <main className={home || page === "browse" ? "wide" : ""}>
          {notice && (
            <div className="resetSuccess" role="status">
              <CheckCircle2 size={18} /> Demo reset successfully. Hostel Gang is
              ready.
            </div>
          )}
          {!home && switcher}
          {session && ["menu", "browse"].includes(page) && (
            <div className="notice">
              {g.name} · {locked ? "Locked" : countdown(session, now) + " left"}
              {locked && " · Unpaid items excluded"}
            </div>
          )}
          {home && (
            <>
              {!q && (
                <div className="hero">
                  <div>
                    <b>
                      <Users /> Swiggy Circles
                    </b>
                    <h1>
                      Order together. <em>Save more.</em>
                    </h1>
                    <p>
                      Choose different restaurants. Pay separately. Save as a
                      group.
                    </p>
                    {action("Explore Circles", () => go("circles"))}
                  </div>
                </div>
              )}
              {discovery}
            </>
          )}
          {page === "circles" && (
            <>
              {title("Your Circles")}
              <p>
                Pick your own restaurants and pay separately. Every paid basket
                helps the group save.
              </p>
              <Row>
                {action("Create Circle", () => {
                  N("");
                  M([]);
                  go("create");
                })}
                <button className="outline" onClick={() => go("join")}>
                  Join Circle
                </button>
              </Row>
              <h2>Circle Orders</h2>
              {!active.some(Boolean) && (
                <p>No orders yet. Open a Circle to start one.</p>
              )}
              {active}
              <h2>All Circles</h2>
              {groups.map(
                (x, i) =>
                  x.members.includes(who) && (
                    <button
                      className="panel"
                      key={i}
                      onClick={() => open(i, "details")}
                    >
                      <Row>
                        <div>
                          <h3>{x.name}</h3>
                          {x.members.length}{" "}
                          {x.members.length === 1 ? "member" : "members"}
                        </div>
                        <Faces names={x.members} />
                        <ChevronRight />
                      </Row>
                    </button>
                  ),
              )}
            </>
          )}
          {page === "notifications" && (
            <>
              {title("Notifications")}
              {groups.map(
                (x, i) =>
                  x.members.includes(who) &&
                  x.order &&
                  !x.order.joined.includes(who) &&
                  now < closeAt(x.order) && (
                    <section className="tint" key={i}>
                      <h3>
                        {x.order.host} invited you to {x.name}
                      </h3>
                      <Window o={x.order} now={now} />
                      {action("Join Order", () => enter(i))}
                    </section>
                  ),
              )}
              {!feed.length && <p>No notifications yet.</p>}
              {feed.map((e, j) => (
                <button key={j} className="panel" onClick={() => enter(e.i)}>
                  <Row>
                    <b>{groups[e.i].name}</b>
                    {time(e.at)}
                  </Row>
                  <p>{e.text}</p>
                  {e.text.includes("started") &&
                  now < closeAt(groups[e.i].order!)
                    ? "Join Order →"
                    : "View order →"}
                </button>
              ))}
            </>
          )}
          {page === "join" && (
            <>
              {title("Join Circle")}
              <section>
                Priya invited you to<h2>Weekend Foodies</h2>
                {groups.some(
                  (x) =>
                    x.name === "Weekend Foodies" && x.members.includes(who),
                )
                  ? "Already joined"
                  : action("Accept invitation", () => {
                      const existing = groups.findIndex(
                        (x) => x.name === "Weekend Foodies",
                      );
                      if (existing >= 0) {
                        setGroups(
                          groups.map((x, i) =>
                            i === existing
                              ? { ...x, members: [...x.members, who] }
                              : x,
                          ),
                        );
                        open(existing, "success");
                        return;
                      }
                      setGroups([
                        ...groups,
                        {
                          name: "Weekend Foodies",
                          members: Array.from(new Set([who, "Priya", "Kabir"])),
                        },
                      ]);
                      open(groups.length, "success");
                    })}
              </section>
            </>
          )}
          {(page === "create" || page === "invite") && (
            <>
              {title(page === "invite" ? "Invite friends" : "Create Circle")}
              {page === "create" && (
                <input
                  placeholder="Circle name"
                  maxLength={28}
                  value={name}
                  onChange={(e) => N(e.target.value)}
                />
              )}
              <h2>Invite members · {members.length}</h2>
              <Faces names={members} />
              {!contacts.length && (
                <p>Everyone in your contacts is already here.</p>
              )}
              {contacts.map((n) => (
                <label className="line" key={n}>
                  <Faces names={[n]} />
                  {n}
                  <input
                    type="checkbox"
                    checked={members.includes(n)}
                    onChange={() =>
                      M(
                        members.includes(n)
                          ? members.filter((x) => x !== n)
                          : [...members, n],
                      )
                    }
                  />
                </label>
              ))}
              {page === "create"
                ? action(
                    members.length ? "Review Circle" : "Continue on my own",
                    () =>
                      name.trim() ? go("review") : E("Enter a Circle name."),
                  )
                : action("Send invitations", () => {
                    if (!members.length) return E("Select a friend.");
                    patch({
                      members: [...g.members, ...members],
                      order:
                        session && !locked
                          ? log(
                              session,
                              who +
                                " invited " +
                                members.join(", ") +
                                " · " +
                                session.slot,
                            )
                          : session,
                    });
                    back();
                  })}
            </>
          )}
          {page === "review" && (
            <>
              {title(name)}
              <section>
                <Faces names={members} />
                <p>
                  {members.join(", ") ||
                    "Just you for now. Invite friends whenever you’re ready."}
                </p>
                {action("Create Circle", create)}
              </section>
            </>
          )}
          {page === "success" && g && (
            <section>
              <CheckCircle2 className="green" />
              <h2>{g.name} is ready!</h2>
              {action(
                "View Circle",
                () => (
                  (trail.current = []),
                  setHistory(["home", "circles", "details"])
                ),
              )}
            </section>
          )}
          {page === "details" && g && (
            <>
              {title(g.name)}
              <Faces names={g.members} />
              {g.archive?.map((a) => (
                <details key={a.id}>
                  <summary>
                    Past order #{a.id} · {a.slot}
                  </summary>
                  <Journey
                    o={a}
                    now={now}
                    page="delivery"
                    members={g.members}
                    who={who}
                    r={r}
                    go={go}
                    choose={() => {}}
                    browse={browse}
                    advance={() => {}}
                    qty={qty}
                    pay={payCircle}
                    busy={busy}
                  />
                </details>
              ))}
              {g.order ? (
                <>
                  {active[id]}
                  {locked && action("Start a Circle Order", () => go("start"))}
                </>
              ) : (
                <section>
                  <p>No active orders yet</p>
                  {action("Start a Circle Order", () => go("start"))}
                </section>
              )}
              <Row>
                <h2>Members ({g.members.length})</h2>
                <button
                  onClick={() => {
                    M([]);
                    go("invite");
                  }}
                >
                  <UserPlus size={18} /> Invite members
                </button>
              </Row>
              {g.members.map((n) => (
                <div className="line" key={n}>
                  <Faces names={[n]} />
                  {n}
                  {n === who ? (
                    " (me)"
                  ) : !locked &&
                    (session?.host === n ||
                      session?.paid.some((p) => p.who === n)) ? (
                    <span
                      className="ml-auto green"
                      title="Active hosts and paid members can be removed after locking"
                    >
                      {session.host === n ? "Host" : "Paid"}
                    </span>
                  ) : (
                    <button
                      className="ml-auto"
                      onClick={() => {
                        patch(leave(g, n));
                      }}
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </>
          )}
          {page === "details" && g && g.members.length > 1 && (
            <button
              className="danger"
              onClick={() => {
                if (
                  window.confirm(
                    "Leave " +
                      g.name +
                      "? Unpaid items will be removed. Paid orders remain confirmed. If you host, another member takes over.",
                  )
                ) {
                  patch(leave(g, who));
                  trail.current = [];
                  setHistory(["home", "circles"]);
                  window.scrollTo(0, 0);
                }
              }}
            >
              Leave Circle
            </button>
          )}
          {page === "start" && g && (
            <>
              {title("Start a Circle Order")}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  let a = new FormData(e.currentTarget),
                    slot = String(a.get("slot")),
                    deadline = String(a.get("by"));
                  if (
                    new Date(a.get("date") + "T" + deadline).getTime() <=
                    Date.now()
                  )
                    return E("Choose a future deadline.");
                  if (deadline >= slot)
                    return E("Set the deadline before delivery.");
                  patch({
                    archive: session
                      ? [...(g.archive || []), session]
                      : g.archive,
                    order: start(
                      who,
                      addr,
                      a.get("date") + " · " + slot,
                      new Date(
                        a.get("date") + "T" + slot.slice(0, 5),
                      ).getTime(),
                      new Date(a.get("date") + "T" + deadline).getTime(),
                    ),
                  });

                  trail.current = [];
                  setHistory(["home", "circles", "details", "order"]);
                  window.scrollTo(0, 0);
                }}
              >
                <h3>
                  {g.name} · {g.members.length - 1} invited
                </h3>
                Delivery address{location}Delivery date
                <input
                  name="date"
                  required
                  type="date"
                  min={new Date().toLocaleDateString("sv-SE")}
                  defaultValue={new Date(
                    Date.now() + 86400000,
                  ).toLocaleDateString("sv-SE")}
                />
                Delivery slot
                <select name="slot">
                  {[
                    "19:30–20:00",
                    "13:00–13:30",
                    "20:00–20:30",
                    "21:00–21:30",
                  ].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
                Ordering deadline
                <input required name="by" type="time" defaultValue="18:45" />
                <button className="primary">Start Order</button>
              </form>
            </>
          )}
          {page === "browse" && (
            <>
              {title("Choose a restaurant")}
              <button className="link" onClick={() => go("order")}>
                ← Return to {g?.name}
              </button>
              {search}
              {discovery}
            </>
          )}
          {page === "menu" && (
            <>
              {title(rs[r][0])}
              <section>
                <b>
                  ★ {rs[r][2]} · {rs[r][3]} min
                </b>
                <p>{rs[r][1]}</p>
                <strong>
                  <TicketPercent size={18} />{" "}
                  {group ? "Circle savings · Up to 15% off" : rs[r][5]}
                </strong>
                <p>
                  {group
                    ? "2 paid members save 5%, 3 save 10%, and 4 or more save 15%."
                    : "Personal order offer"}
                </p>
                {group && (
                  <button onClick={() => go("order")}>
                    <Users size={18} /> {g.name} · View Circle Order →
                  </button>
                )}
              </section>
              <h2>Recommended</h2>
              {menu[r].map((i) => (
                <div className="dish" key={i}>
                  <div>
                    <span style={{ color: d[i][3] ? "green" : "brown" }}>
                      {d[i][3] ? "⊡ Veg" : "▲ Non-veg"}
                    </span>
                    <h3>{d[i][0]}</h3>₹{d[i][1]}
                    <p>{d[i][4]}</p>
                  </div>
                  <div>
                    <Photo i={d[i][2]} />
                    {qty(i)}
                  </div>
                </div>
              ))}
              {!blocked && (group ? amount(basket(cart, r)) : total) > 0 && (
                <footer>
                  {action(
                    (group ? "Add to Circle Order" : "View cart") +
                      " · ₹" +
                      (group ? amount(basket(cart, r)) / 100 : total),
                    () => go(group ? "order" : "checkout"),
                  )}
                </footer>
              )}
            </>
          )}
          {session &&
            ["order", "discount", "bill", "paid", "delivery"].includes(
              page,
            ) && (
              <>
                {title(
                  (
                    {
                      order: g.name,
                      discount: "Group discounts",
                      bill: "Your checkout",
                      paid: "Payment receipt",
                      delivery: "Track restaurants",
                    } as Record<string, string>
                  )[page],
                )}
                <Journey
                  o={session}
                  now={now}
                  page={page}
                  who={who}
                  r={r}
                  members={g.members}
                  go={go}
                  choose={(i, p) => {
                    rest(i);
                    go(p);
                  }}
                  browse={browse}
                  advance={() => {
                    const at = Date.now();
                    patch({ order: { ...session, forced: at } });
                    tick(at);
                    window.scrollTo(0, 0);
                  }}
                  qty={qty}
                  cancelOrder={(index) => {
                    if (
                      session.host === who &&
                      window.confirm(
                        "Cancel " +
                          (index === undefined
                            ? "this Circle Order"
                            : rs[index][0]) +
                          "? Affected payments will be refunded and savings recalculated.",
                      )
                    ) {
                      patch({ order: cancel(session, index) });
                      tick(Date.now());
                      trail.current = [];
                      setHistory(["home", "circles", "order"]);
                      window.scrollTo(0, 0);
                    }
                  }}
                  pay={() => payCircle()}
                  busy={busy}
                />
              </>
            )}

          {page === "checkout" && (
            <>
              {title("Your checkout")}
              <section>
                <MapPin size={18} /> {group ? o.address : addr}
                <p>{o.slot}</p>
              </section>
              {rows
                .filter((x) => x.mine)
                .map((x) => (
                  <section key={x.i}>
                    <h3>{rs[x.i][0]}</h3>
                    {menu[x.i]
                      .filter((j) => cart[j])
                      .map((j) => (
                        <div className="line" key={j}>
                          <span className="flex-1">{d[j][0]}</span>
                          {qty(j)}₹{cart[j] * d[j][1]}
                        </div>
                      ))}
                  </section>
                ))}
              {total ? (
                <>
                  <section>
                    {[
                      "Items",
                      "Discount",
                      "Delivery",
                      "Taxes (5%)",
                      "To pay",
                    ].map((x, i) => (
                      <Row key={x}>
                        <p>{x}</p>
                        <b>₹{[total, -discount, fee, tax, pay][i]}</b>
                      </Row>
                    ))}
                  </section>
                  {action(
                    busy ? "Processing…" : "Simulate payment · ₹" + pay,
                    () => {
                      B(true);
                      setTimeout(() => {
                        update({
                          paid: Date.now(),
                          address: group ? o.address : addr,
                        });
                        B(false);
                        trail.current = [];
                        setHistory(["home", "track"]);
                        window.scrollTo(0, 0);
                      }, 500);
                    },
                  )}
                </>
              ) : (
                <p>Your cart is empty.</p>
              )}
            </>
          )}
          {page === "track" && (
            <>
              {title(group ? "Circle Order" : "Your order")}
              <section className="tint">
                <CheckCircle2 className="green" /> Payment successful
                <h2>{o.slot}</h2>
                {o.address}
              </section>
              <Tracking
                rows={rows.map((x) => ({ ...x, amount: x.mine }))}
                order={o}
              />
              {action("Back to Swiggy", () => go("home"))}
            </>
          )}
          {page === "location" && (
            <>
              {title("Delivery address")}
              {location}
              {action("Confirm location", back)}
            </>
          )}
          {page === "profile" && (
            <>
              {title("Your account")}
              {action("Your Circles", () => go("circles"))}
              <h2>Personal orders</h2>
              {!rs.some((_, i) => singles[singleKey(i)]) && (
                <p>No personal orders yet.</p>
              )}
              {rs.map(([name], i) => {
                const entry = singles[singleKey(i)];
                return (
                  entry && (
                    <button
                      key={i}
                      className="panel"
                      onClick={() => {
                        rest(i);
                        open(-1, entry.paid ? "track" : "checkout");
                      }}
                    >
                      <ShoppingCart /> {name} ·{" "}
                      {entry.paid ? "Track personal order" : "Personal cart"}
                    </button>
                  )
                );
              })}
              <button
                className="panel"
                onClick={() => {
                  F("Saved");
                  query("");
                  go("home");
                }}
              >
                Saved restaurants
              </button>
            </>
          )}
          {["Instamart", "Dineout"].includes(page) && (
            <>
              {title(page)}
              <section>
                {page === "Dineout" ? "Table bookings" : "Grocery delivery"} are
                outside this food ordering demo.
                {action("Explore Circles", () => go("circles"))}
              </section>
            </>
          )}
          {error && <div role="alert">{error}</div>}
        </main>
        {!home && (
          <nav className="bottom">
            <button onClick={() => go("home")}>
              <House />
              Home
            </button>
            <button onClick={() => go("circles")}>
              <Users />
              Circles
            </button>
            <button onClick={() => go("notifications")}>
              <Bell />
              Alerts
            </button>
          </nav>
        )}
      </div>
    </>
  );
}
function Tracking({
  rows,
  order,
}: {
  rows: { i: number; amount: number }[];
  order: Order;
}) {
  const [now, tick] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const status = rows.map((_, j) =>
    Math.min(3, Math.floor((now - order.paid!) / 12000) + (j % 2)),
  );
  return (
    <>
      <h2>{status.every((x) => x === 3) ? "Delivered" : "In progress"}</h2>
      {rows.map((x, j) => (
        <section key={x.i}>
          <h3>{rs[x.i][0]}</h3>
          <p>
            #{order.start % 100000}-{x.i + 1} · ₹{x.amount}
          </p>
          <b>
            {
              ["Confirmed", "Preparing", "Out for delivery", "Delivered"][
                status[j]
              ]
            }
          </b>
          <progress value={status[j] + 1} max="4" />
        </section>
      ))}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<Root />);
