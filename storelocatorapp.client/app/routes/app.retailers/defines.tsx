export interface RetailerType {
  id: string,
  label: string,
  logo: string,
  category: string
}

export interface CategoryType {
  value: string,
  label: string,
}

export interface StateType {
  value: string,
  label: string,
}

export interface RetailerSettingType {
  id: Number,
  states: Array<String>,
  tags: Array<String>,
  customPopupMessage: string
}

export const defaultRetailerSetting: RetailerSettingType = {
  id: 4,
  states: [
    "WY",
    "CA"
  ],
  tags: ["Wifi"],
  customPopupMessage: "Welcome"
}

export const categories: CategoryType[] = [
    {
        value: "1",
        label: "Big Box Retailers"
    },
    {
        value: "2",
        label: "Beauty & Personal Care"
    },
    {
        value: "3",
        label: "Pharmacy & Drug"
    },
    {
        value: "4",
        label: "Department Stores"
    },
    {
        value: "5",
        label: "Grocery Stores"
    },
    {
        value: "6",
        label: "Home Improvement"
    },
    {
        value: "7",
        label: "Electronics"
    },
    {
        value: "8",
        label: "Pet Stores"
    },
    {
        value: "9",
        label: "Home Goods & Crafts"
    }
]

export const states: StateType[] = [
  { "label": "Alabama", "value": "AL" },
  { "label": "Alaska", "value": "AK" },
  { "label": "Arizona", "value": "AZ" },
  { "label": "Arkansas", "value": "AR" },
  { "label": "California", "value": "CA" },
  { "label": "Colorado", "value": "CO" },
  { "label": "Connecticut", "value": "CT" },
  { "label": "Delaware", "value": "DE" },
  { "label": "Florida", "value": "FL" },
  { "label": "Georgia", "value": "GA" },
  { "label": "Hawaii", "value": "HI" },
  { "label": "Idaho", "value": "ID" },
  { "label": "Illinois", "value": "IL" },
  { "label": "Indiana", "value": "IN" },
  { "label": "Iowa", "value": "IA" },
  { "label": "Kansas", "value": "KS" },
  { "label": "Kentucky", "value": "KY" },
  { "label": "Louisiana", "value": "LA" },
  { "label": "Maine", "value": "ME" },
  { "label": "Maryland", "value": "MD" },
  { "label": "Massachusetts", "value": "MA" },
  { "label": "Michigan", "value": "MI" },
  { "label": "Minnesota", "value": "MN" },
  { "label": "Mississippi", "value": "MS" },
  { "label": "Missouri", "value": "MO" },
  { "label": "Montana", "value": "MT" },
  { "label": "Nebraska", "value": "NE" },
  { "label": "Nevada", "value": "NV" },
  { "label": "New Hampshire", "value": "NH" },
  { "label": "New Jersey", "value": "NJ" },
  { "label": "New Mexico", "value": "NM" },
  { "label": "New York", "value": "NY" },
  { "label": "North Carolina", "value": "NC" },
  { "label": "North Dakota", "value": "ND" },
  { "label": "Ohio", "value": "OH" },
  { "label": "Oklahoma", "value": "OK" },
  { "label": "Oregon", "value": "OR" },
  { "label": "Pennsylvania", "value": "PA" },
  { "label": "Rhode Island", "value": "RI" },
  { "label": "South Carolina", "value": "SC" },
  { "label": "South Dakota", "value": "SD" },
  { "label": "Tennessee", "value": "TN" },
  { "label": "Texas", "value": "TX" },
  { "label": "Utah", "value": "UT" },
  { "label": "Vermont", "value": "VT" },
  { "label": "Virginia", "value": "VA" },
  { "label": "Washington", "value": "WA" },
  { "label": "West Virginia", "value": "WV" },
  { "label": "Wisconsin", "value": "WI" },
  { "label": "Wyoming", "value": "WY" }
]

export const retailers: RetailerType[] = [
  {
    id: "acehardware",
    label: "Ace Hardware",
    logo: "/images/retailers/logo-ace hardware.svg",
    category: null
  },
  {
    id: "albertsons",
    label: "Albertsons",
    logo: "/images/retailers/logo-albertsons.svg",
    category: null
  },
  {
    id: "aldi",
    label: "Aldi",
    logo: "/images/retailers/logo-aldi.svg",
    category: null
  },
  {
    id: "bestbuy",
    label: "Best Buy",
    logo: "/images/retailers/logo-bestbuy.svg",
    category: null
  },
  {
    id: "costco",
    label: "Costco",
    logo: "/images/retailers/logo-costco.svg",
    category: null
  },
  {
    id: "cvs",
    label: "CVS",
    logo: "/images/retailers/logo-cvs.svg",
    category: null
  },
  {
    id: "dicks",
    label: "Dicks",
    logo: "/images/retailers/logo-dicks.svg",
    category: null
  },
  {
    id: "hobbylobby",
    label: "Hobby Lobby",
    logo: "/images/retailers/logo-hobby lobby.svg",
    category: null
  },
  {
    id: "homedepot",
    label: "Home Depot",
    logo: "/images/retailers/logo-homedepot.svg",
    category: null
  },
  {
    id: "homegoods",
    label: "Home Goods",
    logo: "/images/retailers/logo-home goods.svg",
    category: null
  },
  {
    id: "kroger",
    label: "Kroger",
    logo: "/images/retailers/logo-kroger.svg",
    category: null
  },
  {
    id: "lowes",
    label: "Lowe's",
    logo: "/images/retailers/logo-lowes.svg",
    category: null
  },
  
  {
    id: "marshalls",
    label: "Marshalls",
    logo: "/images/retailers/logo-marshalls.svg",
    category: null
  },
  {
    id: "michaels",
    label: "Michaels",
    logo: "/images/retailers/logo-michaels.svg",
    category: null
  },
  {
    id: "nordstromrack",
    label: "Nordstrom Rack",
    logo: "/images/retailers/logo-nordstrom rack.svg",
    category: null
  },
  {
    id: "petco",
    label: "Petco",
    logo: "/images/retailers/logo-petco.svg",
    category: null
  },
  {
    id: "petsmart",
    label: "Petsmart",
    logo: "/images/retailers/logo-petsmart.svg",
    category: null
  },
  {
    id: "publix",
    label: "Publix",
    logo: "/images/retailers/logo-publix.svg",
    category: null
  },
  {
    id: "sephora",
    label: "Sephora",
    logo: "/images/retailers/logo-sephora.svg",
    category: null
  },
  {
    id: "sprouts",
    label: "Sprouts",
    logo: "/images/retailers/logo-sprouts.svg",
    category: null
  },
  {
    id: "target",
    label: "Target",
    logo: "/images/retailers/logo-target.svg",
    category: null
  },
  {
    id: "tjmax",
    label: "TJMax",
    logo: "/images/retailers/logo-tjmaxx.svg",
    category: null
  },
  {
    id: "ulta",
    label: "Ulta",
    logo: "/images/retailers/logo-ulta.svg",
    category: null
  },
  {
    id: "walgreens",
    label: "Walgreens",
    logo: "/images/retailers/logo-walgreens.svg",
    category: null
  },
  {
    id: "walmart",
    label: "Walmart",
    logo: "/images/retailers/logo-walmart.svg",
    category: null
  },
  {
    id: "wholefoods",
    label: "Whole Foods",
    logo: "/images/retailers/logo-wholefoods.svg",
    category: null
  },
  {
    id: "worldmarket",
    label: "World Market",
    logo: "/images/retailers/logo-world market.svg",
    category: null
  },
];
