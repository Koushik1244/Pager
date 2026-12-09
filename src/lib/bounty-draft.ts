export const QUALITY_HINTS = {
    subject: "Name the place or item the hunter should check.",
    observation: "Describe what the hunter should photograph or report.",
    timing: "If the answer changes during the day, say when to check.",
} as const;

export type QualityHint = keyof typeof QUALITY_HINTS;

export function localQualityHints(description: string): QualityHint[] {
    const draft = description.trim();
    if (!draft) return [];
    const words = draft.split(/\s+/);
    const hints: QualityHint[] = [];
    if (words.length < 5 || /^(check|see|look at) (this|that|here|there|it)[.!?]?$/i.test(draft)) hints.push("subject");
    if (!/[?]|\b(photo|picture|report|verify|count|confirm|show|record|tell|whether|price|open|closed)\b/i.test(draft)) hints.push("observation");
    if (/\b(queue|line|crowd|traffic|busy)\b/i.test(draft) && !/\b(now|today|tonight|morning|afternoon|evening|before|after|at \d|am|pm)\b/i.test(draft)) hints.push("timing");
    return hints;
}

export function validateBountyDraft(description: string, reward: string, lat: number | null, lng: number | null) {
    const errors: Partial<Record<"description" | "reward" | "location", string>> = {};
    if (!description.trim()) errors.description = "Describe what the hunter should check.";
    if (!/^(?:\d+(?:\.\d{0,6})?|\.\d{1,6})$/.test(reward) || Number(reward) <= 0) {
        errors.reward = "Enter a positive USDC amount with up to six decimal places.";
    } else if (!Number.isSafeInteger(Math.round(Number(reward) * 1_000_000))) {
        errors.reward = "Enter a smaller reward.";
    }
    if (lat === null || !Number.isFinite(lat) || Math.abs(lat) > 90 ||
        lng === null || !Number.isFinite(lng) || Math.abs(lng) > 180) {
        errors.location = "Choose a map pin or enter a valid latitude and longitude.";
    }
    return errors;
}
