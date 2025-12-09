
// Mock Dependencies
function splitNoteFromText(raw) {
    if (typeof raw !== "string") return { main: "", note: "" };
    const hashIndex = raw.indexOf("#");
    if (hashIndex === -1) return { main: raw.trim(), note: "" };
    return { main: raw.slice(0, hashIndex).trim(), note: raw.slice(hashIndex + 1).trim() };
}

function getRandomAnimalId() { return "mock-animal"; }

// Logic under test (Copied/Adapted from importUtils.js updates)
function extractTagsFromSuffix(text) {
    const suffixMap = {
        'd': { id: 'definition', label: 'Definición' },
        'c': { id: 'classification', label: 'Clasificación' },
        'p': { id: 'paradigm', label: 'Paradigma' },
        'a': { id: 'article', label: 'Artículo' },
        'k': { id: 'case', label: 'Caso' }
    };

    const regex = /\s*\*([dcpka])\*\s*$/i;
    const match = text.match(regex);

    if (match) {
        const letter = match[1].toLowerCase();
        const suffixConfig = suffixMap[letter];
        const labelId = suffixConfig ? suffixConfig.id : null;
        const labelName = suffixConfig ? suffixConfig.label : null;
        const cleanText = text.replace(regex, '').trim();
        const tags = labelName ? [labelName] : [];
        return { cleanText, labelType: labelId, tags };
    }
    return { cleanText: text, labelType: null, tags: [] };
}

function parseRichTextLine(text) {
    if (!text) return { content: "", hint: null, note: null };
    let contentPart = text;
    let notePart = null;
    const hashIndex = text.indexOf("#");
    if (hashIndex !== -1) {
        contentPart = text.slice(0, hashIndex).trim();
        notePart = text.slice(hashIndex + 1).trim();
    }
    let finalContent = contentPart;
    let hintPart = null;
    const dollarIndex = contentPart.indexOf("$");
    if (dollarIndex !== -1) {
        finalContent = contentPart.slice(0, dollarIndex).trim();
        hintPart = contentPart.slice(dollarIndex + 1).trim();
    }
    return { content: finalContent, hint: hintPart || null, note: notePart || null };
}

function extractKeywordsFromDefinition(rawDefinition) {
    const keywordRegex = /\[([^\]]+)\]/g;
    const keywords = [];
    let match;
    while ((match = keywordRegex.exec(rawDefinition)) !== null) {
        const keyword = match[1].trim();
        if (keyword) keywords.push(keyword);
    }
    const cleanDefinition = rawDefinition.replace(keywordRegex, "$1");
    return { cleanDefinition, keywords };
}

function parseBulkMixedQuestions(text) {
    const lines = text.split("\n");
    const cards = [];
    let ignoredCount = 0;

    for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line) continue;

        if (line.startsWith("&")) {
            const secondAmpIndex = line.indexOf("&", 1);
            if (secondAmpIndex !== -1) {
                const title = line.slice(1, secondAmpIndex).trim();
                const restLine = line.slice(secondAmpIndex + 1).trim();
                const { content: dataContent, hint, note } = parseRichTextLine(restLine);
                if (title && dataContent) {
                    cards.push({
                        id: `mixed-data`,
                        type: "cartadato",
                        isDataCard: true,
                        front: title,
                        back: dataContent,
                        note: note || "",
                        hint: hint || null,
                        tags: [],
                    });
                    continue;
                }
            }
        }

        const slashIndex = line.indexOf("/");
        const colonIndex = line.indexOf(":");
        const isListLine = colonIndex !== -1 && (slashIndex === -1 || colonIndex < slashIndex);

        if (isListLine) {
            const rawLeft = line.slice(0, colonIndex).trim();
            const rawRight = line.slice(colonIndex + 1).trim();
            if (!rawLeft || !rawRight) { ignoredCount++; continue; }
            const rawConcept = rawLeft.replace(/^\d+\s*\.?-?\s*/, "").trim();
            const { cleanText: concept, labelType, tags: extractedTags } = extractTagsFromSuffix(rawConcept);
            const { content: itemsPart, hint, note } = parseRichTextLine(rawRight);
            const rawItems = (itemsPart || "").split("/").map((s) => s.trim()).filter(Boolean);
            if (!concept || rawItems.length === 0) { ignoredCount++; continue; }
            const listText = rawItems.join(" / ");
            cards.push({
                id: `mixed-list`,
                front: concept,
                back: listText,
                listItems: rawItems,
                note: note || "",
                hint: hint || null,
                labelType: labelType || null,
                tags: extractedTags,
                isDataCard: false,
            });
            continue;
        }

        if (slashIndex === -1) { ignoredCount++; continue; }
        const rawLeft = line.slice(0, slashIndex).trim();
        const rawRight = line.slice(slashIndex + 1).trim();
        if (!rawLeft || !rawRight) { ignoredCount++; continue; }
        const rawQuestion = rawLeft.replace(/^\d+\s*\.?-?\s*/, "").trim();
        const { cleanText: question, labelType, tags: extractedTags } = extractTagsFromSuffix(rawQuestion);
        const { content: rawAnswer, hint, note } = parseRichTextLine(rawRight);
        if (!question || !rawAnswer) { ignoredCount++; continue; }
        let cleanDefinition = rawAnswer;
        let keywords = [];
        if (rawAnswer.includes("[") && rawAnswer.includes("]")) {
            const extracted = extractKeywordsFromDefinition(rawAnswer);
            cleanDefinition = extracted.cleanDefinition;
            keywords = extracted.keywords;
        }
        cards.push({
            id: `mixed`,
            front: question,
            back: cleanDefinition,
            note: note || "",
            hint: hint || null,
            labelType: labelType || null,
            tags: extractedTags,
            isDataCard: false,
            keywords,
        });
    }
    return { cards, ignoredCount };
}

// Test Execution
const testInput = `
Concepto *D* / Definición [keyword] $ Pista # Nota
Lista : Item 1 / Item 2 $ PistaLista # NotaLista
&Bibliografía& Referencia bibliográfica # Nota oculta
`;

const result = parseBulkMixedQuestions(testInput);
console.log(JSON.stringify(result.cards, null, 2));
if (
    result.cards[0].tags[0] === "Definición" &&
    result.cards[0].hint === "Pista" &&
    result.cards[0].note === "Nota" &&
    result.cards[1].hint === "PistaLista" &&
    result.cards[2].isDataCard === true &&
    result.cards[2].note === "Nota oculta"
) {
    console.log("VERIFICATION SUCCESS");
} else {
    console.log("VERIFICATION FAILED");
    process.exit(1);
}
