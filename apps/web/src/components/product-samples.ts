import type { ProductDetailData } from "./product-detail"
import type { ProductListItem } from "./product-list"

// Sample products for the product page stories. Not imported by the app.

const bolognese: ProductDetailData = {
  name: "Bolognese sauce",
  brand: "Barilla",
  barcode: "8076809513722",
  tags: ["Sauces", "Pasta night", "Freezes well"],
  shelfLifeDays: 365,
  openedShelfLifeDays: 5,
  nutrition: {
    basis: "g",
    servingSize: 125,
    caloriesKcal: 78,
    proteinG: 4,
    carbsG: 5.9,
    sugarG: 4.2,
    fiberG: 1.4,
    fatG: 4.1,
    saturatedFatG: 1.2,
    sodiumMg: 410,
  },
  conversions: [
    { id: "c1", from: "1 jar", to: "400 g" },
    { id: "c2", from: "1 cup", to: "250 g" },
    { id: "c3", from: "1 case", to: "6 jars" },
  ],
  stock: {
    total: "4½ jars",
    standardTotal: "1.8 kg",
    useFirst: { date: "Dec 30", daysLeft: 3, location: "Fridge" },
    lots: [
      {
        id: "l1",
        amount: "½ jar",
        standardAmount: "200 g",
        location: "Fridge",
        expires: { date: "Dec 30", daysLeft: 3 },
        openedOn: "Dec 25",
        price: "$3.79",
        notes: "Top shelf, use first",
        addedBy: "Sam",
      },
      {
        id: "l2",
        amount: "1 jar",
        standardAmount: "400 g",
        location: "Freezer",
        expires: { date: "Jan 24", daysLeft: 28 },
        notes: "Homemade, extra garlic",
        addedBy: "Maya",
      },
      {
        id: "l3",
        amount: "3 jars",
        standardAmount: "1.2 kg",
        location: "Pantry",
        expires: { date: "Dec 19, 2027", daysLeft: 357 },
        price: "$11.37",
        addedBy: "Sam",
      },
    ],
  },
  history: [
    { id: "h1", kind: "used", label: "Used ½ jar", when: "Fri, Dec 25", by: "Sam" },
    { id: "h2", kind: "opened", label: "Opened 1 jar", when: "Fri, Dec 25", by: "Sam" },
    {
      id: "h3",
      kind: "moved",
      label: "Moved 1 jar",
      detail: "Fridge to Freezer",
      when: "Thu, Dec 24",
      by: "Maya",
    },
    {
      id: "h4",
      kind: "wasted",
      label: "Wasted ¼ jar",
      detail: "Spoiled",
      when: "Sat, Dec 12",
      by: "John",
    },
    {
      id: "h5",
      kind: "adjusted",
      label: "Corrected to ¼ jar",
      detail: "Was ½ jar",
      when: "Thu, Dec 10",
      by: "John",
    },
    { id: "h6", kind: "used", label: "Used 1 jar", when: "Tue, Dec 1", by: "Maya" },
  ],
  recipes: {
    uses: [
      { id: "r1", name: "Weeknight spaghetti", detail: "1 jar for 4 servings" },
      { id: "r2", name: "Sunday lasagne", detail: "2 jars for 6 servings" },
      { id: "r3", name: "Stuffed peppers", detail: "½ jar for 2 servings" },
    ],
    makes: [{ id: "r4", name: "Homemade bolognese", detail: "Makes 2 jars" }],
  },
  mealPlan: [
    {
      id: "p1",
      kind: "recipe",
      name: "Weeknight spaghetti",
      day: "Tue, Dec 29",
      slot: "Dinner",
      needs: "1 jar",
    },
    {
      id: "p2",
      kind: "recipe",
      name: "Sunday lasagne",
      day: "Sat, Jan 2",
      slot: "Dinner",
      needs: "2 jars",
    },
    {
      id: "p3",
      kind: "product",
      name: "Bolognese sauce",
      day: "Thu, Jan 7",
      slot: "Lunch",
      needs: "½ jar",
    },
  ],
}

const empty = {
  stock: { total: null, lots: [] },
  history: [],
  recipes: { uses: [], makes: [] },
  mealPlan: [],
  conversions: [],
} satisfies Partial<ProductDetailData>

