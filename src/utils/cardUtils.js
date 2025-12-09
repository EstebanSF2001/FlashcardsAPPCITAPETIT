import { splitNoteFromText, tokenizeForSimilarity, normalizeWord } from "./textUtils";

const assetBase =
    (typeof import.meta !== "undefined" && import.meta.env?.BASE_URL) || "/";

export const animalGallery = [
    {
        id: "arc-de-triomphe",
        name: "Arco del Triunfo",
        image: `${assetBase}icons/arc-de-triomphe-svgrepo-com.svg`,
    },
    { id: "beer", name: "Cerveza", image: `${assetBase}icons/beer-svgrepo-com.svg` },
    { id: "big-ben", name: "Big Ben", image: `${assetBase}icons/big-ben-svgrepo-com.svg` },
    {
        id: "burj-al-arab",
        name: "Burj Al Arab",
        image: `${assetBase}icons/burj-al-arab-svgrepo-com.svg`,
    },
    { id: "cake", name: "Pastel", image: `${assetBase}icons/cake-svgrepo-com.svg` },
    { id: "cheese", name: "Queso", image: `${assetBase}icons/cheese-svgrepo-com.svg` },
    {
        id: "christ-redeemer",
        name: "Cristo Redentor",
        image: `${assetBase}icons/christ-the-redeemer-svgrepo-com.svg`,
    },
    {
        id: "colosseum",
        name: "Coliseo",
        image: `${assetBase}icons/colosseum-svgrepo-com.svg`,
    },
    { id: "donut", name: "Dónut", image: `${assetBase}icons/donut-svgrepo-com.svg` },
    {
        id: "easter-island",
        name: "Isla de Pascua",
        image: `${assetBase}icons/easter-island-svgrepo-com.svg`,
    },
    {
        id: "eiffel",
        name: "Torre Eiffel",
        image: `${assetBase}icons/eiffel-tower-svgrepo-com.svg`,
    },
    {
        id: "great-wall",
        name: "Gran Muralla",
        image: `${assetBase}icons/great-wall-svgrepo-com.svg`,
    },
    {
        id: "hamburger",
        name: "Hamburguesa",
        image: `${assetBase}icons/hamburger-svgrepo-com.svg`,
    },
    {
        id: "hand-pulled-noodle",
        name: "Noodles",
        image: `${assetBase}icons/hand-pulled-noodle-svgrepo-com.svg`,
    },
    {
        id: "japanese-shrine",
        name: "Santuario japonés",
        image: `${assetBase}icons/japanese-shrine-svgrepo-com.svg`,
    },
    {
        id: "london-bridge",
        name: "Puente de Londres",
        image: `${assetBase}icons/london-bridge-svgrepo-com.svg`,
    },
    { id: "mango", name: "Mango", image: `${assetBase}icons/mango-svgrepo-com.svg` },
    {
        id: "mount-fuji",
        name: "Monte Fuji",
        image: `${assetBase}icons/mount-fuji-svgrepo-com.svg`,
    },
    {
        id: "parthenon",
        name: "Partenón",
        image: `${assetBase}icons/parthenon-svgrepo-com.svg`,
    },
    {
        id: "pizza",
        name: "Pizza",
        image: `${assetBase}icons/pizza-svgrepo-com.svg`,
    },
    {
        id: "sushi",
        name: "Sushi",
        image: `${assetBase}icons/sushi-svgrepo-com.svg`,
    },
    {
        id: "taj-mahal",
        name: "Taj Mahal",
        image: `${assetBase}icons/taj-mahal-svgrepo-com.svg`,
    },
    {
        id: "tower-bridge",
        name: "Tower Bridge",
        image: `${assetBase}icons/tower-bridge-svgrepo-com.svg`,
    },
    {
        id: "windmill",
        name: "Molino",
        image: `${assetBase}icons/windmill-svgrepo-com.svg`,
    },
];

export const getRandomAnimalId = () => {
    if (animalGallery.length === 0) {
        return "arc-de-triomphe";
    }
    const index = Math.floor(Math.random() * animalGallery.length);
    return animalGallery[index].id;
};

export const getCardAnimalImage = (card) => {
    if (!card || !card.animalId) return null;
    const found = animalGallery.find((entry) => entry.id === card.animalId);
    return found ? found.image : null;
};

export function getCardBackText(card) {
    if (!card) return "";
    if (typeof card.back === "string" && card.back.trim()) {
        const { main } = splitNoteFromText(card.back);
        return main || card.back.trim();
    }
    if (Array.isArray(card.listItems) && card.listItems.length > 0) {
        return card.listItems.join(" / ");
    }
    return "";
}

export function createEmptyCard({
    front,
    backText,
    note = "",
    isList = false,
    listItems = [],
    keywords = [],
    labelType = null,
    subdeckId = null,
} = {}) {
    const normalizedListItems = Array.isArray(listItems)
        ? listItems.filter(Boolean)
        : [];
    const todayISO = new Date().toISOString();
    return {
        id: `user-${Date.now()}-${Math.floor(Math.random() * 100000)}`,
        front: front || "",
        back: backText || "",
        note: note || "",
        listItems: isList ? normalizedListItems : [],
        clozeBack: null,
        tags: [],
        keywords: isList ? [] : (keywords || []),
        coverImage: "",
        subdeckId: subdeckId ?? null,
        labelType: labelType ?? null,
        nextReview: todayISO,
        easeFactor: 2.5,
        intervalDays: 0,
        repetitions: 0,
        totalAttempts: 0,
        totalScoreAccum: 0,
        bestScore: 0,
        perfectDays: [],
        animalId: getRandomAnimalId(),
        colorProgress: 0,
        colorProgressToday: 0,
        colorProgressDate: null,
        wordStats: {},
    };
}

