import React from "react";
import {
    colors,
    layoutStyles,
    buttonStyles,
} from "./theme";
import { chunkCards } from "../utils/cardUtils";
import { getModeLabel } from "../config/studyModes";
import BinderCard from "./BinderCard";

const binderTabColors = [
    "#60a5fa",
    "#34d399",
    "#fbbf24",
    "#f472b6",
    "#a78bfa",
    "#38bdf8",
    "#fb923c",
];

export default function BinderView({
    activeDeck,
    decks,
    activeDeckId,
    handleSelectBinderDeck,
    handleOpenCreateCardForDeck,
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
}) {
    const cards = activeDeck ? activeDeck.cards : [];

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
                    justifyContent: "space-between",
                    marginBottom: "0.35rem",
                    alignItems: "center",
                }}
            >
                <div />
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
            </div>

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
                    return (
                        <button
                            key={deck.id}
                            type="button"
                            onClick={() => handleSelectBinderDeck(deck.id)}
                            style={{
                                border: isActive ? `2px solid ${colors.border}` : "1px solid rgba(15,23,42,0.1)",
                                background: `linear-gradient(135deg, ${color}, ${color}dd)`,
                                color: "#0b1021",
                                padding: "0.55rem 0.9rem 0.45rem",
                                borderTopLeftRadius: "12px",
                                borderTopRightRadius: "12px",
                                borderBottomLeftRadius: "4px",
                                borderBottomRightRadius: "4px",
                                boxShadow: isActive
                                    ? "0 10px 18px rgba(0,0,0,0.18)"
                                    : "0 6px 12px rgba(0,0,0,0.12)",
                                transform: isActive ? "translateY(0)" : "translateY(4px)",
                                transition: "transform 0.15s ease, box-shadow 0.15s ease",
                                cursor: isActive ? "default" : "pointer",
                                fontWeight: 800,
                                fontSize: "0.9rem",
                                minWidth: "130px",
                                textAlign: "center",
                            }}
                        >
                            <div style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                {deck.name}
                            </div>
                            <div style={{ fontSize: "0.75rem", opacity: 0.85 }}>
                                {(deck.cards || []).length} cartas
                            </div>
                        </button>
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

            {activeDeck && activeDeck.cards.length > 0 && (() => {
                const pages = chunkCards(activeDeck.cards, 60);
                const pageIndex = Math.min(binderPage, pages.length - 1);
                const pageCards = pages[pageIndex];

                return (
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
                            <div
                                style={{
                                    display: "grid",
                                    gridTemplateColumns: isMobile
                                        ? "repeat(3, minmax(0, 1fr))"
                                        : "repeat(auto-fill, minmax(120px, 1fr))",
                                    gap: isMobile ? "0.6rem" : "0.75rem",
                                }}
                            >
                                {pageCards.map((card) => {
                                    const isCurrentCard =
                                        currentCard && card.id === currentCard.id;

                                    return (
                                        <BinderCard
                                            key={card.id}
                                            card={card}
                                            isMobile={isMobile}
                                            isCurrent={isCurrentCard}
                                            onClick={() => openBinderPreview(card)}
                                        />
                                    );
                                })}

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
                            </div>
                        </div>
                    </>
                );
            })()}
        </section>
    );
}
