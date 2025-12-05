import React, { memo, useEffect, useRef, useState } from "react";
import { motion, useAnimation, useMotionValue, useTransform } from "framer-motion";
import { colors, layoutStyles, controlCardStyle, controlLabelStyle, selectStyle, summaryStatItemStyle, summaryStatLabelStyle, summaryStatValueStyle, miniBinderGridStyle, miniBinderCardStyle, miniBinderCardInnerStyle } from "./theme";
import { getModeLabel } from "../config/studyModes";
import { CARD_LABELS } from "../config/cardLabels";
import BinderCard from "./BinderCard";
import GlepReaction from "./GlepReaction";
import DataCardPopup from "./DataCardPopup";

function StudyView({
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
    nachoModeEnabled,
    onToggleNachoMode,
    onNachoTimeout,
    registerNachoControls,
    nachoAutoGradeResult,
    controlsOpen,
    setControlsOpen,
    activeDeckId,
    setActiveDeckId,
    decks,
    activeDeckSubdecks,
    selectedSubdeckId,
    setSelectedSubdeckId,
    mode,
    setMode,
    modeOptions,
    studiedToday,
    dueCount,
    cards,
    totalCardsCount,
    effectiveMode,
    seenCardIds,
    cardQualities,
    goToNextCard,
    getButtonStyle,
    onCheckAnswer,
    autoCloseCorrectionPopup,
    labelFilters,
    setLabelFilters,
    dataCardsViewed,
    setDataCardsViewed,
    dataCardIdsViewedThisSession,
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

    const [isExtraExpanded, setIsExtraExpanded] = useState(false);

    const totalCards = typeof totalCardsCount === "number" ? totalCardsCount : cards.length;
    const MAX_BINDER_SLOTS = 30;
    const hasOverflow = cards.length > MAX_BINDER_SLOTS;
    const binderVisibleCount = hasOverflow ? MAX_BINDER_SLOTS - 1 : cards.length;
    const binderVisibleCards = cards.slice(0, binderVisibleCount);
    const binderExtraCards = hasOverflow ? cards.slice(binderVisibleCount) : [];
    const binderExtraCount = binderExtraCards.length;

    const nachoCardClass =
        nachoModeEnabled && nachoAutoGradeResult
            ? ` nacho-card-${nachoAutoGradeResult.grade}`
            : "";

    const isDataCard = currentCard?.type === "cartadato";
    const dataCardGif = `${assetBase || ""}cartanotagif.gif`;

    const cardAnimationClass =
        `study-card-animated${answerFeedback === "correct" ? " card-correct" : ""}` +
        `${answerFeedback === "wrong" ? " card-wrong" : ""}` +
        nachoCardClass;

    const reactionGifFull = reactionGifSrc ? `${assetBase}${reactionGifSrc}` : null;

    const showSticker = Boolean(reactionGifFull);

    const [nachoTimeLeft, setNachoTimeLeft] = useState(60);
    const [nachoTimerRunning, setNachoTimerRunning] = useState(false);
    const [nachoHasEvaluated, setNachoHasEvaluated] = useState(false);
    const nachoIntervalRef = useRef(null);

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
        gap: isMobile ? "0.85rem" : "1rem",
        alignItems: "stretch",
        minHeight: isMobile ? "0" : "360px",
    };

    const notebookStyle = {
        background: "#f8fafc",
        border: `1px solid ${colors.border}`,
        borderRadius: "18px",
        boxShadow: "0 14px 26px rgba(15,23,42,0.08)",
        padding: isMobile ? "0.9rem" : "1rem",
        display: "flex",
        flexDirection: "column",
        gap: "1rem",
        position: "relative",
        minHeight: "unset",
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

    const canInteractWithCard = isDataCard || Boolean(onCheckAnswer);
    const cardClickableStyle = canInteractWithCard
        ? {
            cursor: "pointer",
            transition: "transform 260ms ease, box-shadow 260ms ease",
        }
        : {};

    const [isCardHover, setIsCardHover] = useState(false);
    const [isDataCardOpen, setIsDataCardOpen] = useState(false);
    const activeSlotRef = useRef(null);
    const studyCardRef = useRef(null);
    const [isDraggingCard, setIsDraggingCard] = useState(false);
    const cardControls = useAnimation();
    const dragX = useMotionValue(0);
    const dragRotate = useTransform(dragX, [-220, 0, 220], [-6, 0, 6]);
    // DRAG: desvanecer progresivo hacia los extremos
    const dragOpacity = useTransform(dragX, [-260, 0, 260], [0.35, 1, 0.35]);
    const [lastSwipeDirection, setLastSwipeDirection] = useState(null);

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

    const nachoPhase =
        nachoTimeLeft <= 10
            ? "panic"
            : nachoTimeLeft <= 20
                ? "rush"
                : nachoTimeLeft <= 40
                    ? "warn"
                    : "calm";

    const getNachoPulseVariant = () => {
        if (!nachoModeEnabled || !nachoTimerRunning || nachoHasEvaluated) {
            return {
                scale: [1, 1.01, 1],
                transition: {
                    duration: 2.5,
                    repeat: Infinity,
                    repeatType: "loop",
                    ease: "easeInOut",
                },
            };
        }

        if (nachoTimeLeft > 40) {
            return {
                scale: [1, 1.01, 1],
                transition: {
                    duration: 2.2,
                    repeat: Infinity,
                    repeatType: "loop",
                    ease: "easeInOut",
                },
            };
        }
        if (nachoTimeLeft > 20) {
            return {
                scale: [1, 1.02, 1],
                transition: {
                    duration: 1.8,
                    repeat: Infinity,
                    repeatType: "loop",
                    ease: "easeInOut",
                },
            };
        }
        if (nachoTimeLeft > 10) {
            return {
                scale: [1, 1.03, 1],
                transition: {
                    duration: 1.2,
                    repeat: Infinity,
                    repeatType: "loop",
                    ease: "easeInOut",
                },
            };
        }
        return {
            scale: [1, 1.04, 1],
            boxShadow: "0 0 20px rgba(220, 38, 38, 0.6)",
            transition: {
                duration: 0.8,
                repeat: Infinity,
                repeatType: "loop",
                ease: "easeInOut",
            },
        };
    };
    const DEBUG = true;

    const SWIPE_OFFSET_THRESHOLD = 160;
    const SWIPE_VELOCITY_THRESHOLD = 800;

    useEffect(() => {
        if (binderExtraCount === 0) {
            setIsExtraExpanded(false);
        }
    }, [binderExtraCount, activeDeckId]);

    useEffect(() => {
        const handleEsc = (event) => {
            if (event.key === "Escape") {
                setIsExtraExpanded(false);
            }
        };
        if (isExtraExpanded && typeof window !== "undefined") {
            window.addEventListener("keydown", handleEsc);
        }
        return () => {
            if (typeof window !== "undefined") {
                window.removeEventListener("keydown", handleEsc);
            }
        };
    }, [isExtraExpanded]);

    useEffect(() => {
        if (!registerNachoControls) return;
        registerNachoControls({
            resetTimer: () => {
                setNachoTimeLeft(60);
                setNachoTimerRunning(nachoModeEnabled);
                setNachoHasEvaluated(false);
            },
            stopTimer: () => setNachoTimerRunning(false),
            markEvaluated: () => setNachoHasEvaluated(true),
            stopAndMark: () => {
                setNachoTimerRunning(false);
                setNachoHasEvaluated(true);
            },
        });
    }, [registerNachoControls, nachoModeEnabled]);

    useEffect(() => {
        if (nachoModeEnabled && currentCard) {
            setNachoTimeLeft(60);
            setNachoTimerRunning(true);
            setNachoHasEvaluated(false);
        } else if (!nachoModeEnabled) {
            setNachoTimerRunning(false);
            setNachoHasEvaluated(false);
            setNachoTimeLeft(60);
        }
    }, [currentCard?.id, nachoModeEnabled]);

    useEffect(() => {
        if (nachoAutoGradeResult && nachoModeEnabled) {
            setNachoHasEvaluated(true);
            setNachoTimerRunning(false);
        }
    }, [nachoAutoGradeResult, nachoModeEnabled]);

    useEffect(() => {
        if (!nachoModeEnabled || !nachoTimerRunning || nachoHasEvaluated) {
            if (nachoIntervalRef.current) {
                clearInterval(nachoIntervalRef.current);
                nachoIntervalRef.current = null;
            }
            return undefined;
        }
        if (nachoIntervalRef.current) {
            clearInterval(nachoIntervalRef.current);
        }
        nachoIntervalRef.current = setInterval(() => {
            setNachoTimeLeft((prev) => {
                const next = Math.max(0, prev - 1);
                if (next <= 0) {
                    clearInterval(nachoIntervalRef.current);
                    setNachoTimerRunning(false);
                    setNachoHasEvaluated(true);
                    onNachoTimeout?.();
                    return 0;
                }
                return next;
            });
        }, 1000);

        return () => {
            if (nachoIntervalRef.current) {
                clearInterval(nachoIntervalRef.current);
                nachoIntervalRef.current = null;
            }
        };
    }, [nachoModeEnabled, nachoTimerRunning, nachoHasEvaluated, onNachoTimeout]);

    useEffect(() => {
        if (isDraggingCard) return;
        if (nachoModeEnabled) {
            cardControls.start(getNachoPulseVariant());
            return;
        }
        cardControls.start(isCardHover ? "hover" : "idle");
    }, [
        cardControls,
        isCardHover,
        isDraggingCard,
        nachoModeEnabled,
        nachoTimerRunning,
        nachoTimeLeft,
        nachoHasEvaluated,
        currentCard?.id, // DRAG: reanudar animación suave al cambiar carta
    ]);

    const handleCardClick = () => {
        if (isDraggingCard) return;
        if (isDataCard) {
            handleOpenDataCard();
            return;
        }
        if (onCheckAnswer) {
            onCheckAnswer();
        }
    };

    const handleOpenDataCard = () => {
        if (!currentCard) return;
        setIsDataCardOpen(true);
        if (dataCardIdsViewedThisSession?.current && !dataCardIdsViewedThisSession.current.has(currentCard.id)) {
            dataCardIdsViewedThisSession.current.add(currentCard.id);
            setDataCardsViewed?.((prev) => prev + 1);
        }
    };

    const handleCloseDataCard = () => {
        setIsDataCardOpen(false);
    };

    const toggleLabelFilter = (id) => {
        if (typeof setLabelFilters !== "function") return;
        setLabelFilters((prev) => {
            const prevArray = Array.isArray(prev) ? prev : [];
            if (prevArray.includes(id)) {
                return prevArray.filter((entry) => entry !== id);
            }
            return [...prevArray, id];
        });
    };

    const handleDragStart = () => {
        setIsDraggingCard(true);
        console.log("[CARD DEBUG] drag start");
    };

    const handleDragEnd = async (_event, info) => {
        const offsetX = info.offset.x;
        const velocityX = info.velocity.x;
        console.log("[CARD DEBUG] drag end", { offsetX, velocityX });

        const hasSwiped =
            Math.abs(offsetX) > SWIPE_OFFSET_THRESHOLD ||
            Math.abs(velocityX) > SWIPE_VELOCITY_THRESHOLD;

        setIsDraggingCard(false);
        setIsCardHover(false);
        cardControls.stop();

        if (!hasSwiped) {
            console.log("[CARD DEBUG] hasSwiped? false, reset card");
            await cardControls.start({
                x: 0,
                rotate: 0,
                opacity: 1,
                transition: { type: "spring", stiffness: 280, damping: 26 },
            });
            dragX.set(0);
            return;
        }

        const direction = offsetX > 0 ? 1 : -1;
        setLastSwipeDirection(direction > 0 ? "right" : "left");
        console.log("[CARD DEBUG] hasSwiped? true", {
            direction: direction > 0 ? "right" : "left",
        });

        cardControls.start({
            x: direction * (typeof window !== "undefined" ? window.innerWidth : 800),
            opacity: 0,
            rotate: direction * 10,
            scale: 0.97,
            transition: { duration: 0.22, ease: "easeInOut" },
        }).catch(() => {});

        console.log("[CARD DEBUG] swipe accepted -> goToNextCard");
        goToNextCard?.();

        dragX.set(0);
        dragX.set(0);
    };

    // DRAG: cuando cambia la carta, hacer fade in suave al centro
    useEffect(() => {
        // DRAG: reset y fade-in del nuevo slide sin saltos
        cardControls.stop();
        dragX.set(0);
        cardControls.set({ x: 0, rotate: 0, opacity: 0, scale: 0.98 });
        cardControls
            .start({
                x: 0,
                rotate: 0,
                opacity: 1,
                scale: 1,
                transition: { duration: 0.24, ease: "easeOut" },
            })
            .catch(() => {});
    }, [cardControls, currentCard?.id, dragX]);

    return (
        <>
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
                            isDataCard ? (
                                <div className="study-layout-row" style={studyAreaStyle}>
                                    <div className="study-layout-answer-column" style={notebookStyle}>
                                        <div style={glepWrapperStyle}>
                                            <img
                                                src={dataCardGif}
                                                alt="CartaDato"
                                                style={{
                                                    width: "100%",
                                                    maxWidth: "220px",
                                                    borderRadius: "12px",
                                                    boxShadow: "0 10px 24px rgba(14,165,233,0.35)",
                                                    border: "1px solid rgba(14,165,233,0.4)",
                                                }}
                                            />
                                        </div>
                                        <div style={answerWrapperStyle}>
                                            <div className="balatro-card-title">{currentCard.front || "CartaDato"}</div>
                                            <div className="balatro-card-help">Haz click en la carta para ver el dato completo.</div>
                                            <p style={{ margin: 0, color: colors.muted }}>
                                                Ahora usan la misma portada y animacion que las cartas normales. Tambien puedes arrastrar para pasar.
                                            </p>
                                        </div>
                                    </div>

                                    <div className="study-layout-card-column" style={cardColumnStyle}>
                                        <div
                                            style={{
                                                color: colors.muted,
                                                marginBottom: "0.4rem",
                                                fontWeight: 600,
                                            }}
                                        >
                                            Tarjeta {currentIndex + 1} / {studyCardsLength} (CartaDato)
                                        </div>
                                        <motion.div
                                            key={currentCard?.id ?? `card-${currentIndex}`}
                                            className={canInteractWithCard ? "study-card-clickable" : undefined}
                                            role={canInteractWithCard ? "button" : undefined}
                                            tabIndex={canInteractWithCard ? 0 : undefined}
                                            onClick={canInteractWithCard ? handleCardClick : undefined}
                                            onKeyDown={
                                                canInteractWithCard
                                                    ? (e) => {
                                                        if (e.key === "Enter" || e.key === " ") {
                                                            e.preventDefault();
                                                            handleCardClick();
                                                        }
                                                    }
                                                    : undefined
                                            }
                                            onHoverStart={canInteractWithCard ? () => setIsCardHover(true) : undefined}
                                            onHoverEnd={canInteractWithCard ? () => setIsCardHover(false) : undefined}
                                            animate={cardControls}
                                            variants={cardMotionVariants}
                                            whileTap={canInteractWithCard ? { scale: 0.97 } : undefined}
                                            transition={{ type: "spring", stiffness: 200, damping: 22 }}
                                            ref={studyCardRef}
                                            drag="x"
                                            dragConstraints={{ left: 0, right: 0 }}
                                            dragElastic={0.3}
                                            dragMomentum
                                            onDragStart={canInteractWithCard ? handleDragStart : undefined}
                                            onDragEnd={canInteractWithCard ? handleDragEnd : undefined}
                                            style={{
                                                width: isMobile ? "100%" : "300px",
                                                maxWidth: "320px",
                                                ...cardClickableStyle,
                                                x: dragX,
                                                rotate: dragRotate,
                                                opacity: dragOpacity,
                                                position: "relative",
                                                zIndex: 20,
                                            }}
                                        >
                                            <BinderCard
                                                key={currentCard?.id ?? `card-${currentIndex}`}
                                                card={currentCard}
                                                subdecks={activeDeckSubdecks}
                                                isMobile={isMobile}
                                                isCurrent
                                                variant="study"
                                                paddingTop={isMobile ? "150%" : "175%"}
                                                className={cardAnimationClass}
                                            >
                                                <div className="balatro-card-title">{currentCard.front || "CartaDato"}</div>
                                                <div className="balatro-card-help">Pulsa para ver el dato</div>
                                            </BinderCard>
                                        </motion.div>
                                    </div>
                                </div>
                            ) : (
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
                                        {nachoModeEnabled && (
                                            <div className="nacho-timer-wrapper">
                                                <div className="nacho-timer-bar">
                                                    <div
                                                        className={`nacho-timer-fill${nachoPhase !== "calm" ? ` nacho-fill-${nachoPhase}` : ""}`}
                                                        style={{
                                                            width: `${Math.max(
                                                                0,
                                                                Math.min(100, (nachoTimeLeft / 60) * 100)
                                                            )}%`,
                                                        }}
                                                    />
                                                </div>
                                                <div className="nacho-timer-text">
                                                    {`${String(Math.floor(nachoTimeLeft / 60)).padStart(2, "0")}:${String(
                                                        nachoTimeLeft % 60
                                                    ).padStart(2, "0")}`}
                                                </div>
                                            </div>
                                        )}
                                        <motion.div
                                            key={currentCard?.id ?? `card-${currentIndex}`}
                                            className={canInteractWithCard ? "study-card-clickable" : undefined}
                                            role={canInteractWithCard ? "button" : undefined}
                                            tabIndex={canInteractWithCard ? 0 : undefined}
                                            onClick={canInteractWithCard ? handleCardClick : undefined}
                                            onKeyDown={
                                                canInteractWithCard
                                                    ? (e) => {
                                                        if (e.key === "Enter" || e.key === " ") {
                                                            e.preventDefault();
                                                            handleCardClick();
                                                        }
                                                    }
                                                    : undefined
                                            }
                                            onHoverStart={canInteractWithCard ? () => setIsCardHover(true) : undefined}
                                            onHoverEnd={canInteractWithCard ? () => setIsCardHover(false) : undefined}
                                            animate={cardControls}
                                            variants={cardMotionVariants}
                                            whileTap={canInteractWithCard ? { scale: 0.97 } : undefined}
                                            transition={{ type: "spring", stiffness: 200, damping: 22 }}
                                            ref={studyCardRef}
                                            drag="x"
                                            dragConstraints={{ left: 0, right: 0 }}
                                            dragElastic={0.3}
                                            dragMomentum
                                            onDragStart={canInteractWithCard ? handleDragStart : undefined}
                                            onDragEnd={canInteractWithCard ? handleDragEnd : undefined}
                                            style={{
                                                width: isMobile ? "100%" : "300px",
                                                maxWidth: "320px",
                                                ...cardClickableStyle,
                                                x: dragX,
                                                rotate: dragRotate,
                                                opacity: dragOpacity,
                                                position: "relative",
                                                zIndex: 20,
                                            }}
                                        >
                                            <BinderCard
                                                key={currentCard?.id ?? `card-${currentIndex}`}
                                                card={currentCard}
                                                subdecks={activeDeckSubdecks}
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
                            )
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
                        <div style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
                            <button
                                type="button"
                                className={`nacho-toggle ${nachoModeEnabled ? "nacho-on" : "nacho-off"}`}
                                onClick={() => onToggleNachoMode?.()}
                                aria-pressed={nachoModeEnabled}
                                title="Modo Nacho: 60s + autoevaluación automática"
                            >
                                💣
                            </button>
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
                                    {Array.isArray(activeDeckSubdecks) && activeDeckSubdecks.length > 0 && (
                                        <div style={{ marginTop: "0.45rem" }}>
                                            <div style={{ ...controlLabelStyle, marginBottom: "0.2rem" }}>Submazo</div>
                                            <select
                                                value={selectedSubdeckId || ""}
                                                onChange={(e) => setSelectedSubdeckId(e.target.value)}
                                                style={selectStyle}
                                            >
                                                <option value="">Cualquiera</option>
                                                {activeDeckSubdecks.map((sd) => (
                                                    <option key={sd.id} value={sd.id}>
                                                        {sd.name}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    )}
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
                                <div
                                    style={{
                                        ...controlCardStyle,
                                        background: "linear-gradient(180deg, rgba(255,255,255,0.95), rgba(243,246,255,0.95))",
                                        borderRadius: "18px",
                                        padding: "0.85rem 0.95rem",
                                        border: `1px solid ${colors.border}`,
                                        boxShadow: "0 12px 26px rgba(15,23,42,0.06)",
                                    }}
                                >
                                    <div
                                        style={{
                                            fontSize: "0.72rem",
                                            letterSpacing: "0.08em",
                                            fontWeight: 700,
                                            textTransform: "uppercase",
                                            color: colors.textLight,
                                            marginBottom: "0.35rem",
                                        }}
                                    >
                                        Filtros por etiqueta
                                    </div>
                                    <div className="study-filter-group">
                                        <div style={{ marginBottom: "0.4rem" }}>
                                            <select
                                                value=""
                                                onChange={(e) => {
                                                    const val = e.target.value;
                                                    if (val) {
                                                        toggleLabelFilter(val);
                                                    }
                                                }}
                                                style={{ ...selectStyle, width: "100%" }}
                                            >
                                                <option value="">Selecciona una etiqueta...</option>
                                                {CARD_LABELS.map((label) => (
                                                    <option key={label.id} value={label.id}>
                                                        {label.label}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                        {Array.isArray(labelFilters) && labelFilters.length > 0 && (
                                            <div style={{ marginTop: "0.35rem" }}>
                                                <button
                                                    type="button"
                                                    className="filter-tag active"
                                                    onClick={() => setLabelFilters([])}
                                                >
                                                    Limpiar filtros ({labelFilters.length})
                                                </button>
                                            </div>
                                        )}
                                    </div>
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
                                <span style={summaryStatValueStyle}>{totalCards}</span>
                            </div>
                            <div style={summaryStatItemStyle}>
                                <span style={summaryStatLabelStyle}>CartasDato vistas</span>
                                <span style={summaryStatValueStyle}>{dataCardsViewed ?? 0}</span>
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
                                position: "relative",
                            }}
                        >
                                {binderVisibleCards.map((card) => {
                                    const seen = seenCardIds.has(card.id);
                                    const quality = cardQualities[card.id];
                                    const isCurrent = currentCard && card.id === currentCard.id;
                                    let bgColor;
                                    if (quality === 5) {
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
                                                    boxShadow: isCurrent
                                                        ? "0 0 0 2px rgba(167,139,250,0.9)"
                                                        : "none",
                                                    color: "transparent",
                                                }}
                                            />
                                        </div>
                                    );
                                })}

                                {binderExtraCount > 0 && (
                                    <div
                                        key="extra-slot"
                                        className="binder-slot binder-slot--extra"
                                        style={{
                                            ...miniBinderCardStyle,
                                            cursor: "pointer",
                                        }}
                                        role="button"
                                        tabIndex={0}
                                        aria-label={`Ver ${binderExtraCount} cartas adicionales`}
                                        onClick={() => setIsExtraExpanded(true)}
                                        onKeyDown={(e) => {
                                            if (e.key === "Enter" || e.key === " ") {
                                                e.preventDefault();
                                                setIsExtraExpanded(true);
                                            }
                                        }}
                                    >
                                        <div
                                            style={{
                                                ...miniBinderCardInnerStyle,
                                                background: "linear-gradient(135deg, #111827, #020617)",
                                                color: "#e5e7eb",
                                                display: "flex",
                                                alignItems: "center",
                                                justifyContent: "center",
                                                fontWeight: 800,
                                                transition: "transform 0.15s ease, box-shadow 0.15s ease",
                                            }}
                                        >
                                            +{binderExtraCount}
                                        </div>
                                    </div>
                                )}
                        </div>
                        {binderExtraCount > 0 && isExtraExpanded && (
                            <motion.div
                                aria-label="Cartas restantes del mazo"
                                style={{
                                    position: "fixed",
                                    inset: 0,
                                    background: "rgba(8,12,26,0.78)",
                                    zIndex: 40,
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    padding: "1rem",
                                }}
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                onClick={() => setIsExtraExpanded(false)}
                            >
                                <motion.div
                                    style={{
                                        background: "#0b1224",
                                        borderRadius: "16px",
                                        border: `1px solid ${colors.border}`,
                                        boxShadow: "0 20px 40px rgba(0,0,0,0.35)",
                                        width: "100%",
                                        maxWidth: "920px",
                                        maxHeight: "80vh",
                                        padding: "0.75rem",
                                        display: "flex",
                                        flexDirection: "column",
                                        gap: "0.5rem",
                                        overflow: "hidden",
                                    }}
                                    initial={{ scale: 0.96, y: 12, opacity: 0 }}
                                    animate={{ scale: 1, y: 0, opacity: 1 }}
                                    exit={{ scale: 0.96, y: 12, opacity: 0 }}
                                    transition={{ type: "spring", stiffness: 260, damping: 24 }}
                                    onClick={(e) => e.stopPropagation()}
                                >
                                    <div
                                        style={{
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "space-between",
                                            gap: "0.75rem",
                                        }}
                                    >
                                        <div style={{ fontWeight: 800, color: "#e5e7eb" }}>
                                            Cartas restantes (+{binderExtraCount})
                                        </div>
                                        <button
                                            type="button"
                                            className="study-btn secondary"
                                            style={{ ...getButtonStyle("secondary"), padding: "0.4rem 0.7rem" }}
                                            onClick={() => setIsExtraExpanded(false)}
                                        >
                                            Cerrar
                                        </button>
                                    </div>
                                    <div
                                        style={{
                                            flex: 1,
                                            minHeight: "220px",
                                            maxHeight: "60vh",
                                            overflowY: "auto",
                                            display: "grid",
                                            gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
                                            gap: "0.6rem",
                                            paddingRight: "0.25rem",
                                        }}
                                    >
                                        {binderExtraCards.map((card) => {
                                            const seen = seenCardIds.has(card.id);
                                            const quality = cardQualities[card.id];
                                            const isCurrent = currentCard && card.id === currentCard.id;
                                            let bgColor;
                                            if (quality === 5) {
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
                                                >
                                                    <div
                                                        style={{
                                                            ...miniBinderCardInnerStyle,
                                                            background: bgColor,
                                                            boxShadow: isCurrent
                                                                ? "0 0 0 2px rgba(167,139,250,0.9)"
                                                                : "none",
                                                            color: "transparent",
                                                        }}
                                                    />
                                                </div>
                                            );
                                        })}
                                    </div>
                                </motion.div>
                            </motion.div>
                        )}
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

            <DataCardPopup
                isOpen={isDataCardOpen}
                title={currentCard?.front}
                content={currentCard?.dataContent}
                onClose={handleCloseDataCard}
                card={currentCard}
            />
        </>
    );
}
export default memo(StudyView);
