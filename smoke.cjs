const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(3500);
  const click = (s) => p.getByText(s, { exact: false }).first().click();
  const see = (s) => p.getByText(s, { exact: false }).first().waitFor();
  const tools = async () => {
    if (!(await p.locator(".demo[open]").count())) await click("Demo Mode");
  };
  const as = async (n) => {
    await tools();
    await p.getByLabel("Switch user").selectOption(n);
    if (await p.locator(".demo[open]").count()) await click("Demo Mode");
  };
  const order = () =>
    p.evaluate(() => JSON.parse(localStorage["circles-v2"])[0].order);
  try {
    await p.clock.install();
    await p.goto(process.env.URL || "http://localhost:5173");
    await click("Explore Circles");
    await click("Join Order");
    await see("₹1,134");
    await p.screenshot({ path: "/tmp/circle-order.png" });
    for (const name of ["McDonald", "Domino"]) {
      await click("Browse restaurants");
      await click(name);
      await click("ADD +");
      if (name === "Domino") {
        await p.getByLabel("Add one").click();
        await p.getByLabel("Add one").click();
      }
      await click("Add to Circle");
    }
    await p.reload();
    await click("Explore Circles");
    await click("View Circle Order");
    await as("Rahul");
    assert.equal(await p.getByText("Checkout ·").count(), 0);
    await as("Jaivik");
    assert.equal(await p.getByText("Checkout ·").count(), 2);
    await click("Checkout · McDonald");
    await click("Pay Now ·");
    await see("Processing");
    await see("Payment successful");
    await click("View Circle Order");
    await see("Checkout · Domino");
    const first = await order();
    assert.equal(first.paid.length, 5);
    assert.equal(first.drafts.Jaivik[3], 3);
    assert.equal(first.paid.at(-1).charged, 16199);
    await tools();
    await click("Simulate payment · Domino");
    await see("Payment successful");
    await click("View Circle Order");
    await see("₹2,210");
    await see("₹228.30 saved together");
    await click("Browse restaurants");
    await click("Biryani Blues");
    await click("ADD +");
    await click("Add to Circle");
    await click("DEMO ADVANCE TIME");
    await see("Order locked");
    await see("Excluded");
    await see("₹2,210");
    assert.equal(await p.getByText("Checkout ·").count(), 0);
    await click("Track orders");
    await see("Order Confirmed");
    await p.clock.fastForward(40000);
    await see("3 of 3 delivered");
    await click("Alerts");
    await see("dispatched");
    await see("delivered");
    await tools();
    await click("Reset demo");
    await click("Reset now");
    await see("Join Order");
    assert.equal((await order()).paid.length, 4);
    await click("Create Circle");
    await p.fill('[placeholder="Circle name"]', "Test");
    await p.locator("label.line").filter({ hasText: "Rahul" }).click();
    await p.locator(".primary").click();
    await click("Create Circle");
    await click("View Circle");
    await click("Invite members");
    await p.locator("label.line").filter({ hasText: "Aman" }).click();
    await click("Send invitations");
    await see("Members (3)");
    await p.getByText("Remove").last().click();
    await see("Members (2)");
    await click("Start a Circle");
    await click("Start Order");
    await see("No paid orders");
    await click("Alerts");
    await as("Rahul");
    await see("Jaivik started");
    await click("Jaivik started");
    await click("Browse restaurants");
    await click("Biryani Blues");
    await click("ADD +");
    await click("Add to Circle");
    await click("Checkout · Biryani");
    await click("Pay Now ·");
    await see("Payment successful");
    await click("View Circle Order");
    await as("Jaivik");
    await see("Rahul · Paid");
    await p.setViewportSize({ width: 1280, height: 820 });
    await click("Home");
    await click("McDonald");
    await click("ADD +");
    await click("View cart");
    await click("Simulate payment");
    await see("Payment successful");
    await click("Circles");
    await tools();
    await click("Reset demo");
    await click("Reset now");
    await click("Join Order");
    await click("Savings breakdown");
    await see("Group reward by member");
    await p.getByLabel("Go back").click();
    await p.clock.fastForward(16 * 60000);
    await see("Deadline approaching");
    await click("Browse restaurants");
    await click("McDonald");
    await click("ADD +");
    await p.clock.fastForward(5 * 60000);
    await see("Unpaid items excluded");
    assert.equal(await p.getByText("ADD +").count(), 0);
    assert.equal((await order()).paid.length, 4);
    assert.deepEqual(errors, []);
    console.log("Browser journey passed");
  } catch (e) {
    console.log(errors, (await p.locator("body").innerText()).slice(0, 800));
    throw e;
  } finally {
    await b.close();
  }
})();
