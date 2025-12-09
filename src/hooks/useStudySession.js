import { useState, useMemo, useCallback, useEffect } from "react";
import { updateCardWithQuality } from "../utils/sm2";

export function useStudySession(
    decks,
    activeDeckId,
    updateCardInDeck,
    initialIndex = 0,
    initialStudied = 0,
    cardsToStudy = null,
    initialLastStudyDate = null,
    initialStudyJournal = []
) {
    const [currentIndex, setCurrentIndex] = useState(initialIndex);
    const [studiedToday, setStudiedToday] = useState(initialStudied);
    const [lastStudyDate, setLastStudyDate] = useState(initialLastStudyDate || new Date().toISOString());
    const [studyJournal, setStudyJournal] = useState(initialStudyJournal || []);

    const [hasGradedCurrent, setHasGradedCurrent] = useState(false);
    const [answerMood, setAnswerMood] = useState("neutral"); // neutral | success | failure | partial

    // --- Daily Reset Logic ---
    useEffect(() => {
        const checkDailyReset = () => {
            const today = new Date();
            const todayStr = today.toDateString(); // "Wed Dec 06 2025" (Local)

            // Normalize last date
            let lastDateObj = new Date();
            if (lastStudyDate) {
                lastDateObj = new Date(lastStudyDate);
            }
            const lastDateStr = lastDateObj.toDateString();

            // If it is a new day (and we had some activity or date changed)
            if (todayStr !== lastDateStr) {
                console.log("New Day Detected! Last:", lastDateStr, "Today:", todayStr);

                // Archive previous day if count > 0
                if (studiedToday > 0) {
                    const entry = {
                        date: lastStudyDate, // Store the ISO string of the day recorded
                        count: studiedToday,
                        // Could add deck breakdown here later if tracked
                    };
                    setStudyJournal(prev => [entry, ...prev]);
                }

                // Reset
                setStudiedToday(0);
                setLastStudyDate(today.toISOString());
            } else {
                // Ensure lastStudyDate is set if null (first run)
                if (!lastStudyDate) setLastStudyDate(today.toISOString());
            }
        };

        checkDailyReset();
    }, [lastStudyDate, studiedToday]);

    // Derived: Current Deck and Cards
    const activeDeck = useMemo(() =>
        decks.find(d => d.id === activeDeckId),
        [decks, activeDeckId]);

    const studyCards = useMemo(() =>
        cardsToStudy || (activeDeck ? activeDeck.cards : []),
        [activeDeck, cardsToStudy]);

    const currentCard = useMemo(() => {
        if (!studyCards || studyCards.length === 0) return null;
        if (currentIndex >= studyCards.length) return studyCards[0]; // fallback
        return studyCards[currentIndex];
    }, [studyCards, currentIndex]);

    // Actions
    const goToNextCard = useCallback(() => {
        if (!studyCards || studyCards.length === 0) return;

        setCurrentIndex(prev => {
            // Sequential navigation
            const next = prev + 1;
            // If we exceed bounds, we wrap to 0 (default behavior) 
            // OR we let it go to length so the consumer knows we finished.
            // Let's wrap for safety in the hook, but App.jsx should intercept before this if it wants to restart.
            // Actually, for "Study", wrapping is typical if we don't have rounds.
            return next % studyCards.length;
        });
        setHasGradedCurrent(false);
        setAnswerMood("neutral");
    }, [studyCards]);

    const handleGrade = useCallback((quality) => {
        if (!currentCard || hasGradedCurrent) return;

        // 1. Calculate new stats
        const updatedCard = updateCardWithQuality(currentCard, quality);

        // 2. Update Deck via callback
        updateCardInDeck(activeDeckId, currentCard.id, () => updatedCard);

        // 3. Update Session State
        setStudiedToday(prev => prev + 1);
        setHasGradedCurrent(true);

        // 4. Set Mood
        if (quality >= 4) setAnswerMood("success");
        else if (quality <= 2) setAnswerMood("failure");
        else setAnswerMood("partial");

    }, [currentCard, hasGradedCurrent, activeDeckId, updateCardInDeck]);

    return {
        currentIndex,
        setCurrentIndex,
        studiedToday,
        hasGradedCurrent,
        setHasGradedCurrent,
        answerMood,
        setAnswerMood,
        currentCard,
        studyCards,
        handleGrade,
        goToNextCard,
        lastStudyDate,
        studyJournal
    };
}
