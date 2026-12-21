export const categories = [
  "Biryani",
  "Pizza",
  "Burgers",
  "South Indian",
  "Momos",
  "Desserts",
  "Chinese",
  "Rolls",
];
export const places = [
  "Hostel Block A, Koramangala, Bengaluru",
  "Main Gate, Christ University, Bengaluru",
  "Home, HSR Layout, Bengaluru",
];
export const people = [
  "Rahul",
  "Priya",
  "Aman",
  "Neha",
  "Riya",
  "Kabir",
  "Meera",
  "Arjun",
  "Dev",
  "Anika",
];
export const restaurants = [
  ["McDonald’s", "Burgers, American", "4.5", "20–25", 0, "40% OFF UP TO ₹80"],
  [
    "Domino’s Pizza",
    "Pizza, Italian",
    "4.4",
    "25–30",
    1,
    "₹100 OFF ABOVE ₹499",
  ],
  [
    "Biryani Blues",
    "Biryani, North Indian",
    "4.6",
    "30–35",
    2,
    "50% OFF UP TO ₹100",
  ],
  ["A2B", "South Indian", "4.7", "15–20", 3, "20% OFF UP TO ₹60"],
  ["Wow! Momo", "Momos, Tibetan", "4.3", "20–25", 4, "30% OFF UP TO ₹70"],
  ["Theobroma", "Desserts, Bakery", "4.8", "15–25", 5, "15% OFF UP TO ₹50"],
  ["Mainland China", "Chinese, Asian", "4.5", "30–40", 6, "25% OFF UP TO ₹80"],
  ["Faasos", "Rolls, Wraps", "4.4", "20–30", 7, "30% OFF UP TO ₹90"],
] as const;
export const dishes: [string, number, number, boolean, string][] = [
  [
    "McChicken",
    179,
    19,
    false,
    "Crispy chicken, iceberg lettuce and creamy mayo.",
  ],
  ["McAloo Tikki", 89, 12, true, "Spiced potato patty with tomato and onion."],
  ["Medium Fries", 119, 8, true, "Golden and lightly salted."],
  ["Farmhouse", 299, 1, true, "Mushroom, capsicum, onion and fresh tomato."],
  [
    "Chicken Dominator",
    399,
    13,
    false,
    "Loaded with chicken tikka and mozzarella.",
  ],
  [
    "Garlic Breadsticks",
    149,
    9,
    true,
    "Buttery baked bread with Italian herbs.",
  ],
  [
    "Chicken Dum Biryani",
    329,
    2,
    false,
    "Slow-cooked chicken with fragrant basmati rice.",
  ],
  ["Paneer Biryani", 279, 14, true, "Marinated paneer, mint and saffron rice."],
  ["Gulab Jamun", 89, 10, true, "Two warm dumplings in cardamom syrup."],
  ["Masala Dosa", 149, 3, true, "Crisp dosa with potato masala and chutney."],
  ["Idli Sambar", 99, 11, true, "Steamed rice cakes with lentil stew."],
  ["Veg Momos", 159, 4, true, "Steamed dumplings with chilli dip."],
  ["Chicken Momos", 199, 15, false, "Juicy chicken and spring onion filling."],
  ["Truffle Cake", 179, 5, true, "Eggless dark chocolate sponge and ganache."],
  ["Fudge Slice", 159, 16, true, "Dense eggless cocoa cake."],
  ["Hakka Noodles", 249, 6, true, "Wok-tossed vegetables and noodles."],
  ["Chicken Noodles", 299, 17, false, "Chicken, garlic and soy."],
  ["Paneer Wrap", 189, 7, true, "Tandoori paneer with mint chutney."],
  ["Chicken Roll", 219, 18, false, "Smoky tikka in a flaky paratha."],
];
export const menu = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [9, 10],
  [11, 12],
  [13, 14],
  [15, 16],
  [17, 18],
];
export type Cart = Record<number, number>;
export type Order = {
  slot: string;
  deadline: string;
  address: string;
  host: string;
  cart: Cart;
  paid?: number;
  start: number;
};
