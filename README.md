# Swiggy Circles

Local, mobile-first food ordering prototype for Food for Thought 2.0. No account or API key is needed. The demo runs entirely in one browser tab.

## Run

Use Node.js 20 or newer and npm. In the project directory run

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. For an existing installation only the second command is needed. Use localhost so browser UUID generation is available.

## Check

With Vite running, use another terminal. Browser tests require a local Google Chrome installation. They use fresh browser contexts and do not reset the presenter's data.

```sh
npm run build
npm test
```

If Vite uses a different port, set the test URL, for example `URL=http://localhost:5174 npm test`. The tests cover billing, settlement rounding, payments, isolated carts, active membership, invitations, storage recovery, locking, cancellations, manual and automatic tracking, and responsive layout.

## Presenter walkthrough

1. Open **Explore Circles**. Expand **Demo Mode** and select **Reset demo**, then **Reset now**. This replaces this app's saved Circles, personal orders, addresses, favourites and demo preferences. Return home to begin the pitch.
2. Open the bell and select **Join Order** on Rahul’s invitation. The five-person Hostel Gang has a common delivery window and three independent restaurants.
3. Show **Savings breakdown**. Rahul and Neha have ₹506 of confirmed McDonald’s orders, Priya has ₹299 at Domino’s and Aman has ₹329 at Biryani Blues. ₹1,134 unlocks ₹50 for the group plus ₹25.30 at McDonald’s. Expand a paid receipt to show how shares are allocated.
4. Go back. Use **Browse restaurants** to add one McChicken at McDonald’s. Return via **Add to Circle Order**. Repeat at Domino’s with three Farmhouse pizzas. Neither unpaid basket affects the confirmed total.
5. Use **Demo Mode** to switch to Priya. Show that Jaivik's checkout controls are absent. Switch back to Jaivik.
6. Select **Checkout · McDonald’s**, then **Pay Now**. The third unique member unlocks 10% at that restaurant. This payment is ₹161.99. Return to **View Circle Order**. The Domino’s basket is still unpaid.
7. Pay Domino’s separately. Either open its checkout or use **Demo Mode → Simulate payment** for that basket. The confirmed subtotal becomes ₹2,210. Domino’s unlocks 5%, the group reward becomes ₹100, and total pre-tax savings become ₹228.30.
8. Return to the order. Open **Demo Mode → Trigger invitation** to show the in-app feed. Open the invitation to return. Optionally add another item without paying.
9. Select **Demo Mode → Lock & track manually**. Payments close, unpaid items are excluded and all three restaurant tickets remain independent. Expand **Demo Mode** again. Prepare, dispatch and deliver one restaurant at a time. Leave Biryani Blues behind the other two to demonstrate independent arrival times.
10. Deliver the last ticket. Show **3 of 3 delivered** and open **Alerts** for the activity history. For a shorter run use **Advance to deadline · Auto delivery** instead of manual tracking. All three arrive within 32 seconds.
11. For cancellation testing, reset and join again. Switch to Rahul. **Track orders** lets the host cancel an individual restaurant before pickup. The dashboard shows refunds and recalculated discounts. **Cancel Circle Order** is available to the host before lock.
12. For a new group use **Circles → Create Circle**, enter a name, invite contacts or continue alone, and confirm. Open the details to start an order, choose the address, date, slot and earlier deadline. Add contacts later through **Invite members**. A departing member loses unpaid items and keeps confirmed payments on the group ledger. Host duties pass to the first remaining member.

## Prototype boundaries

- Restaurant data, images, people and offers are illustrative. Payments, refunds, balance changes, invitations and delivery updates are local simulations. Use the user switcher in one tab. There is no cross-device sync.
- All threshold checks use paid food subtotals before tax. Each receipt receives only its restaurant discount and its proportional share of the highest unlocked group tier. Rounding uses whole paise. Checkout shows the prospective result on success. A later change can cause a simulated credit or balance adjustment. Tax is illustrative at 5% and Circle delivery is free.
- One active order per Circle. Each member pays separately per restaurant. A cancelled restaurant stays closed for that order. Manual tracking pauses automatic progression. Reset starts a fresh 20-minute demonstration.
- Instamart and Dineout are navigation previews. The functional scope is food delivery and Circles.
