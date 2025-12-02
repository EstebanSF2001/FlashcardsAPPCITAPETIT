import { splitNoteFromText, normalizeWord, escapeRegExp } from "./textUtils";

const AUTO_CLOZE_MAX_GAPS = 3;

/**
 * Parsea un texto cloze con {espacios} y devuelve segmentos + soluciones.
 */
export function parseCloze(text) {
    const segments = [];
    const gaps = [];
    const regex = /{([^}]+)}/g;
    let lastIndex = 0;
    let match;
    while ((match = regex.exec(text)) !== null) {
        segments.push(text.slice(lastIndex, match.index));
        gaps.push(match[1]);
        lastIndex = match.index + match[0].length;
    }
    segments.push(text.slice(lastIndex));
    return { segments, gaps };
}

export function generateAutoClozeTemplate(text, maxGaps = AUTO_CLOZE_MAX_GAPS) {
    if (!text) return "";

    const matches =
        (text.match(/\p{L}[\p{L}\p{N}]*/gu) || []).map((word) => ({
            original: word,
            normalized: normalizeWord(word),
        }));

    if (matches.length === 0) return "";

    const prioritized = matches.filter(
        (item) => (item.normalized || "").length >= 5
    );

    const sourceList = prioritized.length > 0 ? prioritized : matches;
    const unique = [];
    const seen = new Set();

    for (const item of sourceList) {
        if (!item.normalized) continue;
        if (seen.has(item.normalized)) continue;
        seen.add(item.normalized);
        unique.push(item);
    }

    if (unique.length === 0) return "";

    unique.sort((a, b) => b.normalized.length - a.normalized.length);
    const targets = unique.slice(0, Math.min(maxGaps, unique.length));
    let result = text;

    targets.forEach(({ original }) => {
        const regex = new RegExp(`\\b${escapeRegExp(original)}\\b`, "u");
        result = result.replace(regex, (match) => `{${match}}`);
    });

    return result.includes("{") ? result : "";
}

export function getClozeTemplateForCard(card) {
    if (!card) return "";
    const manual = card.clozeBack && card.clozeBack.trim();
    if (manual) return manual;
    const { main } = splitNoteFromText(card.back || "");
    return generateAutoClozeTemplate(main);
}
