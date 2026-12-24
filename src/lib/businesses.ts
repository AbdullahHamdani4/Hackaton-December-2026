// Business listings compiled from PUBLIC sources (Google listings, Instagram,
// business websites, menu aggregators) by research agents and spot-checked.
// None of these businesses has joined FOODGRID: every listing is "unclaimed".
// Prices are only included when a public source lists them; otherwise null.

export type BusinessType = "restaurant" | "bakery" | "caterer" | "home_chef";

export type Business = {
  slug: string;
  name: string;
  type: BusinessType;
  area: string;
  address: string | null;
  instagram: string | null;
  phone: string | null;
  specialty: string;
  dishes: string[];
  /** Public price evidence, quoted with its source. null = not public. */
  prices: string | null;
  /** Lowest publicly listed single-portion price in PKR, if any (used for budget fit). */
  portionFrom: number | null;
  /** Published per-head catering rate in PKR, if any. */
  perHead: number | null;
  /** Published capacity / minimum-order note. */
  capacity: string | null;
  /** Max meals per order if the business publishes it. */
  maxMeals: number | null;
  catering: boolean;
  google: { rating: number; reviews: number } | null;
  sourceUrl: string | null;
  claimed: false;
};

const raw: Omit<Business, "slug" | "claimed">[] = [
  {
    name: "Kolachi Restaurant",
    type: "restaurant",
    area: "DHA Phase 8",
    address: "Do Darya, Abdul Sattar Edhi Avenue, DHA Phase 8 Zone C, Karachi",
    instagram: "https://www.instagram.com/kolachi.restaurant",
    phone: "+92 21 111 111 001",
    specialty: "Pakistani · BBQ · seafood by the sea",
    dishes: ["Peshawari mutton karahi", "Hunzai kabab", "Hunzai handi", "BBQ mix platter", "Paneer reshmi handi"],
    prices:
      "BBQ Mix Platter Rs 13,995 · Chicken Peshawari Karahi Rs 1,995 / 2,895 · Dynamite Prawns Rs 1,375 (menu listing, Jan 2025 — may have risen)",
    portionFrom: 1375,
    perHead: null,
    capacity: null,
    maxMeals: null,
    catering: false,
    google: { rating: 4.5, reviews: 29145 },
    sourceUrl: "https://longlivepakistan.com/food/kolachi-do-darya/",
  },
  {
    name: "Sakura Japanese Restaurant",
    type: "restaurant",
    area: "DHA Phase 6",
    address: "36-C, Khayaban-e-Shahbaz, Shahbaz Commercial, DHA Phase 6, Karachi",
    instagram: null,
    phone: "+92 21 35160065",
    specialty: "Japanese · sushi · teppanyaki",
    dishes: ["Assorted sushi & sashimi", "Volcano maki", "Teppanyaki", "Chicken teriyaki"],
    prices: null,
    portionFrom: null,
    perHead: null,
    capacity: null,
    maxMeals: null,
    catering: false,
    google: { rating: 4.5, reviews: 437 },
    sourceUrl: "https://karobardirectory.com/top-10-restaurants-in-karachi",
  },
  {
    name: "CNS Chinese Restaurant",
    type: "restaurant",
    area: "DHA Phase 5",
    address: "30/C Stadium Commercial Lane 3, Khayaban-e-Shamsheer, DHA Phase 5, Karachi",
    instagram: "https://www.instagram.com/cns.chinese",
    phone: "+92 335 5111267",
    specialty: "Chinese · Thai · Cantonese",
    dishes: ["Dynamite prawns", "Kung pao chicken", "Chicken chow mein", "Dragon chicken"],
    prices:
      "Chicken Chow Mein Rs 850 · Dynamite Chicken Rs 850 · Chicken Black Pepper Rs 950 · American Chop Suey Rs 1,100 (MenuPak, Jun 2026)",
    portionFrom: 850,
    perHead: null,
    capacity: null,
    maxMeals: null,
    catering: false,
    google: { rating: 4.7, reviews: 827 },
    sourceUrl: null,
  },
  {
    name: "Cocoa Crumbs",
    type: "home_chef",
    area: "Karachi",
    address: null,
    instagram: "https://www.instagram.com/cocoaacrumbss",
    phone: null,
    specialty: "Fudge brownies",
    dishes: ["Classic fudge brownie", "Oreo brownie", "Peanut butter brownie", "Hazelnut brownie"],
    prices: "Classic Fudge Rs 280 / piece · Oreo, Peanut Butter, Hazelnut Rs 300 / piece (Instagram, Oct 2026)",
    portionFrom: 280,
    perHead: null,
    capacity: null,
    maxMeals: null,
    catering: false,
    google: null,
    sourceUrl: "https://www.instagram.com/cocoaacrumbss",
  },
  {
    name: "Nibble Nest",
    type: "home_chef",
    area: "Karachi",
    address: null,
    instagram: "https://www.instagram.com/nibble_nest1",
    phone: null,
    specialty: "Cookies & brownies",
    dishes: ["Nutella fudge brownie", "Chocolate cookie", "Nutella-filled vanilla cookie", "Red velvet ganache cookie"],
    prices:
      "Cookies Rs 200 each · Brownie box of 4 Rs 1,000 · Nutella-filled box of 5 Rs 800 (Instagram, Dec 2026)",
    portionFrom: 200,
    perHead: null,
    capacity: null,
    maxMeals: null,
    catering: false,
    google: null,
    sourceUrl: "https://www.instagram.com/nibble_nest1",
  },
  {
    name: "Sahar's Kitchen",
    type: "home_chef",
    area: "Karachi",
    address: null,
    instagram: "https://www.instagram.com/saharskitchen.pk",
    phone: "0331-7073527",
    specialty: "Homestyle Pakistani · karahi · biryani",
    dishes: ["Chicken karahi", "White karahi", "Mutton karahi", "Smoked qeema", "Steam chicken"],
    prices: null,
    portionFrom: null,
    perHead: null,
    capacity: "Order one day in advance (Instagram)",
    maxMeals: null,
    catering: true,
    google: null,
    sourceUrl: "https://www.instagram.com/saharskitchen.pk",
  },
  {
    name: "Sam's Zaiqa",
    type: "home_chef",
    area: "Saudabad, Malir",
    address: "Saudabad, Karachi",
    instagram: null,
    phone: "0349 9816459",
    specialty: "Homemade kababs · desi mains · sweets",
    dishes: ["Beef shami kabab", "Chicken shami kabab", "Mini samosa", "Beef qorma", "Special kheer"],
    prices:
      "Beef Shami 12 pcs Rs 1,300 · Chicken Shami 12 pcs Rs 900 · Mini Samosa dozen Rs 350 · Beef Qorma Rs 3,000 / kg (business website)",
    portionFrom: 350,
    perHead: null,
    capacity: null,
    maxMeals: null,
    catering: true,
    google: null,
    sourceUrl: "https://samszaiqa.com/",
  },
  {
    name: "AR Home Foods",
    type: "home_chef",
    area: "Landhi",
    address: "Landhi, Karachi",
    instagram: null,
    phone: "0341-2801004",
    specialty: "Homestyle biryani · haleem · karahi",
    dishes: ["Chicken biryani", "Beef biryani", "Chicken pulao", "Chicken karahi", "Chicken haleem"],
    prices:
      "Chicken Biryani Rs 320 · Beef Biryani Rs 420 · Chicken Pulao Rs 300 · Chicken Karahi Rs 650 · Haleem Rs 280 (business website)",
    portionFrom: 280,
    perHead: null,
    capacity: "Bulk orders booked in advance on WhatsApp (business website)",
    maxMeals: null,
    catering: true,
    google: null,
    sourceUrl: "https://arhomefoods.com/",
  },
];

export function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export const businesses: Business[] = raw.map((b) => ({ ...b, slug: slugify(b.name), claimed: false }));

export const typeLabel: Record<BusinessType, string> = {
  restaurant: "Restaurant",
  bakery: "Bakery",
  caterer: "Caterer",
  home_chef: "Home chef",
};

export function getBusiness(slug: string) {
  return businesses.find((b) => b.slug === slug) ?? null;
}

export function pkr(n: number) {
  return "Rs " + n.toLocaleString("en-PK");
}
