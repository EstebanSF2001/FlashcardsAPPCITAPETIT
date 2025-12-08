import { splitNoteFromText } from "./textUtils.jsx";
import { getRandomAnimalId } from "./cardUtils.js";

/**
 * Extracts keywords enclosed in brackets from a definition.
 * Example: "This is a [keyword] definition" => { cleanDefinition: "This is a keyword definition", keywords: ["keyword"] }
 */
function extractKeywordsFromDefinition(rawDefinition) {
    const keywordRegex = /\[([^\]]+)\]/g;
    const keywords = [];
    let match;

    while ((match = keywordRegex.exec(rawDefinition)) !== null) {
        const keyword = match[1].trim();
        if (keyword) {
            keywords.push(keyword);
        }
    }

    const cleanDefinition = rawDefinition.replace(keywordRegex, "$1");
    return { cleanDefinition, keywords };
}

/**
 * Extracts tags based on suffix patterns in the text.
 * Mappings:
 * *D* -> Definición
 * *C* -> Clasificación
 * *P* -> Paradigma
 * *A* -> Artículo
 * *K* -> Caso
 */
function extractTagsFromSuffix(text) {
    const suffixMap = {
        'd': 'definition',
        'c': 'classification',
        'p': 'paradigm',
        'a': 'article',
        'k': 'case'
    };

    // Regex: matches whitespace(optional) + * + char + * + whitespace(optional) + end
    const regex = /\s*\*([dcpka])\*\s*$/i;
    const match = text.match(regex);

    if (match) {
        const letter = match[1].toLowerCase();
        const labelId = suffixMap[letter];
        // Remove the suffix from the text
        const cleanText = text.replace(regex, '').trim();
        // Return labelType (the ID) and tags (we can include the ID or the label name)
        return { cleanText, labelType: labelId, tags: [labelId] };
    }

    return { cleanText: text, labelType: null, tags: [] };
}

// FASE 1: Parser simple (Pregunta / Respuesta)
export function parseBulkQuestions(text) {
    const lines = text.split("\n");
    const newCards = [];
    let ignoredCount = 0;

    for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line) continue;

        const { main: lineWithoutNote, note } = splitNoteFromText(line);
        if (!lineWithoutNote) continue;

        const slashIndex = lineWithoutNote.indexOf("/");
        if (slashIndex === -1) {
            ignoredCount++;
            continue;
        }

        const left = lineWithoutNote.slice(0, slashIndex).trim();
        const right = lineWithoutNote.slice(slashIndex + 1).trim();

        if (!left || !right) {
            ignoredCount++;
            continue;
        }

        const rawQuestion = left.replace(/^\d+\s*\.?-?\s*/, "").trim();
        const { cleanText: question, labelType, tags: extractedTags } = extractTagsFromSuffix(rawQuestion);

        let answerPart = right;
        let hintPart = null;
        const hintIndex = right.indexOf("$");
        if (hintIndex !== -1) {
            answerPart = right.slice(0, hintIndex).trim();
            hintPart = right.slice(hintIndex + 1).trim();
        }

        const { main: answer, note: inlineNote } = splitNoteFromText(answerPart);

        if (!question || !answer) {
            ignoredCount++;
            continue;
        }

        let cleanDefinition = answer;
        let keywords = [];

        if (answer.includes("[") && answer.includes("]")) {
            const extracted = extractKeywordsFromDefinition(answer);
            cleanDefinition = extracted.cleanDefinition;
            keywords = extracted.keywords;
        }

        newCards.push({
            id: `bulk-${Date.now()}-${newCards.length}`,
            front: question,
            back: cleanDefinition,
            note: note || inlineNote || "",
            hint: hintPart || null,
            clozeBack: null,
            labelType: labelType || null,
            tags: extractedTags,
            coverImage: "",
            keywords,
            nextReview: new Date().toISOString(),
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
        });
    }

    return { newCards, ignoredCount };
}

