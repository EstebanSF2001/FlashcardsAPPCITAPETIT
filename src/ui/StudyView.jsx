import React from "react";
import { colors, layoutStyles, controlCardStyle, controlLabelStyle, selectStyle, summaryStatItemStyle, summaryStatLabelStyle, summaryStatValueStyle, miniBinderGridStyle, miniBinderCardStyle, miniBinderCardInnerStyle } from "./theme";
import { getModeLabel } from "../config/studyModes";

export default function StudyView({
    isMobile,
    currentCard,
    currentIndex,
    studyCardsLength,
    reactionGifSrc,
    assetBase,
    modeContent,
    controlsOpen,
    setControlsOpen,
    activeDeckId,
    setActiveDeckId,
    decks,
    mode,
    setMode,
    modeOptions,
    studiedToday,
    dueCount,
    cards,
    effectiveMode,
    seenCardIds,
    cardQualities,
    goToNextCard,
    getButtonStyle,
}) {
    return (
        <>
            <div
                style={{
                    display: "grid",
                    gridTemplateColumns: isMobile ? "1fr" : "1.7fr 1fr",
                    gap: "1rem",
                    alignItems: "stretch",
                }}
            >
                <div>
                    <section
                        style={{
                            ...layoutStyles.studyCard,
                            height: "100%",
                            display: "flex",
                            flexDirection: "column",
                        }}
                    >
                        <div style={layoutStyles.sectionTitle}>Tarjeta actual</div>
                        {currentCard ? (
                            <>
                                <div
                                    style={{
                                        color: colors.muted,
                                        marginBottom: "0.4rem",
                                        fontWeight: 600,
                                    }}
                                >
                                    Tarjeta {currentIndex + 1} / {studyCardsLength}
                                </div>
                                {reactionGifSrc && (
                                    <div
                                        style={{
                                            display: "flex",
                                            flexDirection: "column",
                                            alignItems: "center",
                                            gap: "0.5rem",
                                            marginBottom: "1rem",
                                            padding: "0.75rem 0.9rem",
                                            borderRadius: "16px",
                                            background: "#f8fafc",
                                            border: `1px solid ${colors.border}`,
                                        }}
                                    >
                                        <div
                                            style={{
                                                width: "100%",
                                                maxWidth: "520px",
                                                aspectRatio: "16 / 9",
                                                borderRadius: "18px",
                                                overflow: "hidden",
                                                background: "#0f172a",
                                                display: "flex",
                                                alignItems: "center",
                                                justifyContent: "center",
                                                boxShadow: "0 12px 30px rgba(15,23,42,0.2)",
                                            }}
                                        >
                                            <img
                                                src={`${assetBase}${reactionGifSrc}`}
                                                alt="Reaccion"
                                                style={{ width: "100%", height: "100%", objectFit: "contain" }}
                                            />
                                        </div>
                                    </div>
                                )}
                                <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
                                    {modeContent}
                                </div>
                            </>
                        ) : (
                            <p style={{ color: colors.muted }}>
                                No hay tarjetas en este mazo. Importa nuevas tarjetas o elige otro mazo.
                            </p>
                        )}
                    </section>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
                    <section style={layoutStyles.studyCard}>
                        <div
                            style={{
                                ...layoutStyles.sectionTitle,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                gap: "0.5rem",
                            }}
                        >
                            <span>Barra de controles</span>
                            {isMobile && (
                                <button
                                    className="study-btn secondary"
                                    style={{ ...getButtonStyle("secondary"), padding: "0.35rem 0.75rem", fontSize: "0.85rem" }}
                                    onClick={() => setControlsOpen((prev) => !prev)}
                                >
                                    {controlsOpen ? "Ocultar" : "Mostrar"}
                                </button>
                            )}
                        </div>

                        {(!isMobile || controlsOpen) && (
                            <div style={layoutStyles.controlsBar}>
                                <div style={controlCardStyle}>
                                    <div style={controlLabelStyle}>Mazo</div>
                                    <select
                                        value={activeDeckId}
                                        onChange={(e) => setActiveDeckId(e.target.value)}
                                        style={selectStyle}
                                    >
                                        {decks.map((deck) => (
                                            <option key={deck.id} value={deck.id}>
                                                {deck.name} {deck.kind === "list" ? "?? [Lista]" : ""}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div style={controlCardStyle}>
                                    <div style={controlLabelStyle}>Modo de estudio</div>
                                    <select
                                        value={mode}
                                        onChange={(e) =>
                                            setMode(e.target.value)
                                        }
                                        style={selectStyle}
                                    >
                                        {modeOptions.map((studyMode) => (
                                            <option key={studyMode.id} value={studyMode.id}>
                                                {studyMode.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        )}
                    </section>

                    <section style={layoutStyles.summaryCard}>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
                            <div style={summaryStatItemStyle}>
                                <span style={summaryStatLabelStyle}>Tarjetas estudiadas hoy</span>
                                <span style={summaryStatValueStyle}>{studiedToday}</span>
                            </div>
                            <div style={summaryStatItemStyle}>
                                <span style={summaryStatLabelStyle}>Vencidas hoy</span>
                                <span style={summaryStatValueStyle}>{dueCount}</span>
                            </div>
                            <div style={summaryStatItemStyle}>
                                <span style={summaryStatLabelStyle}>Tarjetas en el mazo</span>
                                <span style={summaryStatValueStyle}>{cards.length}</span>
                            </div>
                            <div style={summaryStatItemStyle}>
                                <span style={summaryStatLabelStyle}>Modo seleccionado</span>
                                <span
                                    style={{
                                        ...summaryStatValueStyle,
                                        fontSize: "1.05rem",
                                        color: colors.primaryDark,
                                    }}
                                >
                                    {getModeLabel(effectiveMode)}
                                </span>
                            </div>
                        </div>
                    </section>

                    <section style={{ ...layoutStyles.studyCard, background: "#0b1224", color: "#e5e7eb" }}>
                        <div
                            style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                marginBottom: "0.65rem",
                            }}
                        >
                            <div>
                                <div style={{ fontSize: "0.8rem", opacity: 0.8 }}>Progreso en el mazo</div>
                                <div style={{ fontSize: "0.7rem", opacity: 0.7 }}>Vista estilo Album</div>
                            </div>
                        </div>

                        <div style={miniBinderGridStyle}>
                            {(() => {
                                const maxSlots = Math.min(cards.length, 30);
                                const displayCards = cards.slice(0, maxSlots);
                                const extra = Math.max(0, cards.length - maxSlots);

                                return displayCards.map((card, index) => {
                                    const seen = seenCardIds.has(card.id);
                                    const quality = cardQualities[card.id];
                                    const isCurrent = currentCard && card.id === currentCard.id;
                                    const isOverflowSlot = extra > 0 && index === maxSlots - 1;
                                    let bgColor;
                                    if (isOverflowSlot) {
                                        bgColor = "linear-gradient(135deg, #111827, #020617)";
                                    } else if (quality === 5) {
                                        bgColor = "linear-gradient(135deg, #22c55e, #16a34a)";
                                    } else if (quality === 3) {
                                        bgColor = "linear-gradient(135deg, #fdba74, #f97316)";
                                    } else if (quality === 1) {
                                        bgColor = "linear-gradient(135deg, #fecaca, #ef4444)";
                                    } else if (seen) {
                                        bgColor = "linear-gradient(135deg, #60a5fa, #38bdf8)";
                                    } else {
                                        bgColor = "#1f2937";
                                    }

                                    return (
                                        <div key={card.id} style={miniBinderCardStyle}>
                                            <div
                                                style={{
                                                    ...miniBinderCardInnerStyle,
                                                    background: bgColor,
                                                    boxShadow: !isOverflowSlot && isCurrent
                                                        ? "0 0 0 2px rgba(167,139,250,0.9)"
                                                        : "none",
                                                    color: isOverflowSlot ? "#e5e7eb" : "transparent",
                                                    display: "flex",
                                                    alignItems: "center",
                                                    justifyContent: "center",
                                                    fontWeight: 700,
                                                }}
                                            >
                                                {isOverflowSlot ? `+${extra}` : ""}
                                            </div>
                                        </div>
                                    );
                                });
                            })()}
                        </div>
                        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "0.75rem" }}>
                            <button
                                type="button"
                                className="study-btn primary"
                                style={{ ...getButtonStyle("primary"), padding: "0.7rem 1rem" }}
                                onClick={goToNextCard}
                            >
                                Siguiente tarjeta
                            </button>
                        </div>
                    </section>
                </div>
            </div>
        </>
    );
}
