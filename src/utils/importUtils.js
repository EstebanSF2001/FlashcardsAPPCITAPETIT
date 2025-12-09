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
        'd': { id: 'definition', label: 'Definición' },
        'c': { id: 'classification', label: 'Clasificación' },
        'p': { id: 'paradigm', label: 'Paradigma' },
        'a': { id: 'article', label: 'Artículo' },
        'k': { id: 'case', label: 'Caso' }
    };

    // Regex: matches whitespace(optional) + * + char + * + whitespace(optional) + end
    const regex = /\s*\*([dcpka])\*\s*$/i;
    const match = text.match(regex);

    if (match) {
        const letter = match[1].toLowerCase();
        const suffixConfig = suffixMap[letter];

        const labelId = suffixConfig ? suffixConfig.id : null;
        const labelName = suffixConfig ? suffixConfig.label : null;

        // Remove the suffix from the text
        const cleanText = text.replace(regex, '').trim();

        // Return labelType (the ID) and tags (the localized Label)
        const tags = labelName ? [labelName] : [];
        return { cleanText, labelType: labelId, tags };
    }

    return { cleanText: text, labelType: null, tags: [] };
}

/**
 * Helper to split content into specific parts:
 * - Content (Front or Back)
 * - Hint ($)
 * - Note (#)
 */
function parseRichTextLine(text) {
    if (!text) return { content: "", hint: null, note: null };

    // 1. Extract Note (#) - The note is always at the end
    let contentPart = text;
    let notePart = null;

    const hashIndex = text.indexOf("#");
    if (hashIndex !== -1) {
        contentPart = text.slice(0, hashIndex).trim();
        notePart = text.slice(hashIndex + 1).trim();
    }

    // 2. Extract Hint ($) - The hint comes before the note
    let finalContent = contentPart;
    let hintPart = null;

    const dollarIndex = contentPart.indexOf("$");
    if (dollarIndex !== -1) {
        finalContent = contentPart.slice(0, dollarIndex).trim();
        hintPart = contentPart.slice(dollarIndex + 1).trim();
    }

    return {
        content: finalContent, // The clean text (Question or Answer)
        hint: hintPart || null,
        note: notePart || null
    };
}

