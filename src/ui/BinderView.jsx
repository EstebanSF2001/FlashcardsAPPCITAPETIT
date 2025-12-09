import React, { useEffect, useMemo, useState, memo, useCallback } from "react";
import {
    colors,
    layoutStyles,
    buttonStyles,
} from "./theme";
import { chunkCards } from "../utils/cardUtils";
import { getModeLabel } from "../config/studyModes";
import BinderCard from "./BinderCard";
import { getLabelConfig, CARD_LABELS } from "../config/cardLabels";
import { exportDeckToText } from "../utils/exportUtils";
import { Copy, Check } from "lucide-react";

const binderTabColors = [
    "#60a5fa",
    "#34d399",
    "#fbbf24",
    "#f472b6",
    "#a78bfa",
    "#38bdf8",
    "#fb923c",
];

const getNumberFromFront = (text) => {
    if (!text) return Number.MAX_SAFE_INTEGER;
    const match = text.match(/^(\d+)[.\-)]/);
    return match ? parseInt(match[1], 10) : Number.MAX_SAFE_INTEGER;
};

const sortCardsForBinder = (cards) => {
    if (!Array.isArray(cards)) return [];
    return [...cards].sort((a, b) => {
        // 1. AGRUPACIÓN POR SUBMAZO
        const hasSubA = Boolean(a.subdeckId);
        const hasSubB = Boolean(b.subdeckId);

        // REGLA DE ORO: Si tiene submazo va antes que el que no tiene
        if (hasSubA && !hasSubB) return -1; // A primero
        if (!hasSubA && hasSubB) return 1;  // B primero

        // Si ambos tienen submazo, los agrupamos alfabéticamente por su ID
        if (hasSubA && hasSubB) {
            if (a.subdeckId !== b.subdeckId) {
                return a.subdeckId.localeCompare(b.subdeckId);
            }
        }

        // 2. AGRUPACIÓN POR ETIQUETA (Dentro del mismo submazo o si ninguno tiene)
        const hasLabelA = Boolean(a.labelType);
        const hasLabelB = Boolean(b.labelType);

        // REGLA DE ORO: Si tiene etiqueta va antes que la que no tiene
        if (hasLabelA && !hasLabelB) return -1;
        if (!hasLabelA && hasLabelB) return 1;

        if (hasLabelA && hasLabelB) {
            if (a.labelType !== b.labelType) {
                return a.labelType.localeCompare(b.labelType);
            }
        }

        // 3. ORDEN NUMÉRICO / CRONOLÓGICO (Lógica existente)
        const numA = getNumberFromFront(a.front);
        const numB = getNumberFromFront(b.front);

        if (numA !== Number.MAX_SAFE_INTEGER && numB !== Number.MAX_SAFE_INTEGER) {
            return numA - numB;
        }
        if (numA !== Number.MAX_SAFE_INTEGER) return -1;
        if (numB !== Number.MAX_SAFE_INTEGER) return 1;

        // Fallback: Cronológico
        return String(a.id).localeCompare(String(b.id));
    });
};

const BinderGridItem = memo(function BinderGridItem({
    card,
    subdecks,
    isMobile,
    isCurrentCard,
    isAssigning,
    assignSubdeckId,
    isSelected,
    draggedCardId,
    isBulkTagging,
    isBulkSelected,
    handleToggleBulkLabelSelection,
    handleCardDragStart,
    handleCardDragEnd,
    handleCardClick
}) {
    const handleToggle = useCallback(() => handleToggleBulkLabelSelection(card.id), [card.id, handleToggleBulkLabelSelection]);
    const handleDragStart = useCallback((e) => handleCardDragStart(card.id, e), [card.id, handleCardDragStart]);
    const handleClick = useCallback(() =>
        isBulkTagging
            ? handleToggleBulkLabelSelection(card.id)
            : handleCardClick(card, isAssigning, assignSubdeckId, subdecks),
        [isBulkTagging, card.id, handleToggleBulkLabelSelection, handleCardClick, isAssigning, assignSubdeckId, subdecks, card]);

    return (
        <BinderCard
            card={card}
            subdecks={subdecks}
            isMobile={isMobile}
            isCurrent={isCurrentCard}
            selectionMode={isAssigning}
            selectedForSubdeck={isSelected}
            draggable
            isDragging={draggedCardId === card.id}
            bulkTagMode={isBulkTagging}
            bulkSelected={isBulkSelected}
            onToggleBulkSelect={handleToggle}
            onDragStart={handleDragStart}
            onDragEnd={handleCardDragEnd}
            onClick={handleClick}
        />
    );
}, (prev, next) => {
    return (
        prev.card === next.card &&
        prev.isCurrentCard === next.isCurrentCard &&
        prev.isAssigning === next.isAssigning &&
        prev.assignSubdeckId === next.assignSubdeckId && // Check primitives
        prev.isSelected === next.isSelected &&
        prev.draggedCardId === next.draggedCardId &&
        prev.isBulkTagging === next.isBulkTagging &&
        prev.isBulkSelected === next.isBulkSelected &&
        prev.isMobile === next.isMobile &&
        // Include handlers in comparison to prevent stale closures
        // even though they should be stable if parent memoizes correctly.
        prev.handleToggleBulkLabelSelection === next.handleToggleBulkLabelSelection &&
        prev.handleCardDragStart === next.handleCardDragStart &&
        prev.handleCardDragEnd === next.handleCardDragEnd &&
        prev.handleCardClick === next.handleCardClick &&
        // subdecks array reference might change but content rarely does in high freq.
        // shallow check is usually enough if subdeck objects are stable-ish,
        // but strict equality on the array is best if the parent memoizes it.
        // We will assume parent passes stable subdecks or accepts re-render on subdeck change.
        prev.subdecks === next.subdecks
    );
});

