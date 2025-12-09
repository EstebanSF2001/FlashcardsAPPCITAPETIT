import React, { memo, useEffect, useRef, useState } from "react";
import { motion, useAnimation, useMotionValue, useTransform, AnimatePresence } from "framer-motion";
import { colors, layoutStyles, controlCardStyle, controlLabelStyle, selectStyle, buttonStyles } from "./theme";
import GlepReaction from "./GlepReaction";
import BinderCard from "./BinderCard";
import { Clock, Book, BarChart2 } from "lucide-react";

function StudyView({
    isMobile,
    currentCard,
    currentIndex,
    studyCardsLength,
    reactionGifSrc,
    assetBase,
    reactionState,
    reactionMessage,
    questionNode,
    interactionNode,
    nachoModeEnabled,
    onToggleNachoMode,
    onNachoTimeout,
    registerNachoControls,
    nachoAutoGradeResult,
    controlsOpen,
    activeDeckId,
    setActiveDeckId,
    decks,
    activeDeckSubdecks,
    mode,
    setMode,
    goToNextCard,
    onCheckAnswer,
    studiedToday,
    dueCount,
    modeOptions,
    activeTagFilter,
    setActiveTagFilter,
    availableTags,
    showHint,
    setShowHint,
    sessionStats = { seen: 0, correct: 0, partial: 0, incorrect: 0 }
}) {
    // --- Animation & Drag Logic ---
    const [isCardHover, setIsCardHover] = useState(false);
    const [isDraggingCard, setIsDraggingCard] = useState(false);
    const cardControls = useAnimation();
    const dragX = useMotionValue(0);

    const SWIPE_OFFSET_THRESHOLD = 120; // Reduced from 160
    const SWIPE_VELOCITY_THRESHOLD = 600; // Reduced from 800

    // --- Nacho Timer Logic ---
    const [nachoTimeLeft, setNachoTimeLeft] = useState(60);
    const [nachoTimerRunning, setNachoTimerRunning] = useState(false);
    const [nachoHasEvaluated, setNachoHasEvaluated] = useState(false);
    const nachoIntervalRef = useRef(null);

    // Existing Logic for Nacho Mode (Keep as is)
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
        const id = setInterval(() => {
            setNachoTimeLeft((prev) => {
                const next = Math.max(0, prev - 1);
                if (next <= 0) {
                    clearInterval(id);
                    setNachoTimerRunning(false);
                    setNachoHasEvaluated(true);
                    onNachoTimeout?.();
                    return 0;
                }
                return next;
            });
        }, 1000);
        nachoIntervalRef.current = id;
        return () => clearInterval(id);
    }, [nachoModeEnabled, nachoTimerRunning, nachoHasEvaluated, onNachoTimeout]);

    // Card Animation Effects
    const cardMotionVariants = {
        idle: { x: 0, rotate: 0, scale: 1 },
        hover: {
            x: [-3, 3, -3],
            rotate: [-0.6, 0.6, -0.6],
            scale: 1,
            transition: { duration: 2.4, repeat: Infinity, ease: "easeInOut" },
        },
    };

    useEffect(() => {
        if (isDraggingCard) return;
        // Simple idle animation if wanted, currently static/hover based
        cardControls.start(isCardHover ? "hover" : "idle");
    }, [cardControls, isCardHover, isDraggingCard]);

    // Handle Drag
    const handleDragStart = () => setIsDraggingCard(true);
    const handleDragEnd = async (_event, info) => {
        const offsetX = info.offset.x;
        const velocityX = info.velocity.x;
        const hasSwiped = Math.abs(offsetX) > SWIPE_OFFSET_THRESHOLD || Math.abs(velocityX) > SWIPE_VELOCITY_THRESHOLD;
        setIsDraggingCard(false);
        setIsCardHover(false);
        cardControls.stop();

        if (!hasSwiped) {
            await cardControls.start({ x: 0, rotate: 0, opacity: 1, transition: { type: "spring", stiffness: 280, damping: 26 } });
            dragX.set(0);
            return;
        }

        // Swipe card away
        const direction = offsetX > 0 ? 1 : -1;
        cardControls.start({
            x: direction * window.innerWidth,
            opacity: 0,
            rotate: direction * 10,
            scale: 0.97,
            transition: { duration: 0.22, ease: "easeInOut" },
        }).catch(() => { });

        // Trigger next card
        if (goToNextCard) goToNextCard();

        dragX.set(0);
    };

    // Reset card appearance on card change
    useEffect(() => {
        cardControls.stop();
        dragX.set(0);
        cardControls.set({ x: 0, rotate: 0, opacity: 0, scale: 0.98 });
        cardControls.start({ x: 0, rotate: 0, opacity: 1, scale: 1, transition: { duration: 0.24, ease: "easeOut" } }).catch(() => { });
    }, [cardControls, currentCard?.id, dragX]);

    // --- Layout Styles ---

    const containerGridStyle = {
        display: "grid",
        gridTemplateColumns: isMobile ? "1fr" : "320px 1fr 300px",
        gridTemplateAreas: isMobile
            ? "'stats' 'card' 'interaction'"
            : "'interaction card stats'",
        gap: "0.75rem", // Compacted from 1.5rem
        minHeight: isMobile ? "100dvh" : "80vh",
        width: "100%",
        alignItems: "start",
        paddingTop: "0.5rem", // Compacted from 1rem
    };

    const leftColumnStyle = {
        gridArea: "interaction",
        display: "flex",
        flexDirection: "column",
        gap: "0.5rem", // Compacted from 1rem
    };

    const centerColumnStyle = {
        gridArea: "card",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "flex-start",
        minHeight: "350px", // Reduced from 400px
        width: "100%",
        maxWidth: "500px", // Slightly reduced max width for compactness
        margin: "0 auto",
    };

    const rightColumnStyle = {
        gridArea: "stats",
        display: "flex",
        flexDirection: "column",
        gap: "0.5rem", // Compacted from 1rem
    };

    // Wrapper for Interaction box
    const interactionWrapperStyle = {
        backgroundColor: "#ffffff",
        borderRadius: "20px", // Slightly smaller radius
        padding: "1rem", // Compacted from 1.5rem
        boxShadow: "0 10px 40px -10px rgba(0,0,0,0.08), 0 0 0 1px rgba(0,0,0,0.03)",
        display: "flex",
        flexDirection: "column",
        gap: "0.75rem", // Compacted from 1rem
    };

    const glepContainerStyle = {
        display: "flex",
        justifyContent: "center",
        marginBottom: "0rem",
    };

    // --- Helpers ---
    const canInteractWithCard = Boolean(onCheckAnswer);
    const isDataCard = currentCard?.type === "cartadato";
    const reactionGifFull = reactionGifSrc ? `${assetBase}${reactionGifSrc}` : null;

    if (!currentCard) {
        return (
            <div style={{ textAlign: "center", padding: "4rem", color: colors.muted }}>
                <p>No hay tarjetas disponibles en este mazo.</p>
                <p style={{ fontSize: "0.9rem" }}>Prueba a importar preguntas o selecciona otro mazo.</p>
            </div>
        );
    }

    // --- Render ---

    // 1. Interaction Column Content (Left)
    const InteractionColumn = (
        <div style={leftColumnStyle}>
            {/* 1.1 Glep / Reaction */}
            <div style={interactionWrapperStyle}>
                {reactionGifFull && (
                    <div style={glepContainerStyle}>
                        <GlepReaction
                            reactionState={reactionState}
                            gifSrc={reactionGifFull}
                            message={reactionMessage}
                            isMobile={isMobile}
                            variant="sticker"
                        />
                    </div>
                )}

                {/* 1.2 Card Meta Info (Deck / Timer) */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.8rem", color: colors.textLight, paddingBottom: "0.5rem", borderBottom: `1px solid ${colors.border}` }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                        <Book size={14} />
                        <span style={{ maxWidth: "120px", overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>
                            {decks.find(d => d.id === activeDeckId)?.name || "Mazo"}
                        </span>
                    </div>
                    {nachoModeEnabled && (
                        <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", color: nachoTimeLeft < 10 ? "#ef4444" : colors.primary, fontWeight: 700 }}>
                            <Clock size={14} />
                            <span>{nachoTimeLeft}s</span>
                        </div>
                    )}
                </div>

                {/* 1.3 Interaction Input / Buttons */}
                <div className="study-interaction-content">
                    {interactionNode}
                </div>
            </div>
        </div>
    );

    // 2. Center Column Content (Question / Card)
    const CenterColumn = (
        <div style={centerColumnStyle}>
            <motion.div
                key={currentCard.id}
                animate={cardControls}
                variants={cardMotionVariants}
                style={{ width: "100%", maxWidth: "480px", position: "relative", zIndex: 10, willChange: "transform, opacity" }}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.1}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
            >
                <BinderCard
                    card={currentCard}
                    subdecks={activeDeckSubdecks}
                    isMobile={isMobile}
                    isCurrent
                    variant="study"
                    paddingTop="140%" // Slightly taller aspect
                    className={`study-card-main ${reactionState === "happy" || reactionState === "clapping" ? "glow-success" : ""}`}
                    onClick={onCheckAnswer}
                >
                    {/* The Question Node IS the content of the card */}
                    {questionNode}
                </BinderCard>
            </motion.div>
        </div>
    );

    // 3. Right Column Content (Stats)
    const RightColumn = (
        <div style={rightColumnStyle}>
            {/* Stats Panel */}
            <div style={{
                backgroundColor: "#f8fafc",
                borderRadius: "16px", // Slightly less rounded
                padding: "0.85rem", // Compact padding
                border: `1px solid ${colors.border}`,
                display: "flex",
                flexDirection: "column",
                gap: "0.75rem" // Compact gap
            }}>
                <h3 style={{ margin: 0, fontSize: "1rem", fontWeight: 700, display: "flex", alignItems: "center", gap: "0.5rem", color: colors.text }}>
                    <BarChart2 size={18} /> Progreso
                </h3>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.8rem" }}>
                    <div style={{ backgroundColor: "white", padding: "0.8rem", borderRadius: "12px", border: `1px solid ${colors.border}`, textAlign: "center" }}>
                        <div style={{ fontSize: "1.5rem", fontWeight: 800, color: colors.primary }}>{studiedToday}</div>
                        <div style={{ fontSize: "0.75rem", color: colors.textLight }}>Estudiadas hoy</div>
                    </div>
                    <div style={{ backgroundColor: "white", padding: "0.8rem", borderRadius: "12px", border: `1px solid ${colors.border}`, textAlign: "center" }}>
                        <div style={{ fontSize: "1.5rem", fontWeight: 800, color: "#f59e0b" }}>{dueCount}</div>
                        <div style={{ fontSize: "0.75rem", color: colors.textLight }}>Pendientes</div>
                    </div>
                </div>

                {/* Session Breakdown using sessionStats */}
                <div style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "0.6rem",
                    padding: "0.75rem",
                    backgroundColor: "rgba(248, 250, 252, 0.7)",
                    borderRadius: "12px",
                    border: "1px solid #e2e8f0"
                }}>
                    {/* Seen / Remaining */}
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.85rem", color: colors.text }}>
                        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                            <span style={{ fontSize: "0.7rem", color: colors.muted, textTransform: "uppercase", fontWeight: 700 }}>Vistas</span>
                            <span style={{ fontSize: "1.1rem", fontWeight: 700, color: colors.text }}>{sessionStats.seen}</span>
                        </div>
                        <div style={{ height: "24px", width: "1px", backgroundColor: "#cbd5e1" }}></div>
                        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                            <span style={{ fontSize: "0.7rem", color: colors.muted, textTransform: "uppercase", fontWeight: 700 }}>Restan</span>
                            {/* Remaining is total - seen? Or total - current index? */}
                            {Math.max(0, studyCardsLength - sessionStats.seen)}
                        </div>
                    </div>

                    {/* Progress Bar */}
                    {sessionStats.seen > 0 && (
                        <div style={{ display: "flex", height: "6px", borderRadius: "99px", overflow: "hidden", width: "100%", backgroundColor: "#e2e8f0" }}>
                            <div style={{ width: `${(sessionStats.correct / sessionStats.seen) * 100}%`, background: "#22c55e" }} />
                            <div style={{ width: `${(sessionStats.partial / sessionStats.seen) * 100}%`, background: "#f59e0b" }} />
                            <div style={{ width: `${(sessionStats.incorrect / sessionStats.seen) * 100}%`, background: "#ef4444" }} />
                        </div>
                    )}

                    {/* Grading Counts */}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0.4rem" }}>
                        <div style={{
                            display: "flex", alignItems: "center", justifyContent: "center", gap: "0.3rem",
                            backgroundColor: "#dcfce7", color: "#166534", padding: "0.3rem", borderRadius: "8px", fontSize: "0.8rem", fontWeight: 600
                        }}>
                            <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#22c55e" }} />
                            {sessionStats.correct}
                        </div>
                        <div style={{
                            display: "flex", alignItems: "center", justifyContent: "center", gap: "0.3rem",
                            backgroundColor: "#fef3c7", color: "#854d0e", padding: "0.3rem", borderRadius: "8px", fontSize: "0.8rem", fontWeight: 600
                        }}>
                            <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#f59e0b" }} />
                            {sessionStats.partial}
                        </div>
                        <div style={{
                            display: "flex", alignItems: "center", justifyContent: "center", gap: "0.3rem",
                            backgroundColor: "#fee2e2", color: "#991b1b", padding: "0.3rem", borderRadius: "8px", fontSize: "0.8rem", fontWeight: 600
                        }}>
                            <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#ef4444" }} />
                            {sessionStats.incorrect}
                        </div>
                    </div>
                </div>

                <div style={{ fontSize: "0.75rem", color: colors.muted, textAlign: "center", marginTop: "0.25rem" }}>
                    Posición {currentIndex + 1} de {studyCardsLength}
                </div>

                <hr style={{ margin: 0, borderTop: `1px solid ${colors.border}` }} />

                {/* Controls Toggles */}
                <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                    <div style={{ fontSize: "0.8rem", fontWeight: 600, color: colors.textLight, textTransform: "uppercase" }}>Configuración</div>
                    <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", justifyContent: "space-between" }}>
                        <span style={{ fontSize: "0.9rem", color: colors.text }}>Modo Nacho (60s)</span>
                        <button
                            type="button"
                            className={`nacho-toggle ${nachoModeEnabled ? "nacho-on" : "nacho-off"}`}
                            onClick={() => onToggleNachoMode?.()}
                            style={{ transform: "scale(0.8)" }}
                        >
                            💣
                        </button>
                    </div>
                    {/* Hint Button (Added Next to Nacho) */}
                    {currentCard?.hint && (
                        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", justifyContent: "space-between" }}>
                            <span style={{ fontSize: "0.9rem", color: colors.text }}>Mostrar Pista</span>
                            <button
                                type="button"
                                className={`nacho-toggle ${showHint ? "nacho-on" : "nacho-off"}`}
                                onClick={() => setShowHint?.(!showHint)}
                                style={{
                                    transform: "scale(0.8)",
                                    // Custom colors for Hint in 'active' state if desired, otherwise inherits nacho colors
                                    ...(showHint ? {
                                        background: "radial-gradient(circle at 30% 30%, #fef3c7, #fde047)",
                                        borderColor: "rgba(234, 179, 8, 0.7)",
                                        boxShadow: "0 0 0 2px rgba(234, 179, 8, 0.3), 0 14px 26px rgba(234, 179, 8, 0.25)",
                                        color: "#854d0e"
                                    } : {})
                                }}
                            >
                                💡
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Session Config Panel (New) */}
            {
                (!isMobile || controlsOpen) && (
                    <div style={{
                        backgroundColor: "white",
                        borderRadius: "16px",
                        padding: "0.6rem", // Even less padding
                        border: `1px solid ${colors.border}`,
                        display: "flex",
                        flexDirection: "column",
                        gap: "0.5rem" // Tighter gap between sections
                    }}>
                        <div style={{ fontSize: "0.75rem", fontWeight: 700, color: colors.textLight, textTransform: "uppercase", paddingLeft: "0.2rem" }}>
                            Configuración
                        </div>

                        {/* Generic Deck Switcher */}
                        <div style={{ ...controlCardStyle, padding: "0.4rem 0.5rem", borderRadius: "10px", boxShadow: "none", border: "1px solid #e2e8f0" }}>
                            <div style={{ ...controlLabelStyle, fontSize: "0.65rem", marginBottom: "0.2rem" }}>Mazo Activo</div>
                            <select
                                value={activeDeckId}
                                onChange={(e) => setActiveDeckId(e.target.value)}
                                style={{ ...selectStyle, width: "100%", padding: "0.35rem", fontSize: "0.85rem", marginTop: "0" }}
                            >
                                {decks.map((deck) => (
                                    <option key={deck.id} value={deck.id}>
                                        {deck.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Tag Filter */}
                        <div style={{ ...controlCardStyle, padding: "0.4rem 0.5rem", borderRadius: "10px", boxShadow: "none", border: "1px solid #e2e8f0" }}>
                            <div style={{ ...controlLabelStyle, fontSize: "0.65rem", marginBottom: "0.2rem" }}>Filtrar por Etiqueta</div>
                            <select
                                value={activeTagFilter}
                                onChange={(e) => setActiveTagFilter(e.target.value)}
                                style={{ ...selectStyle, width: "100%", padding: "0.35rem", fontSize: "0.85rem", marginTop: "0" }}
                                disabled={!availableTags || availableTags.length === 0}
                            >
                                <option value="">Todas las etiquetas</option>
                                {availableTags && availableTags.map((tag) => (
                                    <option key={tag} value={tag}>
                                        {tag}
                                    </option>
                                ))}
                            </select>
                            {(!availableTags || availableTags.length === 0) && (
                                <div style={{ fontSize: "0.7rem", color: colors.muted, marginTop: "0.15rem" }}>
                                    Sin etiquetas
                                </div>
                            )}
                        </div>

                        {/* Study Mode Switcher */}
                        <div style={{ ...controlCardStyle, padding: "0.4rem 0.5rem", borderRadius: "10px", boxShadow: "none", border: "1px solid #e2e8f0" }}>
                            <div style={{ ...controlLabelStyle, fontSize: "0.65rem", marginBottom: "0.2rem" }}>Modo de Estudio</div>
                            <select
                                value={mode}
                                onChange={(e) => setMode(e.target.value)}
                                style={{ ...selectStyle, width: "100%", padding: "0.35rem", fontSize: "0.85rem", marginTop: "0" }}
                            >
                                {modeOptions && modeOptions.map((m) => (
                                    <option key={m.id} value={m.id}>
                                        {m.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                )
            }
        </div >
    );

    return (
        <div style={containerGridStyle}>
            {InteractionColumn}
            {CenterColumn}
            {RightColumn}
        </div>
    );
}

export default memo(StudyView);