/**
 * Construye pista de iniciales + longitud tipo "C_______ b________ ..."
 */
export function buildInitialsHint(text) {
    return text
        .split(/\s+/)
        .map((word) => {
            const letters = word.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ0-9]/g, "");
            if (!letters) {
                return word;
            }
            const first = letters[0];
            // Legacy Spec: Initial + Dot. Preserve primitive punctuation if strictly needed, but "L." is standard.
            // We append a dot.
            const punctMatch = word.match(/[^A-Za-zÁÉÍÓÚÑáéíóúñ0-9]+$/);
            const punct = punctMatch ? punctMatch[0] : "";

            // Should it be "L." or "L.?" -> "L." is cleaner for the hint purpose usually. 
            // The user example was "L. c. e. r." (La casa es roja).
            return `${first}.${punct}`;
        })
        .join(" ");
}

export function buildWordSampleMap(text) {
    const sampleMap = new Map();
    if (!text) return sampleMap;

    const regex = /\p{L}[\p{L}\p{N}]*/gu;
    let match;
    while ((match = regex.exec(text)) !== null) {
        const token = match[0];
        const norm = normalizeWord(token);
        if (norm && !sampleMap.has(norm)) {
            sampleMap.set(norm, token);
        }
    }

    return sampleMap;
}

export function updateWordStatsForCard(card, userAnswerText) {
    if (!card || !userAnswerText) return card;

    const expectedText = getCardBackText(card);
    if (!expectedText) return card;

    const expectedTokens = tokenizeForSimilarity(expectedText);
    const userTokens = tokenizeForSimilarity(userAnswerText);

    if (expectedTokens.length === 0 || userTokens.length === 0) return card;

    const expectedSet = new Set(expectedTokens);
    const userSet = new Set(userTokens);
    const sampleMap = buildWordSampleMap(expectedText);
    const wordStats = { ...(card.wordStats || {}) };

    expectedSet.forEach((norm) => {
        const prev = wordStats[norm] || { hits: 0, misses: 0, sample: sampleMap.get(norm) || "" };
        const hit = userSet.has(norm);
        wordStats[norm] = {
            hits: (prev.hits || 0) + (hit ? 1 : 0),
            misses: (prev.misses || 0) + (hit ? 0 : 1),
            sample: prev.sample || sampleMap.get(norm) || norm,
        };
    });

    return { ...card, wordStats };
}

export function summarizeWordStats(wordStats, limit = 3) {
    if (!wordStats) return { best: [], worst: [] };

    const entries = Object.entries(wordStats)
        .map(([norm, data]) => {
            const hits = data?.hits ?? 0;
            const misses = data?.misses ?? 0;
            const attempts = hits + misses;
            if (attempts === 0) return null;
            const accuracy = attempts === 0 ? 0 : hits / attempts;
            const label = (data && data.sample) || norm;
            return { norm, label, accuracy, attempts, hits, misses };
        })
        .filter(Boolean);

    if (entries.length === 0) return { best: [], worst: [] };

    const best = [...entries]
        .sort((a, b) => b.accuracy - a.accuracy || b.attempts - a.attempts)
        .slice(0, limit);

    const worst = [...entries]
        .sort((a, b) => a.accuracy - b.accuracy || b.attempts - a.attempts)
        .slice(0, limit);

    return { best, worst };
}

export const getCardRarity = (card) => {
    const perfectDays = card.perfectDays ?? [];
    if (perfectDays.length >= 100) return "legendary";
    if (perfectDays.length >= 50) return "epic";
    return "normal";
};

export const getBinderCardColor = (card) => {
    const rarity = getCardRarity(card);
    if (rarity === "legendary") {
        return "linear-gradient(135deg, #facc15, #f97316)";
    }
    if (rarity === "epic") {
        return "linear-gradient(135deg, #e5e7eb, #9ca3af)";
    }
    const progress = Math.min(100, Math.max(0, card.colorProgress ?? 0));
    if (progress <= 10) return "linear-gradient(135deg, #f3f4f6, #e5e7eb)";
    if (progress <= 30) return "linear-gradient(135deg, #e0f2fe, #c7d2fe)";
    if (progress <= 50) return "linear-gradient(135deg, #bae6fd, #7dd3fc)";
    if (progress <= 70) return "linear-gradient(135deg, #bbf7d0, #86efac)";
    if (progress <= 90) return "linear-gradient(135deg, #86efac, #4ade80)";
    return "linear-gradient(135deg, #4ade80, #16a34a)";
};

export const chunkCards = (cardList, pageSize = 60) => {
    const pages = [];
    for (let i = 0; i < cardList.length; i += pageSize) {
        pages.push(cardList.slice(i, i + pageSize));
    }
    return pages;
};

export const shuffle = (array) => {
    let currentIndex = array.length, randomIndex;
    while (currentIndex != 0) {
        randomIndex = Math.floor(Math.random() * currentIndex);
        currentIndex--;
        [array[currentIndex], array[randomIndex]] = [
            array[randomIndex], array[currentIndex]];
    }
    return array;
};
