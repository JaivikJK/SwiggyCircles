const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  const errors = [];
  p.on("dialog", (d) => d.accept());
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(3000);
  const click = (t) => p.getByText(t, { exact: false }).first().click();
  const button = (t) => p.getByRole("button", { name: t }).first().click();
  const see = (t) => p.getByText(t, { exact: false }).first().waitFor();
  const tools = async () => {
    if (!(await p.locator(".demo[open]").count())) await click("Demo Mode");
  };
  const as = async (n) => {
    await tools();
    await p.getByLabel("Switch user").selectOption(n);
    if (await p.locator(".demo[open]").count()) await click("Demo Mode");
  };
  const reset = async () => {
    await tools();
    await click("Reset Demo");
    await click("Reset now");
    await see("Join Order");
  };
  const snap = async (name) => {
    for (const width of [320, 360, 390, 768, 1280]) {
      await p.setViewportSize({ width, height: 844 });
      assert.equal(
        await p.evaluate(() => document.documentElement.scrollWidth),
        width,
        name + " overflow " + width,
      );
      if (width === 390 || (name === "home" && width === 1280))
        await p.screenshot({ path: "/tmp/sc-" + name + width + ".png" });
    }
    await p.setViewportSize({ width: 390, height: 844 });
  };
  try {
    await p.goto(process.env.URL || "http://localhost:5173");
    await see("Explore Circles");
    await p.evaluate(() => {
      localStorage.groups = "{bad";
      localStorage["circles-v2"] = '[{"name":null}]';
      localStorage.likes = "null";
      localStorage.perspective = '"Unknown"';
    });
    await p.reload();
    await see("Explore Circles");
    await snap("home");
    await button("Save restaurant");
    await button("Profile");
    await click("Saved restaurants");
    assert.equal(await p.locator("article").count(), 1);
    await p.getByLabel("Filter restaurants").selectOption("");
    await p.locator("input[type=search]").fill("garlic");
    await see("Domino");
    await p.locator("input[type=search]").fill("");
    await click("Chinese");
    await see("Mainland");
    await click("Chinese");
    await button("Hostel Block A");
    await p.locator("main>select").selectOption({ index: 1 });
    await click("Confirm location");
    await button("Notifications");
    await snap("alerts");
    await reset();
    await see("Hostel Block A");
    await snap("circles");
    await click("Join Circle");
    await click("Accept invitation");
    await click("View Circle");
    await see("Weekend Foodies");
    await button("Circles");
    await click("Create Circle");
    await p
      .getByPlaceholder("Circle name")
      .fill("My very long test circle 012345");
    await snap("create");
    await click("Continue on my own");
    await click("Create Circle");
    await click("View Circle");
    await see("Members (1)");
    await snap("details");
    await click("Start a Circle");
    await snap("start");
    await p.locator("[name=by]").fill("21:00");
    await click("Start Order");
    await see("before delivery");
    await p.locator("[name=by]").fill("18:00");
    await click("Start Order");
    await see("No paid orders");
    await button("Go back");
    await click("Invite members");
    await p.locator("label.line").first().click();
    await click("Send invitations");
    await as("Rahul");
    await click("Alerts");
    await see("Jaivik invited");
    await button("Circles");
    await p.locator(".panel").filter({ hasText: "My very" }).click();
    await click("Join Order");
    await click("Browse restaurants");
    await click("McDonald");
    await click("ADD +");
    await click("Add to Circle");
    await button("Circles");
    await p.locator(".panel").filter({ hasText: "My very" }).click();
    await click("Leave Circle");
    assert.equal(
      await p.locator(".panel").filter({ hasText: "My very" }).count(),
      0,
    );
    await reset();
    await click("Join Order");
    await snap("order");
    await tools();
    await click("Trigger invitation");
    await see("Rahul invited");
    await click("Rahul invited");
    await click("Browse restaurants");
    await snap("browse");
    await click("McDonald");
    await snap("menu");
    await click("ADD +");
    await button("Add one");
    await button("Remove one");
    await click("Add to Circle");
    await click("Checkout ·");
    await snap("bill");
    await tools();
    await click("Simulate payment ·");
    await see("Payment successful");
    await snap("paid");
    await click("View Circle Order");
    await click("Savings breakdown");
    await snap("discount");
    await p.locator("details:not(.demo) summary").first().click();
    await see("Adjusted total");
    await button("Go back");
    await as("Rahul");
    await click("Track orders");
    await snap("delivery");
    await click("Cancel Domino");
    await see("Refunded");
    await see("₹1,014");
    await click("Cancel Circle Order");
    await see("Circle Order cancelled");
    await reset();
    await click("Join Order");
    await tools();
    await click("Lock & track manually");
    await tools();
    for (const step of ["Prepare", "Dispatch", "Deliver"])
      await click(step + " · McDonald");
    await see("1 of 3 delivered");
    await p.reload();
    await click("Explore Circles");
    await click("View Circle Order");
    await click("Track orders");
    await see("1 of 3 delivered");
    assert.deepEqual(errors, []);
    console.log("Demo, cancellations, storage and responsive checks passed");
  } catch (e) {
    console.log(errors, (await p.locator("body").innerText()).slice(0, 650));
    throw e;
  } finally {
    await browser.close();
  }
})();
