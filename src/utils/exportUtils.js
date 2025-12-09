/**
 * Convierte un array de tarjetas a un formato de texto plano compatible con el parser.
 * Formato: N. Front / Back [keyword1] [keyword2] {Hint} (Note)
 * 
 * @param {Array} cards - Array de objetos tarjeta.
 * @returns {string} - Texto formateado con todas las tarjetas.
 */
export const cardsToTextLegacy = (cards) => {
    if (!Array.isArray(cards) || cards.length === 0) {
        return "";
    }

    return cards.map((card, index) => {
        // 1. Limpieza básica de saltos de línea para mantener una línea por carta
        const cleanText = (text) => {
            if (!text) return "";
            // Reemplazar saltos de línea con espacio para mantener formato de una línea
            return String(text).replace(/(\r\n|\n|\r)/gm, " ").trim();
        };

        const number = index + 1;
        const front = cleanText(card.front);
        const back = cleanText(card.back);

        let line = `${number}.- ${front} / ${back}`;

        // 2. Keywords
        if (Array.isArray(card.keywords) && card.keywords.length > 0) {
            const keywordsStr = card.keywords
                .map(k => `[${cleanText(k)}]`)
                .join(" ");
            line += ` ${keywordsStr}`;
        }

        // 3. Hint (Pista)
        if (card.hint || card.pista) {
            const hintText = cleanText(card.hint || card.pista);
            if (hintText) {
                line += ` {${hintText}}`;
            }
        }

        // 4. Note/Comments/Explanation
        // El usuario mencionó 'note' o 'comments'. Agrego 'explanation' por si acaso es usado en la app.
        const noteText = cleanText(card.note || card.comments || card.explanation);
        if (noteText) {
            line += ` (${noteText})`;
        }

        return line;
    }).join("\n");
};


/**
 * Generates defined Rich Syntax text from a deck (or array of cards).
 * Reconstructs:
 * - Tags (*D*, *C*, etc.) in Front.
 * - [Keywords] in Back.
 * - $ Hint
 * - # Note
 * - Data Cards (&Title& Content)
 * - Lists (Title : Item1 / Item2...)
 * 
 * @param {Object|Array} deckOrCards - The deck object or array of cards.
 * @returns {string} - Formatted rich text.
 */
export const exportDeckToText = (deckOrCards) => {
    const cards = Array.isArray(deckOrCards) ? deckOrCards : (deckOrCards?.cards || []);

    if (!cards || cards.length === 0) return "";

    const clean = (str) => String(str || "").replace(/(\r\n|\n|\r)/gm, " ").trim();

    // Reverse mapping for tags
    const tagSuffixMap = {
        'definition': '*D*',
        'classification': '*C*',
        'paradigm': '*P*',
        'article': '*A*',
        'case': '*K*'
    };

    return cards.map((card, index) => {
        const cardIndex = index;

        // 1. DATA CARD
        if (card.isDataCard || card.type === "cartadato") {
            const title = clean(card.front);
            const content = clean(card.back || card.dataContent); // Back usually holds content now
            let line = `${cardIndex + 1}.- &${title}& ${content}`;

            // Hints/Notes allowed in Data Cards? User said "Si es isDataCard, usa el formato &Título& Contenido".
            // But strict requirement 2 says "reconstruir... nota... pista".
            // I'll add them if present at the end.
            if (card.hint) line += ` $ ${clean(card.hint)}`;
            if (card.note) line += ` # ${clean(card.note)}`;

            return line;
        }

        // 2. TAGS (Suffix reconstruction)
        let front = clean(card.front);
        const labelType = card.labelType;

        // If we have a known labelType, append the specific suffix
        if (labelType && tagSuffixMap[labelType]) {
            front += ` ${tagSuffixMap[labelType]}`;
        }

        // 3. KEYWORDS RECONSTRUCTION
        // We need to wrap keywords in [ ] within the back text.
        let back = clean(card.back);
        if (Array.isArray(card.keywords) && card.keywords.length > 0) {
            // Sort by length desc to avoid partial matches on substrings
            const sortedKws = [...card.keywords].sort((a, b) => b.length - a.length);

            // Standardize back for searching? No, we want to preserve original casing in back but find keywords.
            // This is tricky if case differs. We'll do a best-effort case-insensitive replacement.
            sortedKws.forEach(kw => {
                const escapedKw = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                // Regex to match keyword word-boundaried or not? User didn't specify strictness.
                // Usually keywords are exact phrases. 
                // We'll replace occurrences that aren't already bracketed.
                const regex = new RegExp(`(?<!\\[)${escapedKw}(?!\\])`, 'gi');
                back = back.replace(regex, (match) => `[${match}]`);
            });
        }

        // 4. LIST CARDS
        // Format: N.- Concept : Item1 / Item2...
        if (Array.isArray(card.listItems) && card.listItems.length > 0) {
            const items = card.listItems.map(clean).join(" / ");
            let line = `${cardIndex + 1}.- ${front} : ${items}`;
            if (card.hint) line += ` $ ${clean(card.hint)}`;
            if (card.note) line += ` # ${clean(card.note)}`;
            return line;
        }

        // 5. STANDARD CARDS
        // Format: N.- Front / Back
        let line = `${cardIndex + 1}.- ${front} / ${back}`;
        if (card.hint) line += ` $ ${clean(card.hint)}`;
        if (card.note) line += ` # ${clean(card.note)}`;

        return line;
    }).join("\n");
};