// FASE 1: Parser simple (Pregunta / Respuesta)
// FASE 1: Parser simple (Pregunta / Respuesta) con Soporte Rico
export function parseBulkQuestions(text) {
    const lines = text.split("\n");
    const newCards = [];
    let ignoredCount = 0;

    for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line) continue;

        // Parse global Note from the end of the line first, 
        // but wait, standard format is Q / A $ Hint # Note. 
        // The helper `parseRichTextLine` is useful for A part.
        // But Q part can also have tags `*D*`.

        // Strategy: Split by slash first.
        // Notes (#) usually apply to the whole card, but syntactically they act as trailing metadata.
        // Hints ($) apply to the answer context usually.
        // We will assume both are attached to the "Right" side (Answer side).

        const slashIndex = line.indexOf("/");
        if (slashIndex === -1) {
            ignoredCount++;
            continue;
        }

        const rawLeft = line.slice(0, slashIndex).trim();
        const rawRight = line.slice(slashIndex + 1).trim();

        if (!rawLeft || !rawRight) {
            ignoredCount++;
            continue;
        }

        // 1. Process Front (Left) - Extract Suffix Tags
        const cleanFrontRaw = rawLeft.replace(/^\d+\s*\.?-?\s*/, "").trim();
        const { cleanText: question, labelType, tags: extractedTags } = extractTagsFromSuffix(cleanFrontRaw);

        // 2. Process Back (Right) - Extract Hint ($) and Note (#)
        const { content: rawAnswer, hint, note } = parseRichTextLine(rawRight);

        if (!question || !rawAnswer) {
            ignoredCount++;
            continue;
        }

        // 3. Extract Keywords from Answer
        let cleanDefinition = rawAnswer;
        let keywords = [];

        if (rawAnswer.includes("[") && rawAnswer.includes("]")) {
            const extracted = extractKeywordsFromDefinition(rawAnswer);
            cleanDefinition = extracted.cleanDefinition;
            keywords = extracted.keywords;
        }

        newCards.push({
            id: `bulk-${Date.now()}-${newCards.length}`,
            front: question,
            back: cleanDefinition,
            note: note || "", // Note from #
            hint: hint || null, // Hint from $
            clozeBack: null,
            labelType: labelType || null,
            tags: extractedTags,
            coverImage: "",
            keywords,
            isDataCard: false,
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
// FASE 2: Parser mixto (Listas, Datos, Preguntas) con Sintaxis Rica
export function parseBulkMixedQuestions(text) {
    const lines = text.split("\n");
    const cards = [];
    let ignoredCount = 0;

    for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line) continue;

        // --- 1. DETECTOR DE CARTA DATO (&Título& Contenido) ---
        if (line.startsWith("&")) {
            // Pattern: &Title& Content...
            const secondAmpIndex = line.indexOf("&", 1);
            if (secondAmpIndex !== -1) {
                const title = line.slice(1, secondAmpIndex).trim();
                const restLine = line.slice(secondAmpIndex + 1).trim();

                // Content can also have Hint/Note/Tags? 
                // Usually Data cards are simple. Assuming standard Hint/Note parsing applies to content.
                const { content: dataContent, hint, note } = parseRichTextLine(restLine);

                if (title && dataContent) {
                    cards.push({
                        id: `mixed-data-${Date.now()}-${cards.length}`,
                        type: "cartadato",
                        isDataCard: true,
                        front: title,
                        back: dataContent, // Content goes to back for reading
                        dataContent: dataContent, // Legacy field support if needed
                        note: note || "",
                        hint: hint || null,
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

        // Identify separator
        const slashIndex = line.indexOf("/");
        const colonIndex = line.indexOf(":");

        // --- 2. DETECTOR DE LISTAS (:) ---
        // Condition: Colon exists AND (no slash OR colon comes before slash)
        const isListLine = colonIndex !== -1 && (slashIndex === -1 || colonIndex < slashIndex);

        if (isListLine) {
            const rawLeft = line.slice(0, colonIndex).trim();
            const rawRight = line.slice(colonIndex + 1).trim(); // This contains items separated by /

            if (!rawLeft || !rawRight) {
                ignoredCount++;
                continue;
            }

            // Front analysis (Tags)
            const rawConcept = rawLeft.replace(/^\d+\s*\.?-?\s*/, "").trim();
            const { cleanText: concept, labelType, tags: extractedTags } = extractTagsFromSuffix(rawConcept);

            // Back analysis (Items + Hint + Note)
            // The logic: Items part / Item / Item $ Hint # Note
            // First send the whole Right side to parse metadata.
            const { content: itemsPart, hint, note } = parseRichTextLine(rawRight);

            const rawItems = (itemsPart || "")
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
                back: listText,
                listItems: rawItems,
                note: note || "",
                hint: hint || null,
                clozeBack: null,
                labelType: labelType || null,
                tags: extractedTags,
                isDataCard: false,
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

        // --- 3. DETECTOR DE PREGUNTA/RESPUESTA (/) ---
        if (slashIndex === -1) {
            ignoredCount++;
            continue;
        }

        const rawLeft = line.slice(0, slashIndex).trim();
        const rawRight = line.slice(slashIndex + 1).trim();

        if (!rawLeft || !rawRight) {
            ignoredCount++;
            continue;
        }

        const rawQuestion = rawLeft.replace(/^\d+\s*\.?-?\s*/, "").trim();
        const { cleanText: question, labelType, tags: extractedTags } = extractTagsFromSuffix(rawQuestion);

        const { content: rawAnswer, hint, note } = parseRichTextLine(rawRight);

        if (!question || !rawAnswer) {
            ignoredCount++;
            continue;
        }

        let cleanDefinition = rawAnswer;
        let keywords = [];
        if (rawAnswer.includes("[") && rawAnswer.includes("]")) {
            const extracted = extractKeywordsFromDefinition(rawAnswer);
            cleanDefinition = extracted.cleanDefinition;
            keywords = extracted.keywords;
        }

        cards.push({
            id: `mixed-${Date.now()}-${cards.length}`,
            front: question,
            back: cleanDefinition,
            note: note || "",
            hint: hint || null,
            clozeBack: null,
            labelType: labelType || null,
            tags: extractedTags,
            isDataCard: false,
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
