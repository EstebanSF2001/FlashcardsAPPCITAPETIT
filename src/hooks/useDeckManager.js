import { useState, useCallback } from "react";
import { createInitialDecks } from "../utils/storage";

export function useDeckManager(initialDecks, initialActiveId) {
    // If no initial decks, create defaults
    const [decks, setDecks] = useState(() => {
        if (Array.isArray(initialDecks) && initialDecks.length > 0) return initialDecks;
        return createInitialDecks();
    });

    const [activeDeckId, setActiveDeckId] = useState(() => initialActiveId || (decks[0]?.id));

    // CRUD Handlers
    const handleDeleteDeck = useCallback((deckId) => {
        if (!confirm("¿Seguro que quieres eliminar este mazo? Se perderán todas sus tarjetas.")) return;
        setDecks(prev => {
            const newDecks = prev.filter(d => d.id !== deckId);
            return newDecks;
        });
        // If we deleted the active deck, switch to another
        if (activeDeckId === deckId) {
            // We need to access the NEW decks state to decide next active.
            // But inside setState updater we can't side-effect setActive.
            // So we do it outside or use effect. 
            // Better: Calculate active deck update here.
            setDecks(prev => {
                const newDecks = prev.filter(d => d.id !== deckId);
                if (activeDeckId === deckId) {
                    setActiveDeckId(newDecks.length > 0 ? newDecks[0].id : null);
                }
                return newDecks;
            });
        }
    }, [activeDeckId]);

    const handleCreateDeckFromBinder = useCallback((binderDeckName, binderDeckIsList, onSuccess) => {
        const name = (binderDeckName || "").trim();
        const isList = !!binderDeckIsList;
        if (!name) return "El nombre del mazo es obligatorio.";

        const newDeckId = `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now()}`;
        const newDeck = {
            id: newDeckId,
            name,
            kind: isList ? "list" : "normal",
            cards: [],
        };

        setDecks(prev => [...prev, newDeck]);
        setActiveDeckId(newDeckId);
        if (onSuccess) onSuccess();
        return null; // No error
    }, []);

    const updateCardInDeck = useCallback((deckId, cardId, updateFn) => {
        setDecks(prevDecks => prevDecks.map(d => {
            if (d.id !== deckId) return d;
            return {
                ...d,
                cards: d.cards.map(c => c.id === cardId ? updateFn(c) : c)
            };
        }));
    }, []);

    // Helper for "active deck object"
    const activeDeck = decks.find(d => d.id === activeDeckId) || null;

    return {
        decks,
        setDecks,
        activeDeckId,
        setActiveDeckId,
        activeDeck,
        handleDeleteDeck,
        handleCreateDeckFromBinder,
        updateCardInDeck
    };
}