// FASE 2: Parser mixto de importación (listas + escritas)
export function parseBulkMixedQuestions(text) {
    const lines = text.split("\n");
    const cards = [];
    let ignoredCount = 0;

    for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line) continue;

        // CartaDato: &Titulo& contenido
        if (line.startsWith("&")) {
            const parts = line.split("&");
            if (parts.length >= 3) {
                const title = parts[1]?.trim();
                const content = parts.slice(2).join("&").trim();
                if (title && content) {
                    cards.push({
                        id: `mixed-data-${Date.now()}-${cards.length}`,
                        type: "cartadato",
                        front: title,
                        dataContent: content,
                        back: "",
                        note: "",
                        clozeBack: null,
                        tags: [],
                        coverImage: "",
                        keywords: [],
                        nextReview: new Date().toISOString(),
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
                    });
                    continue;
                }
            }
        }

        const { main: lineWithoutNote, note } = splitNoteFromText(line);
        if (!lineWithoutNote) continue;

        const firstSlash = lineWithoutNote.indexOf("/");
        const colonIndex = lineWithoutNote.indexOf(":");
        const slashCount = (lineWithoutNote.match(/\//g) || []).length;
        const isListLine =
            colonIndex !== -1 &&
            (firstSlash === -1 || colonIndex < firstSlash) &&
            slashCount >= 1;

        if (isListLine) {
            const left = lineWithoutNote.slice(0, colonIndex).trim();
            const right = lineWithoutNote.slice(colonIndex + 1).trim();
            if (!left || !right) {
                ignoredCount++;
                continue;
            }
            const rawConcept = left.replace(/^\d+\s*\.?-?\s*/, "").trim();
            const { cleanText: concept, labelType, tags: extractedTags } = extractTagsFromSuffix(rawConcept);

            // Extract Hint for Lists
            let itemsPart = right;
            let hintPart = null;
            const hintIndex = right.indexOf("$");
            if (hintIndex !== -1) {
                itemsPart = right.slice(0, hintIndex).trim();
                hintPart = right.slice(hintIndex + 1).trim();
            }

            const { main: itemsText, note: inlineNote } = splitNoteFromText(itemsPart);
            const rawItems = (itemsText || "")
                .split("/")
                .map((s) => s.trim())
                .filter(Boolean);
            if (!concept || rawItems.length === 0) {
                ignoredCount++;
                continue;
            }
            const listText = rawItems.join(" / ");
            cards.push({
                id: `mixed-list-${Date.now()}-${cards.length}`,
                front: concept,
                front: concept,
                back: listText,
                note: note || inlineNote || "",
                hint: hintPart || null,
                listItems: rawItems,
                clozeBack: null,
                labelType: labelType || null,
                tags: extractedTags,
                coverImage: "",
                keywords: [],
                nextReview: new Date().toISOString(),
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
            });
            continue;
        }

        if (firstSlash === -1) {
            ignoredCount++;
            continue;
        }

        const left = lineWithoutNote.slice(0, firstSlash).trim();
        const right = lineWithoutNote.slice(firstSlash + 1).trim();
        if (!left || !right) {
            ignoredCount++;
            continue;
        }
        const rawQuestion = left.replace(/^\d+\s*\.?-?\s*/, "").trim();
        const { cleanText: question, labelType, tags: extractedTags } = extractTagsFromSuffix(rawQuestion);

        let answerPart = right;
        let hintPart = null;
        const hintIndex = right.indexOf("$");
        if (hintIndex !== -1) {
            answerPart = right.slice(0, hintIndex).trim();
            hintPart = right.slice(hintIndex + 1).trim();
        }

        const { main: answer, note: inlineNote } = splitNoteFromText(answerPart);

        if (!question || !answer) {
            ignoredCount++;
            continue;
        }

        let cleanDefinition = answer;
        let keywords = [];
        if (answer.includes("[") && answer.includes("]")) {
            const extracted = extractKeywordsFromDefinition(answer);
            cleanDefinition = extracted.cleanDefinition;
            keywords = extracted.keywords;
        }

        cards.push({
            id: `mixed-${Date.now()}-${cards.length}`,
            front: question,
            back: cleanDefinition,
            note: note || inlineNote || "",
            hint: hintPart || null,
            clozeBack: null,
            labelType: labelType || null,
            tags: extractedTags,
            coverImage: "",
            keywords,
            nextReview: new Date().toISOString(),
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
        });
    }

    return { cards, ignoredCount };
}
