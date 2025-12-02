import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { colors, layoutStyles, controlCardStyle, controlLabelStyle, selectStyle, summaryStatItemStyle, summaryStatLabelStyle, summaryStatValueStyle, miniBinderGridStyle, miniBinderCardStyle, miniBinderCardInnerStyle } from "./theme";
import { getModeLabel } from "../config/studyModes";
import BinderCard from "./BinderCard";
import GlepReaction from "./GlepReaction";
import FlyingCardTransition from "./FlyingCardTransition";

export default function StudyView({
    isMobile,
    currentCard,
    currentIndex,
    studyCardsLength,
    reactionGifSrc,
    assetBase,
    reactionState,
    reactionMessage,
    modeContent,
    answerFeedback,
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
    onCheckAnswer,
}) {
    const childrenArray =
        React.isValidElement(modeContent) && modeContent.props?.children
            ? React.Children.toArray(modeContent.props.children)
            : null;

    const visualContent =
        childrenArray && childrenArray.length > 0
            ? React.cloneElement(modeContent, {}, childrenArray[0])
            : modeContent;

    const answerContent =
        childrenArray && childrenArray.length > 1
            ? React.cloneElement(modeContent, {}, childrenArray.slice(1))
            : null;

    const visualContentWithTextClasses =
        React.isValidElement(visualContent) && visualContent.props?.children
            ? React.cloneElement(
                visualContent,
                {},
                React.Children.map(visualContent.props.children, (child, index) => {
                  if (!React.isValidElement(child)) return child;
                  const existing = child.props.className || "";
                  const extraClass =
                    index === 0
                      ? "balatro-card-title"
                      : index === 1
                        ? "balatro-card-help"
                        : "";
                  const newClassName = `${existing} ${extraClass}`.trim();
                  return React.cloneElement(child, {
                    className: newClassName || undefined,
                  });
                })
              )
            : visualContent;

    const cardAnimationClass =
        `study-card-animated${answerFeedback === "correct" ? " card-correct" : ""}` +
        `${answerFeedback === "wrong" ? " card-wrong" : ""}`;

    const reactionGifFull = reactionGifSrc ? `${assetBase}${reactionGifSrc}` : null;

    const showSticker = Boolean(reactionGifFull);

    const answerContentWrapped =
        answerContent && React.isValidElement(answerContent)
            ? React.cloneElement(
                answerContent,
                {},
                (() => {
                  const ansChildren = React.Children.toArray(answerContent.props?.children ?? []);
                  if (ansChildren.length === 0) return ansChildren;
                  const first = ansChildren[0];
                  const rest = ansChildren.slice(1);
                  return (
                    <>
                      <div className="study-answer-box">{first}</div>
                      {rest.length > 0 && <div className="study-answer-actions">{rest}</div>}
                    </>
                  );
                })()
              )
            : answerContent;

    const studyAreaStyle = {
        display: isMobile ? "flex" : "grid",
        gridTemplateColumns: isMobile ? undefined : "1.2fr 1fr",
        gap: isMobile ? "1rem" : "1.5rem",
        alignItems: "stretch",
        minHeight: isMobile ? "0" : "440px",
    };

    const notebookStyle = {
        background: "#f8fafc",
        border: `1px solid ${colors.border}`,
        borderRadius: "18px",
        boxShadow: "0 14px 26px rgba(15,23,42,0.08)",
        padding: isMobile ? "1rem" : "1.25rem",
        display: "flex",
        flexDirection: "column",
        gap: "1rem",
        position: "relative",
        minHeight: "100%",
    };

    const glepWrapperStyle = {
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        width: "100%",
        maxWidth: "230px",
        margin: "0 auto 0.75rem",
    };

    const answerWrapperStyle = {
        display: "flex",
        flexDirection: "column",
        gap: "0.75rem",
        background: "linear-gradient(180deg, rgba(255,255,255,0.9), rgba(248,250,252,0.9))",
        borderRadius: "12px",
        padding: "0.85rem 0.9rem",
        border: "1px solid rgba(15,23,42,0.06)",
        boxShadow: "inset 0 1px 0 rgba(255,255,255,0.6)",
    };

    const cardColumnStyle = {
        alignSelf: "start",
        display: "flex",
        flexDirection: "column",
        gap: "0.5rem",
    };

    const cardClickableStyle = onCheckAnswer
        ? {
            cursor: "pointer",
            transition: "transform 260ms ease, box-shadow 260ms ease",
        }
        : {};

    const [isCardHover, setIsCardHover] = useState(false);
    const [transitionInfo, setTransitionInfo] = useState(null);
    const prevCardIdRef = useRef(null);
    const activeSlotRef = useRef(null);
    const studyCardRef = useRef(null);

    const cardMotionVariants = {
        idle: { x: 0, rotate: 0, scale: 1 },
        hover: {
            x: [-3, 3, -3],
            rotate: [-0.6, 0.6, -0.6],
            scale: 1,
            transition: {
                duration: 2.4,
                repeat: Infinity,
                repeatType: "loop",
                ease: "easeInOut",
            },
        },
    };

    useEffect(() => {
        if (!currentCard) return;
        if (prevCardIdRef.current === currentCard.id) return;
        prevCardIdRef.current = currentCard.id;

        if (!activeSlotRef.current || !studyCardRef.current) return;

        requestAnimationFrame(() => {
            const fromRect = activeSlotRef.current?.getBoundingClientRect();
            const toRect = studyCardRef.current?.getBoundingClientRect();
            if (fromRect && toRect) {
                setTransitionInfo({ fromRect, toRect, key: currentCard.id });
            }
        });
    }, [currentCard, isMobile]);

    return (
        <>
            {transitionInfo && (
                <FlyingCardTransition
                    key={transitionInfo.key}
                    fromRect={transitionInfo.fromRect}
                    toRect={transitionInfo.toRect}
                    onComplete={() => setTransitionInfo(null)}
                />
            )}
            <div
                style={{
                    display: "grid",
                    gridTemplateColumns: isMobile ? "1fr" : "1.7fr 1fr",
                    gap: "1rem",
                    alignItems: isMobile ? "stretch" : "start",
                }}
            >
                <div>
                    <section
                        style={{
                            ...layoutStyles.studyCard,
                            display: "flex",
                            flexDirection: "column",
                        }}
                    >
                        <div style={layoutStyles.sectionTitle}>Tarjeta actual</div>
                        {currentCard ? (
                            <div className="study-layout-row" style={studyAreaStyle}>
                                {answerContent ? (
                                    <div className="study-layout-answer-column" style={notebookStyle}>
                                        {showSticker && (
                                            <div style={glepWrapperStyle}>
                                                <GlepReaction
                                                    reactionState={reactionState}
                                                    gifSrc={reactionGifFull}
                                                    message={reactionMessage}
                                                    isMobile={isMobile}
                                                    variant="sticker"
                                                />
                                            </div>
                                        )}
                                        <div style={answerWrapperStyle}>{answerContentWrapped}</div>
                                    </div>
                                ) : null}

                                <div className="study-layout-card-column" style={cardColumnStyle}>
                                    <div
                                        style={{
                                            color: colors.muted,
                                            marginBottom: "0.4rem",
                                            fontWeight: 600,
                                        }}
                                    >
                                        Tarjeta {currentIndex + 1} / {studyCardsLength}
                                    </div>
                                    <motion.div
                                        className={onCheckAnswer ? "study-card-clickable" : undefined}
                                        role={onCheckAnswer ? "button" : undefined}
                                        tabIndex={onCheckAnswer ? 0 : undefined}
                                        onClick={onCheckAnswer || undefined}
                                        onKeyDown={
                                            onCheckAnswer
                                                ? (e) => {
                                                    if (e.key === "Enter" || e.key === " ") {
                                                        e.preventDefault();
                                                        onCheckAnswer();
                                                    }
                                                }
                                                : undefined
                                        }
                                        style={{
                                            width: isMobile ? "100%" : "300px",
                                            maxWidth: "320px",
                                            ...cardClickableStyle,
                                        }}
                                        onHoverStart={onCheckAnswer ? () => setIsCardHover(true) : undefined}
                                        onHoverEnd={onCheckAnswer ? () => setIsCardHover(false) : undefined}
                                        animate={isCardHover ? "hover" : "idle"}
                                        variants={cardMotionVariants}
                                        whileTap={onCheckAnswer ? { scale: 0.97 } : undefined}
                                        transition={{ type: "spring", stiffness: 200, damping: 22 }}
                                        ref={studyCardRef}
                                    >
                                        <BinderCard
                                            key={currentCard?.id ?? `card-${currentIndex}`}
                                            card={currentCard}
                                            isMobile={isMobile}
                                            isCurrent
                                            variant="study"
                                            paddingTop={isMobile ? "150%" : "175%"}
                                            className={cardAnimationClass}
                                        >
                                            {visualContentWithTextClasses}
                                        </BinderCard>
                                    </motion.div>
                                </div>
                            </div>
                        ) : (
                            <p style={{ color: colors.muted }}>
                                No hay tarjetas en este mazo. Importa nuevas tarjetas o elige otro mazo.
                            </p>
                        )}
                    </section>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem", height: "100%" }}>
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

                    <section
                        style={{
                            ...layoutStyles.studyCard,
                            background: "#0b1224",
                            color: "#e5e7eb",
                            flex: 1,
                            minHeight: 0,
                            display: "flex",
                            flexDirection: "column",
                            maxHeight: isMobile ? "unset" : "480px",
                            overflow: "hidden",
                        }}
                    >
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

                        <div
                            style={{
                                ...miniBinderGridStyle,
                                flex: 1,
                                minHeight: 0,
                                overflowY: "auto",
                                paddingRight: "0.1rem",
                            }}
                        >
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
                                        <div
                                            key={card.id}
                                            className={`binder-slot${isCurrent ? " binder-slot--current" : ""}`}
                                            style={miniBinderCardStyle}
                                            ref={isCurrent ? activeSlotRef : null}
                                        >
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
