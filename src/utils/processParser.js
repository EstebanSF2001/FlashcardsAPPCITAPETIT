/**
 * Parses a structured text definition of a legal process into a flat list of nodes.
 *
 * Expected Format:
 * 1. (Title) Content
 * 1.1. [PLAZO] Content
 * 1.1.1. Content / Item 1 / Item 2
 *
 * @param {string} text - The raw input text.
 * @returns {Array} - List of node objects { id, parentId, title, content, type, depth }.
 */
export function parseProcessText(text) {
    if (!text) return [];

    const lines = text.split("\n").filter((line) => line.trim().length > 0);
    const nodes = [];

    // Regex to capture numbering (e.g., "1.", "1.1", "1.1.1.")
    // Group 1: The ID part (e.g. "1.1")
    // Group 3: The rest of the line
    const lineRegex = /^(\d+(\.\d+)*)\.?\s*(.*)$/;

    lines.forEach((line) => {
        const match = line.trim().match(lineRegex);
        if (!match) return;

        const fullId = match[1]; // "1.1" or "1"
        let contentRaw = match[3]; // Raw text after ID

        // Determine Parent ID
        const idParts = fullId.split(".");
        const depth = idParts.length;
        let parentId = null;
        if (depth > 1) {
            parentId = idParts.slice(0, -1).join(".");
        }

        // --- 1. Detect Deadline ( {Content} ) ---
        let type = "normal";
        let finalContent = contentRaw;
        let title = "";

        const deadlineMatch = contentRaw.match(/\{([^}]+)\}/);
        if (deadlineMatch) {
            type = "deadline";
            finalContent = deadlineMatch[1].trim(); // Content is what's inside {}
            // Title is the rest of the text, cleaned of the brace part
            title = contentRaw.replace(deadlineMatch[0], "").trim();
            if (!title) title = "Plazo";
        } else {
            // Normal Node
            // Extract Title from (Title) if present, old syntax fallback or explicit
            const titleMatch = finalContent.match(/^\((.*?)\)\s*(.*)$/);
            if (titleMatch) {
                title = titleMatch[1];
                finalContent = titleMatch[2];
            }
        }

        // --- 2. Detect Keywords ( [Keyword] ) ---
        // Applies to both types (though usually normal nodes)
        const keywords = [];
        // Regex to find [word]
        const keywordRegex = /\[([^\]]+)\]/g;
        let matchKw;
        // We need to extract keywords AND clean valid brackets from content
        // But we want to keep the word in the final content.

        // 2a. Extract
        while ((matchKw = keywordRegex.exec(finalContent)) !== null) {
            keywords.push(matchKw[1].trim());
        }

        // 2b. Clean (Replace [word] with word)
        finalContent = finalContent.replace(/\[([^\]]+)\]/g, "$1");

        nodes.push({
            id: fullId,
            parentId,
            title: title.trim(),
            content: finalContent.trim(),
            type,
            keywords, // New field
            depth,
        });
    });

    return nodes;
}
