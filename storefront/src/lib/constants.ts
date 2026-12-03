export type CategoryDef = { slug: string; name: string; keywords: string[] };

/** Navigation taxonomy requested for the storefront. Keywords are used only to
 *  suggest a category during import when the spreadsheet has no category column;
 *  every suggestion is flagged for admin review. */
export const CATEGORY_TAXONOMY: CategoryDef[] = [
  { slug: "jackets", name: "JACKETS", keywords: ["jacket", "coat", "parka", "puffer", "down jacket", "bomber", "windbreaker", "varsity", "gilet", "vest", "fleece", "shell"] },
  { slug: "knitwear", name: "KNITWEAR", keywords: ["knit", "cardigan", "jumper", "sweater", "mohair"] },
  { slug: "shirting", name: "SHIRTING", keywords: ["shirt", "button up", "button-up", "flannel", "overshirt"] },
  { slug: "tops", name: "TOPS", keywords: ["top", "polo", "jersey", "tank", "vest top", "singlet"] },
  { slug: "bottoms", name: "BOTTOMS", keywords: ["pant", "pants", "trouser", "jean", "denim", "cargo", "jogger", "sweatpant", "track pant", "chino"] },
  { slug: "shorts", name: "SHORTS", keywords: ["short", "shorts", "jorts"] },
  { slug: "tracksuits", name: "TRACKSUITS", keywords: ["tracksuit", "track suit", "set"] },
  { slug: "hoods", name: "HOODS", keywords: ["hoodie", "hooded", "zip up", "zip-up", "hood"] },
  { slug: "sweatshirts", name: "SWEATSHIRTS", keywords: ["sweatshirt", "crewneck", "crew neck", "quarter zip"] },
  { slug: "longsleeves", name: "LONGSLEEVES", keywords: ["long sleeve", "longsleeve", "l/s"] },
  { slug: "t-shirts", name: "T-SHIRTS", keywords: ["t-shirt", "tee", "t shirt", "tshirt"] },
  { slug: "hats", name: "HATS", keywords: ["hat", "cap", "beanie", "bucket", "balaclava", "trucker"] },
  { slug: "underwear", name: "UNDERWEAR", keywords: ["underwear", "boxer", "brief", "socks", "sock"] },
  { slug: "footwear", name: "FOOTWEAR", keywords: ["shoe", "sneaker", "trainer", "boot", "runner", "slide", "jordan", "dunk", "air force", "geobasket", "loafer", "clog"] },
  { slug: "bags", name: "BAGS", keywords: ["bag", "backpack", "tote", "duffle", "crossbody", "pouch", "wallet"] },
  { slug: "accessories", name: "ACCESSORIES", keywords: ["belt", "chain", "bracelet", "necklace", "ring", "glasses", "sunglasses", "scarf", "gloves", "keychain", "watch", "earring"] },
  { slug: "hardware", name: "HARDWARE", keywords: ["skateboard", "deck", "lighter", "mug", "poster", "sticker", "hardware"] },
];

export type City = { name: string; timeZone: string; lat: number; lng: number };

/** Coordinates as specified in the brief (NYC, Milan, Paris, Nairobi, Tokyo)
 *  plus standard city-centre coordinates for London, Seoul and Los Angeles. */
export const DEFAULT_CITIES: City[] = [
  { name: "NEW YORK", timeZone: "America/New_York", lat: 40.7128, lng: -74.006 },
  { name: "LONDON", timeZone: "Europe/London", lat: 51.5074, lng: -0.1278 },
  { name: "PARIS", timeZone: "Europe/Paris", lat: 48.8566, lng: 2.3522 },
  { name: "MILAN", timeZone: "Europe/Rome", lat: 45.4642, lng: 9.19 },
  { name: "NAIROBI", timeZone: "Africa/Nairobi", lat: -1.2921, lng: 36.8219 },
  { name: "SEOUL", timeZone: "Asia/Seoul", lat: 37.5665, lng: 126.978 },
  { name: "TOKYO", timeZone: "Asia/Tokyo", lat: 35.6762, lng: 139.6503 },
  { name: "LOS ANGELES", timeZone: "America/Los_Angeles", lat: 34.0522, lng: -118.2437 },
];

export const SIZE_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "2XL", "XXXL", "3XL", "4XL", "OS", "ONE SIZE"];

export const SIZE_LABELS: Record<string, string> = {
  XXS: "XX-SMALL", XS: "X-SMALL", S: "SMALL", M: "MEDIUM", L: "LARGE", XL: "X-LARGE",
  XXL: "2X-LARGE", "2XL": "2X-LARGE", XXXL: "3X-LARGE", "3XL": "3X-LARGE", "4XL": "4X-LARGE",
  OS: "ONE SIZE", "ONE SIZE": "ONE SIZE",
};

export const BRAND = {
  name: "THE 87TH CLUB",
  philosophy: ["LIFE IS ART.", "YOU ARE THE ARTIST.", "MAKE SOMETHING BEAUTIFUL OF IT."],
};
