import baseDeckText from "../config/baseDeck.txt?raw";
import { parseBulkMixedQuestions } from "./importUtils";

const STORAGE_KEY = "flashcards-memorizacion-state";
const PROCESS_STORAGE_KEY = "flashcards-process-progress";
const NETWORKS_STORAGE_KEY = "flashcards-networks";

const initialCards = [
    {
        id: "c1",
        front: "Definición de arrendamiento (art. 1915 CC chileno).",
        back:
            "El arrendamiento es un contrato en que las dos partes se obligan recíprocamente, " +
            "la una a conceder el goce de una cosa, obra o servicio, y la otra a pagar por este goce, obra o servicio un precio determinado.",
        note: "",
        clozeBack:
            "El arrendamiento es un contrato en que las dos partes se obligan {recíprocamente}, " +
            "la una a {conceder el goce de una cosa, obra o servicio}, y la otra a {pagar un precio determinado}.",
        tags: ["arrendamiento", "definición"],
        nextReview: new Date().toISOString(),
        easeFactor: 2.5,
        intervalDays: 0,
        repetitions: 0,
        totalAttempts: 0,
        totalScoreAccum: 0,
        bestScore: 0,
        perfectDays: [],
        animalId: "arc-de-triomphe",
        colorProgress: 0,
        colorProgressToday: 0,
        colorProgressDate: null,
        wordStats: {},
    },
    {
        id: "c2",
        front:
            "Elementos esenciales de un contrato bilateral con condiciones resolutorias tácitas.",
        back:
            "En todo contrato bilateral se entiende incorporada de pleno derecho la condición resolutoria tácita, que permite al acreedor resolver el contrato por incumplimiento grave de la contraparte.",
        clozeBack:
            "En todo contrato {bilateral} se entiende {incorporada de pleno derecho} la condición {resolutoria tácita}, " +
            "que permite al acreedor {resolver el contrato} por {incumplimiento grave} de la contraparte.",
        tags: ["condición resolutoria tácita"],
        nextReview: new Date().toISOString(),
        easeFactor: 2.5,
        intervalDays: 0,
        repetitions: 0,
        totalAttempts: 0,
        totalScoreAccum: 0,
        bestScore: 0,
        perfectDays: [],
        animalId: "big-ben",
        colorProgress: 0,
        colorProgressToday: 0,
        colorProgressDate: null,
        wordStats: {},
    },
    {
        id: "c3",
        front: "¿Qué caracteriza a las obligaciones recíprocas en un contrato bilateral?",
        back:
            "En las obligaciones recíprocas cada parte es a la vez acreedora y deudora, y el cumplimiento de una está condicionado al cumplimiento de la otra.",
        note: "",
        clozeBack: null,
        tags: ["obligaciones recíprocas"],
        nextReview: new Date().toISOString(),
        easeFactor: 2.5,
        intervalDays: 0,
        repetitions: 0,
        totalAttempts: 0,
        totalScoreAccum: 0,
        bestScore: 0,
        perfectDays: [],
        animalId: "taj-mahal",
        colorProgress: 0,
        colorProgressToday: 0,
        colorProgressDate: null,
        wordStats: {},
    },
];

export function createInitialDecks() {
    const safeText =
        typeof baseDeckText === "string" && baseDeckText.trim().length > 0
            ? baseDeckText
            : "";

    const { cards: mixedCards } = parseBulkMixedQuestions(safeText);

    const cards =
        Array.isArray(mixedCards) && mixedCards.length > 0
            ? mixedCards
            : Array.isArray(initialCards)
                ? initialCards
                : [];

    const normalizedCards = (Array.isArray(cards) ? cards : []).map((card) => ({
        ...card,
        coverImage: card.coverImage || "",
    }));

    return [
        {
            id: "civil-arrendamiento",
            name: "Mazo Civil Base",
            kind: "normal",
            cards: normalizedCards,
        },
    ];
}

export function getInitialStateFromStorage() {
    if (typeof window === "undefined") return {};
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);

        // Load separate stores if needed
        const rawProcesses = window.localStorage.getItem(PROCESS_STORAGE_KEY);
        const rawNetworks = window.localStorage.getItem(NETWORKS_STORAGE_KEY);

        let result = {};
        if (raw) {
            const parsed = JSON.parse(raw);
            // 1. Decks
            if (parsed.decks && Array.isArray(parsed.decks) && parsed.decks.length > 0) {
                const normalizedDecks = parsed.decks
                    .filter(Boolean)
                    .map((deck) => {
                        const kind = deck.kind === "list" ? "list" : "normal";
                        return { ...deck, kind, cards: Array.isArray(deck.cards) ? deck.cards : [] };
                    });
                result.decks = normalizedDecks;
            }

            if (typeof parsed.activeDeckId === "string") result.activeDeckId = parsed.activeDeckId;
            if (typeof parsed.currentIndex === "number") result.currentIndex = parsed.currentIndex;
            if (typeof parsed.studiedToday === "number") result.studiedToday = parsed.studiedToday;
            if (typeof parsed.view === "string") result.view = parsed.view;
            if (typeof parsed.autoCloseCorrectionPopup === "boolean") result.autoCloseCorrectionPopup = parsed.autoCloseCorrectionPopup;

            // Journal Data
            if (typeof parsed.lastStudyDate === "string") result.lastStudyDate = parsed.lastStudyDate;
            if (Array.isArray(parsed.studyJournal)) result.studyJournal = parsed.studyJournal;
        }

        // 2. Processes (Separate Key or Legacy)
        if (rawProcesses) {
            result.processProgress = JSON.parse(rawProcesses);
        }

        // 3. Networks (Separate Key or Legacy inside main state)
        if (rawNetworks) {
            const networks = JSON.parse(rawNetworks);
            if (Array.isArray(networks)) {
                result.networks = networks.filter(n => n && typeof n.id === "string");
            }
        } else if (result.networks) {
            // Fallback if inside main blob
        }

        return result;
    } catch (error) {
        console.error("Error loading saved progress in lazy init:", error);
        return {};
    }
}

export function saveStateToStorage(state) {
    try {
        const payload = {
            decks: state.decks,
            activeDeckId: state.activeDeckId,
            currentIndex: state.currentIndex,
            studiedToday: state.studiedToday,
            view: state.view,
            autoCloseCorrectionPopup: state.autoCloseCorrectionPopup,
            lastStudyDate: state.lastStudyDate,
            studyJournal: state.studyJournal,
            // Networks stored separately usually, but legacy might have it here
        };
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (error) {
        console.error("Error saving progress:", error);
    }
}

export function saveProcessProgress(progress) {
    if (typeof window !== "undefined") {
        window.localStorage.setItem(PROCESS_STORAGE_KEY, JSON.stringify(progress));
    }
}

export function saveNetworks(networks) {
    if (typeof window !== "undefined") {
        window.localStorage.setItem(NETWORKS_STORAGE_KEY, JSON.stringify(networks));
    }
}
