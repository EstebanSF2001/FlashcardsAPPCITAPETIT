import React from "react";

export const MOJIBAKE_REPLACEMENTS = [
    ["\u00c3\u00a1", "\u00e1"],
    ["\u00c3\u00a9", "\u00e9"],
    ["\u00c3\u00ad", "\u00ed"],
    ["\u00c3\u00b3", "\u00f3"],
    ["\u00c3\u00ba", "\u00fa"],
    ["\u00c3\u00b1", "\u00f1"],
    ["\u00c3\u0081", "\u00c1"],
    ["\u00c3\u0089", "\u00c9"],
    ["\u00c3\u008d", "\u00cd"],
    ["\u00c3\u0093", "\u00d3"],
    ["\u00c3\u009a", "\u00da"],
    ["\u00c3\u0091", "\u00d1"],
    ["\u00c3\u00bc", "\u00fc"],
    ["\u00c3\u009c", "\u00dc"],
    ["\u00c3\u00a0", "\u00e0"],
    ["\u00c3\u00a8", "\u00e8"],
    ["\u00c3\u00ac", "\u00ec"],
    ["\u00c3\u00b2", "\u00f2"],
    ["\u00c3\u00b9", "\u00f9"],
    ["\u00c3\u00a7", "\u00e7"],
    ["\u00c3\u00aa", "\u00ea"],
    ["\u00c3\u00b4", "\u00f4"],
    ["\u00c3\u00bb", "\u00fb"],
    ["\u00c3\u00af", "\u00ef"],
    ["\u00c2\u00bf", "\u00bf"],
    ["\u00c2\u00a1", "\u00a1"],
    ["\u00c2\u00b7", "\u00b7"],
    ["\u00c2\u00ba", "\u00ba"],
    ["\u00c2\u00aa", "\u00aa"],
];

export const fixMojibakeString = (value) => {
    if (typeof value !== "string" || value.length === 0) return value;
    let result = value;
    for (const [bad, good] of MOJIBAKE_REPLACEMENTS) {
        if (result.includes(bad)) {
            result = result.split(bad).join(good);
        }
    }
    return result;
};

export function removeDiacritics(str) {
    try {
        return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    } catch {
        return str;
    }
}

export function normalizeWord(str) {
    return removeDiacritics(str.toLowerCase()).replace(/[^a-z0-9]/g, "");
}

export function normalizeForCompare(str) {
    return removeDiacritics(str)
        .toLowerCase()
        .replace(/\s+/g, "")
        .trim();
}

export function normalizeListItem(str) {
    return removeDiacritics(str)
        .toLowerCase()
        .replace(/\s+/g, " ")
        .trim();
}

/**
 * Resalta en la respuesta oficial las palabras que el usuario también escribió.
 */
export function highlightMatches(back, userAnswer) {
    if (!userAnswer) {
        return back;
    }

    const userWords = new Set(
        userAnswer
            .split(/\s+/)
            .map(normalizeWord)
            .filter(Boolean)
    );

    return back.split(/\s+/).map((word, index) => {
        const normalized = normalizeWord(word);
        const isMatch = normalized && userWords.has(normalized);

        return (
            <span key={index}>
                {index > 0 ? " " : ""}
                {isMatch ? <mark>{word}</mark> : word}
            </span>
        );
    });
}

export function tokenizeForSimilarity(text) {
    if (!text) return [];
    return text
        .toLowerCase()
        .split(/\s+/)
        .map((word) => normalizeWord(word))
        .filter(Boolean);
}

export function computeAnswerSimilarity(correctText, userText) {
    const refWords = tokenizeForSimilarity(correctText);
    const userWords = tokenizeForSimilarity(userText);

    if (refWords.length === 0 || userWords.length === 0) {
        return {
            score: 0,
            presenceRatio: 0,
            orderRatio: 0,
            matchedCount: 0,
            totalRefWords: refWords.length,
        };
    }

    const userPositionsMap = {};
    userWords.forEach((word, index) => {
        if (!userPositionsMap[word]) {
            userPositionsMap[word] = [];
        }
        userPositionsMap[word].push(index);
    });

    let matchedCount = 0;
    let orderAccumulator = 0;

    refWords.forEach((word, refIndex) => {
        const positions = userPositionsMap[word];
        if (!positions || positions.length === 0) {
            return;
        }
        let bestIdx = 0;
        let bestPos = positions[0];
        let bestDistance = Math.abs(refIndex - bestPos);

        for (let posIdx = 1; posIdx < positions.length; posIdx++) {
            const candidate = positions[posIdx];
            const dist = Math.abs(refIndex - candidate);
            if (dist < bestDistance) {
                bestDistance = dist;
                bestIdx = posIdx;
                bestPos = candidate;
            }
        }
        positions.splice(bestIdx, 1);
        matchedCount += 1;
        const localScore = Math.max(0, 1 - bestDistance / refWords.length);
        orderAccumulator += localScore;
    });

    const presenceRatio = matchedCount / refWords.length;
    const orderRatio = matchedCount > 0 ? orderAccumulator / matchedCount : 0;
    const finalScore = 0.7 * presenceRatio + 0.3 * orderRatio;

    return {
        score: Math.round(finalScore * 100),
        presenceRatio,
        orderRatio,
        matchedCount,
        totalRefWords: refWords.length,
    };
}

export function computeKeywordScore(userText, keywords) {
    if (!Array.isArray(keywords) || keywords.length === 0) return null;
    if (!userText) return 0;
    const userTokens = tokenizeForSimilarity(userText);
    if (userTokens.length === 0) return 0;
    let matchedCount = 0;
    for (const keyword of keywords) {
        const normKw = normalizeWord(keyword);
        if (!normKw) continue;
        const hasMatch = userTokens.some(
            (token) =>
                token === normKw ||
                token.startsWith(normKw) ||
                normKw.startsWith(token)
        );
        if (hasMatch) {
            matchedCount += 1;
        }
    }
    if (matchedCount === 0) return 0;
    return matchedCount / keywords.length;
}

export function stripSuffixForSimilarity(word) {
    const suffixes = ["mente", "ciones", "siones", "cion", "sion", "mente", "acion", "icion", "anza", "encia", "ancia", "mente", "mente", "amente", "mente", "mente"];
    const normalized = normalizeListItem(word);
    if (!normalized) return { root: "", hasSuffix: false };
    for (const suf of suffixes.sort((a, b) => b.length - a.length)) {
        if (normalized.endsWith(suf) && normalized.length > suf.length + 1) {
            return { root: normalized.slice(0, -suf.length), hasSuffix: true };
        }
    }
    return { root: normalized, hasSuffix: false };
}

export function escapeRegExp(string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function splitNoteFromText(raw) {
    if (typeof raw !== "string") {
        return { main: "", note: "" };
    }
    const hashIndex = raw.indexOf("#");
    if (hashIndex === -1) {
        return { main: raw.trim(), note: "" };
    }
    return {
        main: raw.slice(0, hashIndex).trim(),
        note: raw.slice(hashIndex + 1).trim(),
    };
}