const BinderGrid = memo(function BinderGrid({
    isMobile,
    handleCardClick,
    isAssigning,
    assignSubdeckId,
    draggedCardId,
    handleCardDragStart,
    handleCardDragEnd,
    pageCards,
    subdecks,
    currentCard,
    bulkLabelMode,
    bulkLabelType,
    handleToggleBulkLabelSelection,
    isBulkTagging,
    selectedCardIds,
    bulkLabelSelection,
}) {
    return (
        <div
            style={{
                display: "grid",
                gridTemplateColumns: isMobile
                    ? "repeat(3, minmax(0, 1fr))"
                    : "repeat(auto-fill, minmax(120px, 1fr))",
                gap: isMobile ? "0.6rem" : "0.75rem",
                // PERF: Browser-native virtualization
                contentVisibility: "auto",
                containIntrinsicSize: "300px",
            }}
        >
            {pageCards.map((card) => {
                const isCurrentCard = currentCard && card.id === currentCard.id;
                const isBulkTagging = bulkLabelMode && !!bulkLabelType;
                const isAssigning = !isBulkTagging && !!assignSubdeckId;
                const isSelected = isAssigning && card.subdeckId === assignSubdeckId;
                const isBulkSelected = bulkLabelSelection.includes(card.id);

                return (
                    <BinderGridItem
                        key={card.id}
                        card={card}
                        subdecks={subdecks}
                        isMobile={isMobile}
                        isCurrentCard={isCurrentCard}
                        isAssigning={isAssigning}
                        assignSubdeckId={assignSubdeckId}
                        isSelected={isSelected}
                        draggedCardId={draggedCardId}
                        isBulkTagging={isBulkTagging}
                        isBulkSelected={isBulkSelected}
                        handleToggleBulkLabelSelection={handleToggleBulkLabelSelection}
                        handleCardDragStart={handleCardDragStart}
                        handleCardDragEnd={handleCardDragEnd}
                        handleCardClick={handleCardClick}
                    />
                );
            })}
        </div>
    );
});

const BinderDeckTab = memo(function BinderDeckTab({
    deck,
    isActive,
    color,
    isHoveringCard,
    isHoveringDeck,
    handleDeckDragStart,
    handleDeckDragEnd,
    handleSelectBinderDeck,
    handleDeckDragOver,
    handleDeckDrop,
    setDragHoverDeckId,
    setDeckDropHoverId,
}) {
    const handleClick = useCallback(() => handleSelectBinderDeck(deck.id), [deck.id, handleSelectBinderDeck]);
    const handleDragStart = useCallback((e) => handleDeckDragStart(deck.id, e), [deck.id, handleDeckDragStart]);
    const handleDragEnter = useCallback((e) => handleDeckDragOver(deck.id, e), [deck.id, handleDeckDragOver]);
    const handleDragOver = useCallback((e) => handleDeckDragOver(deck.id, e), [deck.id, handleDeckDragOver]);
    const handleDrop = useCallback((e) => handleDeckDrop(deck.id, e), [deck.id, handleDeckDrop]);
    const handleDragLeave = useCallback(() => {
        setDragHoverDeckId("");
        setDeckDropHoverId("");
    }, [setDragHoverDeckId, setDeckDropHoverId]);

    return (
        <button
            type="button"
            draggable
            onDragStart={handleDragStart}
            onDragEnd={handleDeckDragEnd}
            onClick={handleClick}
            onDragEnter={handleDragEnter}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            style={{
                border: isActive
                    ? `2px solid ${colors.border}`
                    : isHoveringDeck
                        ? `2px solid ${colors.primary}`
                        : isHoveringCard
                            ? `2px dashed ${colors.primary}`
                            : "1px solid rgba(15,23,42,0.1)",
                background: `linear-gradient(135deg, ${color}, ${color}dd)`,
                color: "#0b1021",
                padding: "0.55rem 0.9rem 0.45rem",
                borderTopLeftRadius: "12px",
                borderTopRightRadius: "12px",
                borderBottomLeftRadius: "4px",
                borderBottomRightRadius: "4px",
                boxShadow: isActive
                    ? "0 10px 18px rgba(0,0,0,0.18)"
                    : (isHoveringDeck || isHoveringCard)
                        ? `0 0 0 4px ${colors.primary}44`
                        : "0 6px 12px rgba(0,0,0,0.12)",
                transform: isActive ? "translateY(0)" : "translateY(4px)",
                transition: "transform 0.15s ease, box-shadow 0.15s ease, border-color 0.12s ease",
                cursor: isActive ? "default" : "pointer",
                fontWeight: 800,
                fontSize: "0.9rem",
                minWidth: "130px",
                textAlign: "center",
            }}
            title="Soltar aquí para mover la carta a este mazo"
        >
            <div style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {deck.name}
            </div>
            <div style={{ fontSize: "0.75rem", opacity: 0.85 }}>
                {(deck.cards || []).length} cartas
            </div>
        </button>
    );
});

