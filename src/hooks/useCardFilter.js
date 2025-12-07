import { useState, useMemo, useRef, useEffect } from "react";

export function useCardFilter(allCardsInDeck, deckId) {
    const [labelFilters, setLabelFilters] = useState([]);
    const [activeTagFilter, setActiveTagFilter] = useState("");
    const [defectiveQueue, setDefectiveQueue] = useState([]);
    const [isDefectiveRound, setIsDefectiveRound] = useState(false);
    const [defectiveMessage, setDefectiveMessage] = useState("");

    // Reset filter when deck ID changes (not just when cards array changes)
    useEffect(() => {
        setActiveTagFilter("");
    }, [deckId]);

    const studyCards = useMemo(() => {
        const arr = allCardsInDeck || [];
        const applyLabelFilter = (list) => {
            let filtered = list;
            if (labelFilters && labelFilters.length > 0) {
                filtered = filtered.filter((card) => labelFilters.includes(card?.labelType));
            }
            if (activeTagFilter) {
                filtered = filtered.filter(card => Array.isArray(card.tags) && card.tags.includes(activeTagFilter));
            }
            return filtered;
        };

        if (isDefectiveRound && Array.isArray(defectiveQueue) && defectiveQueue.length > 0) {
            return applyLabelFilter(defectiveQueue);
        }
        return applyLabelFilter(arr);
    }, [allCardsInDeck, defectiveQueue, isDefectiveRound, labelFilters, activeTagFilter]);

    return {
        labelFilters,
        setLabelFilters,
        activeTagFilter,
        setActiveTagFilter,
        defectiveQueue,
        setDefectiveQueue,
        isDefectiveRound,
        setIsDefectiveRound,
        defectiveMessage,
        setDefectiveMessage,
        availableTags: Array.from(new Set(allCardsInDeck?.flatMap(c => c.tags || []) || [])).sort(),
        studyCards
    };
}