export const SAMPLE_PRODUCTS = {
  full: bolognese,
  noStock: {
    ...bolognese,
    stock: { total: null, lots: [] },
    history: [
      { id: "h0", kind: "used", label: "Used the last ½ jar", when: "Sat, Dec 26", by: "Maya" },
      ...bolognese.history,
    ],
  },
  noNutrition: { ...bolognese, nutrition: null },
  nonFood: {
    ...empty,
    name: "Paper towels",
    brand: "Bounty",
    barcode: "0037000744931",
    isNonFood: true,
    tags: ["Cleaning", "Paper goods"],
    stock: {
      total: "6 rolls",
      lots: [
        { id: "n1", amount: "1 roll", location: "Kitchen", openedOn: "Dec 20", addedBy: "John" },
        {
          id: "n2",
          amount: "5 rolls",
          location: "Garage",
          price: "$12.99",
          notes: "Bulk pack",
          addedBy: "John",
        },
      ],
    },
    history: [
      { id: "n3", kind: "opened", label: "Opened 1 roll", when: "Sun, Dec 20", by: "John" },
      { id: "n4", kind: "used", label: "Used 1 roll", when: "Sat, Dec 19", by: "Sam" },
    ],
    conversions: [{ id: "n5", from: "1 pack", to: "6 rolls" }],
  },
  nameOnly: { ...empty, name: "Mystery jar" },
  longName: {
    ...bolognese,
    name: "Slow-simmered Bolognese sauce with San Marzano tomatoes, red wine and extra garlic, family size",
    brand: "Trattoria della Nonna Artisan Kitchen",
    tags: [
      "Sauces",
      "Pasta night",
      "Freezes well",
      "Italian",
      "Kids like it",
      "Batch cooking",
      "Gluten free",
      "Costco run",
      "Emergency dinners",
      "Contains pork",
    ],
  },
} satisfies Record<string, ProductDetailData>

export const SAMPLE_LIST: ReadonlyArray<ProductListItem & { detail: ProductDetailData }> = [
  { id: "bolognese", detail: SAMPLE_PRODUCTS.full },
  { id: "mystery", detail: SAMPLE_PRODUCTS.nameOnly },
  { id: "towels", detail: SAMPLE_PRODUCTS.nonFood },
  {
    id: "penne",
    detail: {
      ...empty,
      name: "Penne",
      brand: "Barilla",
      tags: ["Pasta night"],
      shelfLifeDays: 730,
      stock: {
        total: "3 boxes",
        standardTotal: "1.5 kg",
        useFirst: { date: "Sep 27, 2028", daysLeft: 640, location: "Pantry" },
        lots: [
          {
            id: "penne-1",
            amount: "3 boxes",
            standardAmount: "1.5 kg",
            location: "Pantry",
            expires: { date: "Sep 27, 2028", daysLeft: 640 },
            price: "$8.97",
            addedBy: "Sam",
          },
        ],
      },
      conversions: [{ id: "penne-c", from: "1 box", to: "500 g" }],
    } satisfies ProductDetailData,
  },
  {
    id: "spinach",
    detail: {
      ...empty,
      name: "Baby spinach",
      brand: "Earthbound Farm",
      tags: ["Vegetables"],
      shelfLifeDays: 6,
      openedShelfLifeDays: 2,
      stock: {
        total: "1 bag",
        standardTotal: "150 g",
        useFirst: { date: "Dec 28", daysLeft: 1, location: "Fridge" },
        lots: [
          {
            id: "spinach-1",
            amount: "1 bag",
            standardAmount: "150 g",
            location: "Fridge",
            expires: { date: "Dec 28", daysLeft: 1 },
            price: "$4.29",
            addedBy: "Maya",
          },
        ],
      },
    } satisfies ProductDetailData,
  },
].map(({ id, detail }: { id: string; detail: ProductDetailData }) => ({
  id,
  name: detail.name,
  brand: detail.brand,
  tags: detail.tags,
  isNonFood: detail.isNonFood,
  onHand: detail.stock.total,
  expires: detail.stock.useFirst,
  detail,
}))