function BinderView({
    activeDeck,
    decks,
    activeDeckId,
    handleSelectBinderDeck,
    handleCreateSubdeck,
    handleOpenCreateCardForDeck,
    handleToggleCardSubdeck,
    handleDeleteDeck,
    handleDeleteSubdeck,
    handleMoveCardToDeck,
    handleMergeDecks,
    handleDeleteCardFromDeck,
    draggedCardId,
    draggedFromDeckId,
    setDraggedCardId,
    setDraggedFromDeckId,
    binderPage,
    studiedToday,
    dueCount,
    effectiveMode,
    isMobile,
    currentCard,
    openBinderPreview,
    seenCardIds,
    cardQualities,
    goToNextCard,
    setBinderDeckError,
    setBinderDeckMessage,
    setShowBinderCreateDeck,
    onBulkLabelCards,
    onPageChange,
}) {
    const cards = activeDeck ? activeDeck.cards : [];
    const subdecks = activeDeck?.subdecks || [];
    const [newSubdeckName, setNewSubdeckName] = useState("");
    const [newSubdeckColor, setNewSubdeckColor] = useState(binderTabColors[0]);
    const [assignSubdeckId, setAssignSubdeckId] = useState("");
    const [bulkLabelMode, setBulkLabelMode] = useState(false);
    const [bulkLabelType, setBulkLabelType] = useState("");
    const [bulkLabelSelection, setBulkLabelSelection] = useState([]);
    // DRAG: control de arrastre de cartas
    const [dragHoverDeckId, setDragHoverDeckId] = useState("");
    const [hoveringTrash, setHoveringTrash] = useState(false);
    // DRAG: arrastre de mazos para fusión
    const [draggedDeckId, setDraggedDeckId] = useState("");
    const [deckDropHoverId, setDeckDropHoverId] = useState("");

    const [hasCopied, setHasCopied] = useState(false);

    const handleCopyDeck = useCallback(async () => {
        if (!activeDeck || !activeDeck.cards || activeDeck.cards.length === 0) return;
        // Use sortedCards if available, or just activeDeck.cards
        // sortedCards is defined below this insertion point in original file?
        // Wait, sortedCards is defined at line 329 in original file. 
        // I should insert AFTER sortedCards definition or use decks directly.
        // Let's rely on 'cards' variable defined at top of component.
        // Or better, insert this AFTER sortedCards definition.

        try {
            const text = exportDeckToText(activeDeck);
            await navigator.clipboard.writeText(text);
            setHasCopied(true);
            setTimeout(() => setHasCopied(false), 2000);
        } catch (err) {
            console.error("Failed to copy deck:", err);
            alert("Error al copiar al portapapeles");
        }
    }, [activeDeck]);

    const sortedCards = useMemo(() => sortCardsForBinder(cards), [cards]);
    const binderPages = useMemo(() => chunkCards(sortedCards, 36), [sortedCards]);

    // Safety check: default to page 0 if binderPage is invalid
    const safePage = (typeof binderPage === 'number' && !isNaN(binderPage)) ? binderPage : 0;
    const pageIndex = Math.min(safePage, Math.max(binderPages.length - 1, 0));
    const pageCards = binderPages[pageIndex] || [];
    const availableLabelTypes = useMemo(() => {
        const set = new Set(CARD_LABELS.map((l) => l.id)); // incluir etiquetas conocidas aunque no estén en cartas
        (decks || []).forEach((deck) => {
            const cardsInDeck = Array.isArray(deck.cards) ? deck.cards : [];
            cardsInDeck.forEach((card) => {
                if (card?.labelType) {
                    set.add(card.labelType);
                }
            });
        });
        return Array.from(set).sort();
    }, [decks]);

    useEffect(() => {
        const nextColor = binderTabColors[subdecks.length % binderTabColors.length] || binderTabColors[0];
        setNewSubdeckColor(nextColor);
    }, [subdecks.length]);

    const isDraggingCard = Boolean(draggedCardId);
    const isDraggingDeck = Boolean(draggedDeckId);

    // DRAG: helpers para arrastrar cartas y soltar en mazos o basurero
    const resetHoverTargets = () => {
        setDragHoverDeckId("");
        setHoveringTrash(false);
        setDeckDropHoverId("");
    };

    const handleCardDragStart = useCallback((cardId, event) => {
        if (!cardId || !activeDeckId) return;
        if (event?.dataTransfer) {
            event.dataTransfer.effectAllowed = "move";
            event.dataTransfer.setData("text/plain", String(cardId));
        }
        setDraggedCardId?.(cardId);
        setDraggedFromDeckId?.(activeDeckId);
    }, [activeDeckId, setDraggedCardId, setDraggedFromDeckId]);

    const handleCardDragEnd = useCallback(() => {
        resetHoverTargets();
        setDraggedCardId?.(null);
        setDraggedFromDeckId?.(null);
    }, []);

    const handleDeckDragOver = useCallback((deckId, event) => {
        if (!deckId) return;
        // Si arrastramos carta, permitir drop de carta
        if (isDraggingCard) {
            event.preventDefault();
            if (event.dataTransfer) {
                event.dataTransfer.dropEffect = "move";
            }
            setDragHoverDeckId(deckId);
        }
        // Si arrastramos mazo, permitir hover para fusión
        if (isDraggingDeck && deckId !== draggedDeckId) {
            event.preventDefault();
            setDeckDropHoverId(deckId);
        }
    }, [isDraggingCard, isDraggingDeck, draggedDeckId]);

    const handleDeckDrop = useCallback((deckId, event) => {
        event.preventDefault();
        // DROP: mover carta a mazo
        if (isDraggingCard && draggedCardId && draggedFromDeckId) {
            handleMoveCardToDeck?.(draggedCardId, draggedFromDeckId, deckId);
        }
        // DROP: fusionar mazos
        if (isDraggingDeck && draggedDeckId && deckId !== draggedDeckId) {
            const source = decks.find((d) => d.id === draggedDeckId);
            const target = decks.find((d) => d.id === deckId);
            const sourceName = source?.name || "este mazo";
            const targetName = target?.name || "este mazo";
            const confirmMsg = `¿Quieres fusionar el mazo "${sourceName}" dentro del mazo "${targetName}"?\nTodas las cartas del mazo origen pasarán al mazo destino y el mazo origen dejará de existir.`;
            // Note: confirm might block rendering but it's UI
            const shouldMerge = window.confirm(confirmMsg);
            if (shouldMerge) {
                handleMergeDecks?.(draggedDeckId, deckId);
            }
        }
        resetHoverTargets();
        setDraggedDeckId("");
    }, [isDraggingCard, draggedCardId, draggedFromDeckId, handleMoveCardToDeck, isDraggingDeck, draggedDeckId, decks, handleMergeDecks]);

    const handleDeckDragStart = useCallback((deckId, event) => {
        if (!deckId) return;
        if (event?.dataTransfer) {
            event.dataTransfer.effectAllowed = "move";
            event.dataTransfer.setData("application/deck-id", String(deckId));
        }
        setDraggedDeckId(deckId);
    }, []);

    const handleDeckDragEnd = useCallback(() => {
        setDraggedDeckId("");
        setDeckDropHoverId("");
    }, []);

    const handleBinderCardClick = useCallback(
        (card, isAssigning, subdeckId, deckSubdecks) => {
            if (!card) return;
            if (isAssigning) {
                handleToggleCardSubdeck?.(card.id, subdeckId);
            } else {
                openBinderPreview({ ...card, deckSubdecks });
            }
        },
        [handleToggleCardSubdeck, openBinderPreview]
    );

    // === Etiquetado masivo de cartas ===
    const handleStartBulkLabelMode = () => {
        if (!activeDeck) return;
        // al entrar, desactivamos asignación de submazo para no mezclar modos
        setAssignSubdeckId("");
        const firstLabel = bulkLabelType || availableLabelTypes[0] || "";
        setBulkLabelMode(true);
        setBulkLabelType(firstLabel);
        setBulkLabelSelection([]);
    };

    const handleCancelBulkLabelMode = () => {
        setBulkLabelMode(false);
        setBulkLabelType("");
        setBulkLabelSelection([]);
    };

    const handleToggleBulkLabelSelection = useCallback((cardId) => {
        setBulkLabelSelection((prev) =>
            prev.includes(cardId) ? prev.filter((id) => id !== cardId) : [...prev, cardId]
        );
    }, []);

    const handleApplyBulkLabel = () => {
        if (!bulkLabelMode || !bulkLabelType || bulkLabelSelection.length === 0) {
            setBulkLabelMode(false);
            setBulkLabelType("");
            setBulkLabelSelection([]);
            return;
        }

        onBulkLabelCards?.(activeDeck.id, bulkLabelSelection, bulkLabelType);

        setBulkLabelMode(false);
        setBulkLabelType("");
        setBulkLabelSelection([]);
    };

    // TRASH: confirma y borra carta al soltar sobre el basurero
    const handleTrashDrop = useCallback((event) => {
        event.preventDefault();
        if (!draggedCardId || !draggedFromDeckId) return;
        const shouldDelete = window.confirm("¿Seguro que quieres eliminar esta carta? Esta acción no se puede deshacer.");
        if (shouldDelete) {
            handleDeleteCardFromDeck?.(draggedCardId, draggedFromDeckId);
        }
        resetHoverTargets();
    }, [draggedCardId, draggedFromDeckId, handleDeleteCardFromDeck]);

    return (
        <section style={layoutStyles.studyCard}>
            <div style={layoutStyles.sectionTitle}>Card Binder del mazo</div>

            <h2
                style={{
                    margin: 0,
                    marginBottom: "0.5rem",
                    fontSize: "1.4rem",
                    color: colors.text,
                }}
            >
                {activeDeck ? activeDeck.name : "Sin mazo"}
            </h2>

            <div
                style={{
                    display: "flex",
                    justifyContent: "flex-end",
                    marginBottom: "0.35rem",
                    alignItems: "center",
                    gap: "0.5rem",
                    flexWrap: "wrap",
                }}
            >
                <div style={{ display: "flex", gap: "0.35rem" }}>
                    <button
                        type="button"
                        style={{ ...buttonStyles.base, ...buttonStyles.primary, padding: "0.55rem 0.9rem", fontWeight: 800 }}
                        onClick={() => {
                            setBinderDeckError("");
                            setBinderDeckMessage("");
                            setShowBinderCreateDeck(true);
                        }}
                    >
                        Crear mazo
                    </button>
                    {activeDeck && (
                        <>
                            <button
                                type="button"
                                style={{ ...buttonStyles.base, ...buttonStyles.secondary, padding: "0.55rem 0.9rem", display: "flex", alignItems: "center", gap: "0.4rem" }}
                                onClick={handleCopyDeck}
                                title="Copiar lista de cartas al portapapeles (Formato Rico)"
                            >
                                {hasCopied ? <Check size={16} color="#16a34a" /> : <Copy size={16} />}
                                {hasCopied ? "Copiado" : "Copiar Lista"}
                            </button>
                            <button
                                type="button"
                                style={{ ...buttonStyles.base, ...buttonStyles.secondary, padding: "0.55rem 0.9rem" }}
                                onClick={() => handleDeleteDeck?.()}
                                title="Eliminar este mazo"
                            >
                                Eliminar mazo
                            </button>
                        </>
                    )}
                </div>
            </div>

            {activeDeck && (
                <div
                    style={{
                        border: `1px solid ${colors.border}`,
                        borderRadius: "12px",
                        padding: "0.75rem 0.9rem",
                        marginBottom: "0.75rem",
                        background: "linear-gradient(135deg, rgba(255,255,255,0.95), rgba(241,245,249,0.95))",
                        display: "flex",
                        flexDirection: "column",
                        gap: "0.45rem",
                    }}
                >
                    <div style={{ fontSize: "0.8rem", letterSpacing: "0.08em", textTransform: "uppercase", color: colors.textLight, fontWeight: 700 }}>
                        Submazos
                    </div>
                    {subdecks.length === 0 ? (
                        <div style={{ color: colors.muted, fontSize: "0.9rem" }}>Aún no hay submazos. Crea uno para agrupar cartas.</div>
                    ) : (
                        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                            {subdecks.map((sd) => (
                                <div
                                    key={sd.id}
                                    style={{
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: "0.35rem",
                                        padding: "0.35rem 0.6rem",
                                        borderRadius: "999px",
                                        border: `2px solid ${sd.color || colors.border}`,
                                        backgroundColor: assignSubdeckId === sd.id ? sd.color + "22" : "rgba(255,255,255,0.9)",
                                        color: colors.text,
                                        fontWeight: 700,
                                        cursor: "pointer",
                                        boxShadow: assignSubdeckId === sd.id ? `0 0 0 4px ${(sd.color || colors.primary)}33` : "none",
                                    }}
                                >
                                    <span
                                        onClick={() => setAssignSubdeckId((prev) => (prev === sd.id ? "" : sd.id))}
                                        style={{
                                            display: "inline-flex",
                                            alignItems: "center",
                                            gap: "0.35rem",
                                        }}
                                    >
                                        <span
                                            style={{
                                                width: "10px",
                                                height: "10px",
                                                borderRadius: "999px",
                                                backgroundColor: sd.color || "#94a3b8",
                                                boxShadow: `0 0 0 3px ${sd.color || "#cbd5e1"}33`,
                                            }}
                                        />
                                        {sd.name}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => handleDeleteSubdeck?.(activeDeck.id, sd.id)}
                                        style={{
                                            background: "transparent",
                                            border: "none",
                                            color: "#b91c1c",
                                            fontWeight: 900,
                                            cursor: "pointer",
                                            padding: "0 4px",
                                        }}
                                        title="Eliminar submazo"
                                    >
                                        ×
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                    <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
                        <input
                            value={newSubdeckName}
                            onChange={(e) => setNewSubdeckName(e.target.value)}
                            placeholder="Nombre del submazo"
                            style={{
                                flex: "1 1 180px",
                                padding: "0.5rem 0.65rem",
                                borderRadius: "10px",
                                border: `1px solid ${colors.border}`,
                            }}
                        />
                        <select
                            value={newSubdeckColor}
                            onChange={(e) => setNewSubdeckColor(e.target.value)}
                            style={{ padding: "0.5rem", borderRadius: "10px", border: `1px solid ${colors.border}` }}
                        >
                            {binderTabColors.map((c) => (
                                <option key={c} value={c}>
                                    {c}
                                </option>
                            ))}
                        </select>
                        <button
                            type="button"
                            style={{ ...buttonStyles.base, ...buttonStyles.primary, padding: "0.5rem 0.9rem" }}
                            onClick={() => {
                                handleCreateSubdeck?.(activeDeck.id, newSubdeckName, newSubdeckColor);
                                setNewSubdeckName("");
                                setAssignSubdeckId("");
                                const nextColor = binderTabColors[(subdecks.length + 1) % binderTabColors.length] || binderTabColors[0];
                                setNewSubdeckColor(nextColor);
                            }}
                        >
                            Crear submazo
                        </button>
                        {assignSubdeckId && (
                            <button
                                type="button"
                                style={{ ...buttonStyles.base, ...buttonStyles.secondary, padding: "0.45rem 0.8rem" }}
                                onClick={() => setAssignSubdeckId("")}
                            >
                                Salir de asignación
                            </button>
                        )}
                    </div>
                </div>
            )}

            <div
                style={{
                    display: "flex",
                    gap: "0.4rem",
                    flexWrap: "wrap",
                    marginBottom: "0.6rem",
                    alignItems: "flex-end",
                }}
            >
                {decks.map((deck, idx) => {
                    const isActive = deck.id === activeDeckId;
                    const color = binderTabColors[idx % binderTabColors.length];
                    const isHoveringCard = dragHoverDeckId === deck.id;
                    const isHoveringDeck = deckDropHoverId === deck.id;
                    return (
                        <BinderDeckTab
                            key={deck.id}
                            deck={deck}
                            isActive={isActive}
                            color={color}
                            isHoveringCard={isHoveringCard}
                            isHoveringDeck={isHoveringDeck}
                            handleDeckDragStart={handleDeckDragStart}
                            handleDeckDragEnd={handleDeckDragEnd}
                            handleSelectBinderDeck={handleSelectBinderDeck}
                            handleDeckDragOver={handleDeckDragOver}
                            handleDeckDrop={handleDeckDrop}
                            setDragHoverDeckId={setDragHoverDeckId}
                            setDeckDropHoverId={setDeckDropHoverId}
                        />
                    );
                })}
            </div>

            <p style={{ color: colors.muted, marginBottom: "1rem", fontSize: "0.95rem" }}>
                Cada carta se colorea según tu precisión histórica. Las cartas plateadas y
                doradas representan definiciones perfectas repetidas en días distintos.
            </p>

            {(!activeDeck || activeDeck.cards.length === 0) && (
                <div
                    style={{
                        background: "radial-gradient(circle at top left, rgba(59,130,246,0.15), transparent 45%), #030712",
                        borderRadius: "18px",
                        padding: "1.25rem",
                        boxShadow: "inset 0 0 60px rgba(0,0,0,0.8), 0 30px 60px rgba(0,0,0,0.8)",
                        border: "1px solid rgba(148,163,184,0.2)",
                        marginBottom: "1rem",
                        position: "relative",
                        minHeight: "220px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#e5e7eb",
                        fontWeight: 700,
                        fontSize: "1rem",
                        textAlign: "center",
                    }}
                >
                    <span>Este mazo aún no tiene cartas.</span>
                    <button
                        type="button"
                        onClick={() => handleOpenCreateCardForDeck(activeDeck?.id)}
                        style={{
                            position: "absolute",
                            right: "1rem",
                            bottom: "0.85rem",
                            background: "rgba(255,255,255,0.92)",
                            color: "#0b1021",
                            border: "1px solid rgba(15,23,42,0.15)",
                            borderRadius: "999px",
                            padding: "0.45rem 0.95rem",
                            fontSize: "0.85rem",
                            fontWeight: 800,
                            boxShadow: "0 10px 20px rgba(0,0,0,0.2)",
                            transition: "transform 0.12s ease",
                        }}
                        onMouseEnter={(e) => {
                            e.currentTarget.style.transform = "translateY(-2px)";
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.transform = "translateY(0)";
                        }}
                    >
                        Crear carta
                    </button>
                </div>
            )}

            {activeDeck && activeDeck.cards.length > 0 && (
                <>
                    <div
                        style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))",
                            gap: "0.6rem",
                            marginBottom: "0.75rem",
                            background: "linear-gradient(135deg, rgba(59,130,246,0.08), rgba(99,102,241,0.08))",
                            border: `1px solid ${colors.border}`,
                            borderRadius: "12px",
                            padding: "0.75rem 0.9rem",
                        }}
                    >
                        <div style={{ color: colors.muted }}>
                            <div style={{ fontSize: "0.78rem", letterSpacing: "0.04em", textTransform: "uppercase" }}>
                                Estudiadas hoy
                            </div>
                            <div style={{ fontWeight: 700, color: colors.primaryDark, fontSize: "1.1rem" }}>
                                {studiedToday}
                            </div>
                        </div>
                        <div style={{ color: colors.muted }}>
                            <div style={{ fontSize: "0.78rem", letterSpacing: "0.04em", textTransform: "uppercase" }}>
                                Vencidas hoy
                            </div>
                            <div style={{ fontWeight: 700, color: colors.primary, fontSize: "1.1rem" }}>
                                {dueCount}
                            </div>
                        </div>
                        <div style={{ color: colors.muted }}>
                            <div style={{ fontSize: "0.78rem", letterSpacing: "0.04em", textTransform: "uppercase" }}>
                                Tarjetas en mazo
                            </div>
                            <div style={{ fontWeight: 700, color: colors.primaryDark, fontSize: "1.1rem" }}>
                                {cards.length}
                            </div>
                        </div>
                        <div style={{ color: colors.muted }}>
                            <div style={{ fontSize: "0.78rem", letterSpacing: "0.04em", textTransform: "uppercase" }}>
                                Modo actual
                            </div>
                            <div style={{ fontWeight: 700, color: colors.primary, fontSize: "1rem" }}>
                                {getModeLabel(effectiveMode)}
                            </div>
                        </div>
                    </div>

                    <div
                        style={{
                            background: "radial-gradient(circle at top left, rgba(59,130,246,0.15), transparent 45%), #030712",
                            borderRadius: "18px",
                            padding: "1.25rem",
                            boxShadow:
                                "inset 0 0 60px rgba(0,0,0,0.8), 0 30px 60px rgba(0,0,0,0.8)",
                            border: "1px solid rgba(148,163,184,0.2)",
                            marginBottom: "1rem",
                            position: "relative",
                        }}
                    >
                        {/* Controles de etiquetado masivo */}
                        <div
                            style={{
                                display: "flex",
                                flexWrap: "wrap",
                                gap: "0.5rem",
                                alignItems: "center",
                                marginBottom: "0.6rem",
                            }}
                        >
                            <button
                                type="button"
                                onClick={bulkLabelMode ? handleCancelBulkLabelMode : handleStartBulkLabelMode}
                                style={{
                                    ...buttonStyles.base,
                                    ...(bulkLabelMode ? buttonStyles.secondary : buttonStyles.primary),
                                    padding: "0.45rem 0.9rem",
                                }}
                            >
                                {bulkLabelMode ? "Salir de etiquetado" : "Etiquetar"}
                            </button>

                            {bulkLabelMode && (
                                <>
                                    <span style={{ fontSize: "0.85rem", color: colors.muted }}>
                                        Etiqueta a aplicar:
                                    </span>
                                    <select
                                        value={bulkLabelType}
                                        onChange={(e) => setBulkLabelType(e.target.value)}
                                        style={{
                                            padding: "0.4rem 0.6rem",
                                            borderRadius: "10px",
                                            border: `1px solid ${colors.border}`,
                                            minWidth: "160px",
                                            fontSize: "0.85rem",
                                        }}
                                    >
                                        {availableLabelTypes.map((labelType) => {
                                            const cfg = getLabelConfig(labelType);
                                            const label =
                                                (cfg && (cfg.shortLabel || cfg.label)) || labelType;
                                            return (
                                                <option key={labelType} value={labelType}>
                                                    {label}
                                                </option>
                                            );
                                        })}
                                    </select>

                                    <button
                                        type="button"
                                        onClick={handleApplyBulkLabel}
                                        disabled={!bulkLabelType || bulkLabelSelection.length === 0}
                                        style={{
                                            ...buttonStyles.base,
                                            ...buttonStyles.primary,
                                            padding: "0.45rem 0.9rem",
                                            opacity:
                                                !bulkLabelType || bulkLabelSelection.length === 0 ? 0.5 : 1,
                                            cursor:
                                                !bulkLabelType || bulkLabelSelection.length === 0
                                                    ? "not-allowed"
                                                    : "pointer",
                                        }}
                                    >
                                        Aplicar a {bulkLabelSelection.length || 0} cartas
                                    </button>
                                </>
                            )}
                        </div>

                        <div
                            style={{
                                position: "relative",
                            }}
                        >
                            <BinderGrid
                                pageCards={pageCards}
                                subdecks={subdecks}
                                isMobile={isMobile}
                                currentCard={currentCard}
                                assignSubdeckId={assignSubdeckId}
                                draggedCardId={draggedCardId}
                                handleCardDragStart={handleCardDragStart}
                                handleCardDragEnd={handleCardDragEnd}
                                handleCardClick={handleBinderCardClick}
                                bulkLabelMode={bulkLabelMode}
                                bulkLabelType={bulkLabelType}
                                bulkLabelSelection={bulkLabelSelection}
                                handleToggleBulkLabelSelection={handleToggleBulkLabelSelection}
                            />

                            <button
                                type="button"
                                onClick={() => handleOpenCreateCardForDeck(activeDeck.id)}
                                style={{
                                    position: "absolute",
                                    right: "1rem",
                                    bottom: "-0.35rem",
                                    background: "rgba(255,255,255,0.92)",
                                    color: "#0b1021",
                                    border: "1px solid rgba(15,23,42,0.15)",
                                    borderRadius: "999px",
                                    padding: "0.45rem 0.95rem",
                                    fontSize: "0.85rem",
                                    fontWeight: 800,
                                    boxShadow: "0 10px 20px rgba(0,0,0,0.2)",
                                    transition: "transform 0.12s ease",
                                }}
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.transform = "translateY(-2px)";
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.transform = "translateY(0)";
                                }}
                            >
                                Crear carta
                            </button>

                            {binderPages.length > 1 && (
                                <div
                                    style={{
                                        display: "flex",
                                        justifyContent: "center",
                                        alignItems: "center",
                                        gap: "1rem",
                                        marginTop: "1.5rem",
                                        paddingTop: "1rem",
                                        borderTop: "1px solid rgba(255,255,255,0.1)"
                                    }}
                                >
                                    <button
                                        type="button"
                                        onClick={() => onPageChange && onPageChange(Math.max(0, pageIndex - 1))}
                                        disabled={pageIndex === 0}
                                        style={{
                                            ...buttonStyles.base,
                                            ...buttonStyles.secondary,
                                            padding: "0.5rem 1rem",
                                            opacity: pageIndex === 0 ? 0.5 : 1,
                                            cursor: pageIndex === 0 ? "not-allowed" : "pointer"
                                        }}
                                    >
                                        ← Anterior
                                    </button>

                                    <span style={{ color: colors.textLight, fontSize: "0.9rem", fontWeight: 600 }}>
                                        Página {pageIndex + 1} de {binderPages.length}
                                    </span>

                                    <button
                                        type="button"
                                        onClick={() => onPageChange && onPageChange(Math.min(binderPages.length - 1, pageIndex + 1))}
                                        disabled={pageIndex >= binderPages.length - 1}
                                        style={{
                                            ...buttonStyles.base,
                                            ...buttonStyles.secondary,
                                            padding: "0.5rem 1rem",
                                            opacity: pageIndex >= binderPages.length - 1 ? 0.5 : 1,
                                            cursor: pageIndex >= binderPages.length - 1 ? "not-allowed" : "pointer"
                                        }}
                                    >
                                        Siguiente →
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </>
            )}

            {/* TRASH: zona fija para eliminar cartas arrastradas */}
            <div
                onDragEnter={(e) => {
                    if (!isDraggingCard) return;
                    e.preventDefault();
                    setHoveringTrash(true);
                }}
                onDragOver={(e) => {
                    if (!isDraggingCard) return;
                    e.preventDefault();
                    if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
                    setHoveringTrash(true);
                }}
                onDragLeave={() => setHoveringTrash(false)}
                onDrop={handleTrashDrop}
                style={{
                    position: "fixed",
                    right: isMobile ? "0.75rem" : "1.25rem",
                    bottom: isMobile ? "0.75rem" : "1.25rem",
                    display: "flex",
                    alignItems: "center",
                    gap: "0.55rem",
                    padding: "0.6rem 0.9rem",
                    background: hoveringTrash ? "#fee2e2" : "#f8fafc",
                    border: `2px dashed ${hoveringTrash ? "#b91c1c" : colors.border}`,
                    color: "#0f172a",
                    borderRadius: "14px",
                    boxShadow: "0 12px 24px rgba(0,0,0,0.15)",
                    opacity: isDraggingCard ? 1 : 0.9,
                    transform: hoveringTrash ? "scale(1.02)" : "scale(1)",
                    transition: "all 0.15s ease",
                    zIndex: 1050,
                }}
                title="Arrastra una carta aquí para eliminarla"
            >
                <div
                    style={{
                        width: "36px",
                        height: "36px",
                        display: "grid",
                        placeItems: "center",
                        borderRadius: "12px",
                        background: hoveringTrash ? "#fecdd3" : "#e2e8f0",
                        border: `1px solid ${hoveringTrash ? "#b91c1c" : "#cbd5e1"}`,
                    }}
                >
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        width="22"
                        height="22"
                        fill="none"
                        stroke={hoveringTrash ? "#7f1d1d" : "#0f172a"}
                        strokeWidth="2"
                    >
                        <path d="M3 6h18" />
                        <path d="M8 6v-1a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v1" />
                        <path d="M10 11v6" />
                        <path d="M14 11v6" />
                        <path d="M5 6l1 14a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-14" />
                    </svg>
                </div>
                <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.1 }}>
                    <span style={{ fontWeight: 800 }}>Basurero</span>
                    <span style={{ fontSize: "0.8rem", color: "#475569" }}>Suelta para borrar</span>
                </div>
            </div>
        </section>
    );
}
export default memo(BinderView);
