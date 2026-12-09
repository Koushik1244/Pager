export const BOUNTY_CATEGORIES = [
    "food", "event", "safety", "lost-found", "price-check", "nightlife", "other",
] as const;

export type BountyCategory = (typeof BOUNTY_CATEGORIES)[number];
export const BOUNTY_CLASSIFICATION_TEXT_LIMIT = 2000;

const labels: Record<BountyCategory, string> = {
    food: "Food",
    event: "Event",
    safety: "Safety",
    "lost-found": "Lost & found",
    "price-check": "Price check",
    nightlife: "Nightlife",
    other: "Other",
};

export function isBountyCategory(value: unknown): value is BountyCategory {
    return typeof value === "string" && Object.hasOwn(labels, value);
}

export function getBountyCategoryLabel(value: unknown): string {
    return labels[isBountyCategory(value) ? value : "other"];
}

// Match the task before its setting, e.g. a lost wallet at a concert.
const categoryPatterns: ReadonlyArray<readonly [BountyCategory, RegExp]> = [
    ["lost-found", /\b(?:lost|misplaced|missing (?:pet|dog|cat|bag|wallet|keys?|phone)|found (?:an? |some |my |the )?(?:pet|dog|cat|bag|wallet|keys?|phone|purse|backpack))\b/i],
    ["safety", /\b(?:safety|safe|unsafe|hazards?|danger(?:ous)?|accidents?|crash(?:es)?|potholes?|flood(?:s|ed|ing)?|road closures?|downed (?:trees?|wires?)|broken glass)\b/i],
    ["price-check", /\b(?:prices?|priced|how much|costs?|cheapest|fares?|discounts?)\b/i],
    ["nightlife", /\b(?:nightlife|night[ -]?clubs?|dance floors?|dj sets?|karaoke|pubs?|bars?)\b/i],
    ["event", /\b(?:events?|concerts?|festivals?|parades?|meetups?|conferences?|exhibitions?|matches|live music|street fairs?)\b/i],
    ["food", /\b(?:food|restaurants?|cafes?|coffee|menus?|meals?|baker(?:y|ies)|pizza|tacos?|breakfast|lunch|dinner|groceries)\b/i],
];

export function inferBountyCategory(description: string): BountyCategory {
    const text = description.slice(0, BOUNTY_CLASSIFICATION_TEXT_LIMIT).normalize("NFKD").replace(/\p{M}/gu, "");
    return categoryPatterns.find(([, pattern]) => pattern.test(text))?.[0] ?? "other";
}
