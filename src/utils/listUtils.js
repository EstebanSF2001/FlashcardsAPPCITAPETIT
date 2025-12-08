import shuffle from "./shuffle";
import { normalizeListItem, stripSuffixForSimilarity } from "./textUtils";

export function computeWordSimilarityForList(a, b) {
    if (!a || !b) return 0;
    const normA = normalizeListItem(a);
    const normB = normalizeListItem(b);
    if (!normA || !normB) return 0;
    const sa = stripSuffixForSimilarity(normA);
    const sb = stripSuffixForSimilarity(normB);
    const minLen = Math.min(sa.root.length, sb.root.length);
    let lcp = 0;
    for (let i = 0; i < minLen; i++) {
        if (sa.root[i] === sb.root[i]) {
            lcp += 1;
        } else {
            break;
        }
    }
    const hasSuffix = sa.hasSuffix || sb.hasSuffix;
    const denom = Math.max(sa.root.length, sb.root.length) + (hasSuffix ? 2 : 0);
    if (denom === 0) return 0;
    return lcp / denom;
}

export function compareListAnswers(expectedItems, userItems) {
    const expectedEntries = expectedItems
        .map((item) => {
            const norm = normalizeListItem(item);
            return norm ? { norm, original: item } : null;
        })
        .filter(Boolean);

    const userEntries = userItems
        .map((item) => {
            const norm = normalizeListItem(item);
            return norm ? { norm, original: item } : null;
        })
        .filter(Boolean);

    const usedUser = new Set();
    const correct = [];
    const missing = [];
    const extra = [];
    let simSum = 0;
    let correctCount = 0;

    expectedEntries.forEach((expected) => {
        let bestIdx = -1;
        let bestSim = 0;
        userEntries.forEach((userEntry, idx) => {
            if (usedUser.has(idx)) return;
            const sim = computeWordSimilarityForList(expected.norm, userEntry.norm);
            if (sim > bestSim) {
                bestSim = sim;
                bestIdx = idx;
            }
        });

        simSum += bestSim * 100;
        if (bestIdx !== -1 && bestSim >= 0.5) {
            correctCount += 1;
            correct.push(expected.original);
            usedUser.add(bestIdx);
        } else {
            missing.push(expected.original);
        }
    });

    userEntries.forEach((entry, idx) => {
        if (!usedUser.has(idx)) {
            extra.push(entry.original);
        }
    });

    const totalExpected = expectedEntries.length;
    const scorePercent = totalExpected > 0 ? Math.round(simSum / totalExpected) : 0;

    return {
        matches: correct, // Renamed from 'correct' to 'matches' per requirement
        missing,
        extra,
        correctCount,
        totalExpected,
        scorePercent,
    };
}

export function buildMixedOptionsForCard(
    currentCard,
    allDecks,
    shuffledCorrectItems = null
) {
    if (!currentCard) {
        return [];
    }

    const correctItemsSource =
        Array.isArray(shuffledCorrectItems) && shuffledCorrectItems.length > 0
            ? shuffledCorrectItems
            : currentCard.listItems;

    if (!Array.isArray(correctItemsSource) || correctItemsSource.length === 0) {
        return [];
    }

    const correctItems = correctItemsSource;
    const correctNorm = new Set(
        correctItems.map((item) => normalizeListItem(item))
    );

    const distractorPool = [];
    for (const deck of allDecks) {
        if (!deck || !Array.isArray(deck.cards)) continue;
        for (const card of deck.cards) {
            if (!Array.isArray(card.listItems) || card.listItems.length === 0) continue;
            for (const item of card.listItems) {
                const norm = normalizeListItem(item);
                if (!norm || correctNorm.has(norm)) continue;
                distractorPool.push(item);
            }
        }
    }

    const uniqueDistractors = [];
    const seen = new Set();
    for (const item of distractorPool) {
        const norm = normalizeListItem(item);
        if (seen.has(norm)) continue;
        seen.add(norm);
        uniqueDistractors.push(item);
    }

    const shuffledDistractors = shuffle(uniqueDistractors);
    const maxDistractors = Math.min(10, shuffledDistractors.length);
    const chosenDistractors = shuffledDistractors.slice(0, maxDistractors);
    const options = [...correctItems, ...chosenDistractors];
    const shuffledOptions = shuffle(options);

    return shuffledOptions;
}
