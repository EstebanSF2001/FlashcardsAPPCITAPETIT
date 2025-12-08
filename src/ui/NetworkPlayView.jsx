import React, { useState, useEffect, useMemo, useRef } from "react";
import { X, ArrowLeft, Maximize2, RotateCw, CheckCircle2, AlertCircle, XCircle, Send } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { colors } from "./theme";
import { computeAnswerSimilarity, highlightMatches } from "../utils/textUtils";

function NetworkPlayView({ network, allCards = [], onBack, assetBase = "/" }) {
    const [selectedCardId, setSelectedCardId] = useState(null);
    const [modalStep, setModalStep] = useState("question"); // "question" | "answer"
    const [gameState, setGameState] = useState({}); // { [cardId]: { visited: boolean, rating: number, color: string } }
    const [connections, setConnections] = useState([]); // Array of { from: {x,y}, to: {x,y}, id: string }
    const [isCompleted, setIsCompleted] = useState(false);

    // Written mode state
    const [userAnswer, setUserAnswer] = useState("");
    const [feedback, setFeedback] = useState(null);

    // Constants for colors
    const RATE_COLORS = {
        1: "#ef4444", // Red - Mal
        3: "#eab308", // Yellow - Regular
        5: "#22c55e", // Green - Bien
    };

    // Dimensions for calculation
    const CARD_WIDTH = 70;
    const CARD_HEIGHT = 100;
    const HALF_W = CARD_WIDTH / 2;
    const HALF_H = CARD_HEIGHT / 2;

    // Resolve card objects from IDs
    const networkCards = useMemo(() => {
        if (!network?.cardIds) return [];
        return network.cardIds
            .map((id) => allCards.find((c) => c.id === id))
            .filter(Boolean);
    }, [network, allCards]);

    // Generate random non-overlapping positions for stars/cards
    // Generate random non-overlapping positions for stars/cards
    const [stars, setStars] = useState([]);

    useEffect(() => {
        if (networkCards.length === 0) {
            setStars([]);
            return;
        }

        const positions = [];
        const newStars = networkCards.map((card) => {
            let x, y, attempts = 0;
            let collision = true;

            while (collision && attempts < 100) {
                x = Math.random() * 80 + 10; // Keep slightly away from edges
                y = Math.random() * 70 + 15;

                collision = positions.some(p => {
                    const dx = p.x - x;
                    const dy = p.y - y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    return dist < 9; // Min distance
                });
                attempts++;
            }

            const position = { x, y };
            positions.push(position);

            return {
                card,
                ...position,
                id: card.id,
                rotation: Math.random() * 40 - 20, // Random tilt
                size: 70, // Base size for card thumbnail
                delay: Math.random() * 1,
            };
        });
        setStars(newStars);
    }, [networkCards]);

    // Decor stars state
    const [decorStars, setDecorStars] = useState([]);
    useEffect(() => {
        setDecorStars(Array.from({ length: 40 }).map((_, i) => ({
            id: i,
            left: Math.random() * 100 + "%",
            top: Math.random() * 100 + "%",
            width: Math.random() * 2 + 1,
            height: Math.random() * 2 + 1,
            opacity: Math.random() * 0.3 + 0.1,
        })));
    }, []);

    // Reset modal step when opening a new card
    useEffect(() => {
        if (selectedCardId) {
            setModalStep("question");
            setUserAnswer("");
            setFeedback(null);
        }
    }, [selectedCardId]);

    // Check victory
    useEffect(() => {
        if (networkCards.length > 0 && Object.keys(gameState).length === networkCards.length) {
            setIsCompleted(true);
        }
    }, [gameState, networkCards]);

    const handleCardClick = (id) => {
        if (isCompleted) return;
        setSelectedCardId(id);
    };

    const handleCheck = () => {
        if (!selectedCardId) return;
        const card = networkCards.find(c => c.id === selectedCardId);
        if (!card) return;

        // Compute similarity
        const result = computeAnswerSimilarity(card.back, userAnswer);
        setFeedback(result);
        setModalStep("answer");
    };

    const handleRate = (rating) => {
        if (!selectedCardId) return;

        const currentStar = stars.find(s => s.id === selectedCardId);
        const color = RATE_COLORS[rating];

        // Update game state
        setGameState(prev => ({
            ...prev,
            [selectedCardId]: { visited: true, rating, color }
        }));

        // Find next destination
        const unvisited = stars.filter(s => s.id !== selectedCardId && !gameState[s.id]);

        // Close current modal
        setSelectedCardId(null);

        if (unvisited.length > 0) {
            const nextStar = unvisited[Math.floor(Math.random() * unvisited.length)];

            // Add connection
            const newConnection = {
                id: `conn-${selectedCardId}-${nextStar.id}`,
                from: { x: currentStar.x, y: currentStar.y },
                to: { x: nextStar.x, y: nextStar.y }
            };
            setConnections(prev => [...prev, newConnection]);

            // Auto travel with delay
            setTimeout(() => {
                setSelectedCardId(nextStar.id);
            }, 1200);
        }
    };

    const selectedCard = useMemo(
        () => networkCards.find((c) => c.id === selectedCardId),
        [networkCards, selectedCardId]
    );

    // Constants for card images
    // Ensure assetBase doesn't have double slashes if it ends with / and path starts with /
    const base = assetBase.endsWith("/") ? assetBase.slice(0, -1) : assetBase;
    const CARD_BACK_IMG = `${base}/fondo/cartaroja.png`;
    const CARD_FRONT_IMG = `${base}/fondo/Cartaazul.png`;

    return (
        <div
            style={{
                position: "fixed",
                inset: 0,
                backgroundColor: "#0f172a",
                zIndex: 50,
                overflow: "hidden",
                color: "#fff",
                fontFamily: "Inter, sans-serif",
                perspective: "1000px"
            }}
        >
            {/* Background Decor Stars */}
            {decorStars.map((ds) => (
                <div
                    key={ds.id}
                    style={{
                        position: "absolute",
                        left: ds.left,
                        top: ds.top,
                        width: ds.width,
                        height: ds.height,
                        borderRadius: "50%",
                        backgroundColor: "#fff",
                        opacity: ds.opacity,
                        pointerEvents: "none",
                    }}
                />
            ))}

            {/* Lines / Constellations Layer */}
            <svg
                style={{
                    position: "absolute",
                    inset: 0,
                    width: "100%",
                    height: "100%",
                    pointerEvents: "none",
                    zIndex: 0
                }}
            >
                <AnimatePresence>
                    {connections.map(conn => (
                        <motion.line
                            key={conn.id}
                            x1={`calc(${conn.from.x}% + ${HALF_W}px)`}
                            y1={`calc(${conn.from.y}% + ${HALF_H}px)`}
                            x2={`calc(${conn.to.x}% + ${HALF_W}px)`}
                            y2={`calc(${conn.to.y}% + ${HALF_H}px)`}
                            stroke="rgba(255, 255, 255, 0.4)"
                            strokeWidth="3"
                            strokeDasharray="5 5"
                            initial={{ pathLength: 0, opacity: 0 }}
                            animate={{ pathLength: 1, opacity: 1 }}
                            transition={{ duration: 1.0, ease: "easeInOut" }}
                        />
                    ))}
                </AnimatePresence>
            </svg>

            {/* HUD */}
            <div
                style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    right: 0,
                    padding: "1rem",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    zIndex: 60,
                    pointerEvents: "none",
                }}
            >
                <button
                    onClick={onBack}
                    style={{
                        background: "rgba(255,255,255,0.1)",
                        border: "none",
                        borderRadius: "50%",
                        width: "40px",
                        height: "40px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#fff",
                        cursor: "pointer",
                        pointerEvents: "auto",
                        backdropFilter: "blur(4px)",
                    }}
                >
                    <ArrowLeft size={20} />
                </button>

                <div style={{
                    background: "rgba(0,0,0,0.5)",
                    padding: "0.5rem 1rem",
                    borderRadius: "20px",
                    backdropFilter: "blur(4px)",
                }}>
                    <h2 style={{ margin: 0, fontSize: "1rem", fontWeight: 600 }}>
                        {network?.name || "El Firmamento"}
                    </h2>
                </div>
                <div style={{ width: 40 }} />
            </div>

            {/* Interactive Cards (Floating) */}
            <div style={{ position: "relative", width: "100%", height: "100%", zIndex: 10 }}>
                {stars.map((star) => {
                    const state = gameState[star.id];
                    const isVisited = !!state?.visited;
                    const isSelected = selectedCardId === star.id;

                    return (
                        <motion.div
                            key={star.id}
                            layoutId={`card-container-${star.id}`}
                            initial={{ opacity: 0, scale: 0 }}
                            animate={{
                                opacity: isSelected ? 0 : 1, // Hide original when selected (modal takes over)
                                scale: isSelected ? 1 : 1,
                                x: "-50%",
                                y: "-50%"
                            }}
                            transition={{ duration: 0.5 }}
                            style={{
                                position: "absolute",
                                left: `${star.x}%`,
                                top: `${star.y}%`,
                                width: "70px",
                                height: "100px", // Standard card aspect ratio approx
                                cursor: "pointer",
                                transformOrigin: "center center",
                            }}
                            onClick={() => handleCardClick(star.id)}
                        >
                            {/* The floating card content */}
                            <motion.div
                                style={{ width: "100%", height: "100%", position: "relative" }}
                                animate={{ rotate: star.rotation }}
                                whileHover={{ scale: 1.1, rotate: 0, zIndex: 20 }}
                            >
                                <img
                                    src={CARD_BACK_IMG}
                                    alt="Card Back"
                                    style={{
                                        width: "100%",
                                        height: "100%",
                                        objectFit: "contain",
                                        filter: isVisited
                                            ? `drop-shadow(0 0 8px ${state.color})` // Glow color if visited
                                            : "drop-shadow(0 4px 6px rgba(0,0,0,0.3))"
                                    }}
                                />
                            </motion.div>
                        </motion.div>
                    );
                })}
            </div>

            {/* Active Card Modal (The "Hero" Card) */}
            <AnimatePresence>
                {selectedCardId && selectedCard && (
                    <React.Fragment>
                        {/* Backdrop */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setSelectedCardId(null)}
                            style={{
                                position: "fixed",
                                inset: 0,
                                backgroundColor: "rgba(0,0,0,0.7)",
                                backdropFilter: "blur(5px)",
                                zIndex: 70,
                            }}
                        />

                        {/* The Flying Card Container */}
                        <div
                            style={{
                                position: "fixed",
                                inset: 0,
                                zIndex: 80,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                pointerEvents: "none", // Let clicks pass to backdrop if missed
                            }}
                        >
                            <motion.div
                                layoutId={`card-container-${selectedCardId}`}
                                style={{
                                    width: "360px", // Slightly wider for input
                                    height: "600px", // Taller for content
                                    perspective: "1000px",
                                    pointerEvents: "auto",
                                }}
                            >
                                {/* Flipping Inner Container */}
                                <motion.div
                                    initial={{ rotateY: 0 }}
                                    animate={{ rotateY: 180 }} // Always flip to 180 (front) when opened
                                    exit={{ rotateY: 0, scale: 0.5, opacity: 0 }}
                                    transition={{ duration: 0.6, type: "spring", stiffness: 260, damping: 20 }}
                                    style={{
                                        width: "100%",
                                        height: "100%",
                                        position: "relative",
                                        transformStyle: "preserve-3d",
                                    }}
                                >
                                    {/* FRONT (Red Back of card) - shown initially before flip */}
                                    <div
                                        style={{
                                            position: "absolute",
                                            inset: 0,
                                            backfaceVisibility: "hidden",
                                            WebkitBackfaceVisibility: "hidden",
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                        }}
                                    >
                                        <img
                                            src={CARD_BACK_IMG}
                                            alt="Card Back"
                                            style={{ width: "100%", height: "100%", objectFit: "contain" }}
                                        />
                                    </div>

                                    {/* BACK (Blue Front of card with Content) - shown after flip */}
                                    <div
                                        style={{
                                            position: "absolute",
                                            inset: 0,
                                            backfaceVisibility: "hidden",
                                            WebkitBackfaceVisibility: "hidden",
                                            transform: "rotateY(180deg)",
                                            borderRadius: "16px",
                                            overflow: "hidden",
                                        }}
                                    >
                                        {/* Card Background Image */}
                                        <img
                                            src={CARD_FRONT_IMG}
                                            alt="Card Front"
                                            style={{
                                                position: "absolute",
                                                inset: 0,
                                                width: "100%",
                                                height: "100%",
                                                objectFit: "fill",
                                                zIndex: 1
                                            }}
                                        />

                                        {/* Content Overlay on top of Blue Card */}
                                        <div style={{
                                            position: "absolute",
                                            inset: 0,
                                            zIndex: 2,
                                            padding: "2rem",
                                            display: "flex",
                                            flexDirection: "column",
                                            alignItems: "center",
                                            justifyContent: "flex-start", // Top align for content
                                            textAlign: "center",
                                            color: "#fff",
                                            textShadow: "0 2px 4px rgba(0,0,0,0.5)",
                                            overflowY: "auto" // Allow scrolling if content is long
                                        }}>
                                            <button
                                                onClick={(e) => { e.stopPropagation(); setSelectedCardId(null); }}
                                                style={{
                                                    position: "absolute",
                                                    top: "1rem",
                                                    right: "1rem",
                                                    background: "rgba(0,0,0,0.2)",
                                                    border: "none",
                                                    borderRadius: "50%",
                                                    width: "32px",
                                                    height: "32px",
                                                    cursor: "pointer",
                                                    color: "#fff",
                                                    display: "flex", alignItems: "center", justifyContent: "center"
                                                }}
                                            >
                                                <X size={18} />
                                            </button>

                                            {/* --- Common Question Header --- */}
                                            <div style={{ marginTop: "2rem", marginBottom: "1rem", width: "100%" }}>
                                                <div style={{ fontSize: "0.8rem", textTransform: "uppercase", opacity: 0.8, letterSpacing: "1px" }}>Pregunta</div>
                                                <h3 style={{ fontSize: "1.3rem", fontWeight: 700, margin: "0.5rem 0", lineHeight: 1.4 }}>
                                                    {selectedCard.front}
                                                </h3>
                                            </div>

                                            {/* --- Mode Switching --- */}
                                            <div style={{ width: "100%", flex: 1, display: "flex", flexDirection: "column", alignItems: "center" }}>
                                                {selectedCard.type === "cartadato" ? (
                                                    <div style={{ width: "100%", display: "flex", flexDirection: "column", alignItems: "center", gap: "1rem" }}>
                                                        <div style={{
                                                            textAlign: "left",
                                                            background: "rgba(255,255,255,0.95)",
                                                            padding: "1rem",
                                                            borderRadius: "12px",
                                                            maxHeight: "300px",
                                                            overflowY: "auto",
                                                            color: "#334155",
                                                            fontSize: "1rem",
                                                            width: "100%"
                                                        }}>
                                                            {selectedCard.back}
                                                        </div>
                                                        <button
                                                            onClick={(e) => { e.stopPropagation(); handleRate(5); }} // Auto-rate as success to proceed
                                                            style={{
                                                                background: colors.primary,
                                                                color: "#fff",
                                                                border: "none",
                                                                padding: "0.8rem 2rem",
                                                                borderRadius: "99px",
                                                                fontSize: "1.1rem",
                                                                fontWeight: 700,
                                                                cursor: "pointer",
                                                                boxShadow: "0 4px 12px rgba(0,0,0,0.3)"
                                                            }}
                                                        >
                                                            Continuar
                                                        </button>
                                                    </div>
                                                ) : modalStep === "question" ? (
                                                    <motion.div
                                                        key="q"
                                                        initial={{ opacity: 0 }}
                                                        animate={{ opacity: 1 }}
                                                        exit={{ opacity: 0 }}
                                                        style={{ width: "100%", display: "flex", flexDirection: "column", alignItems: "center", gap: "1rem" }}
                                                    >
                                                        <div style={{ width: "100%" }}>
                                                            <textarea
                                                                value={userAnswer}
                                                                onChange={(e) => setUserAnswer(e.target.value)}
                                                                placeholder="Escribe tu respuesta aquí..."
                                                                style={{
                                                                    width: "100%",
                                                                    minHeight: "120px",
                                                                    padding: "1rem",
                                                                    borderRadius: "12px",
                                                                    border: "none",
                                                                    background: "rgba(255,255,255,0.9)",
                                                                    color: "#1e293b",
                                                                    fontSize: "1rem",
                                                                    fontFamily: "inherit",
                                                                    resize: "none",
                                                                    boxShadow: "inset 0 2px 4px rgba(0,0,0,0.1)"
                                                                }}
                                                            />
                                                        </div>

                                                        <button
                                                            onClick={(e) => { e.stopPropagation(); handleCheck(); }}
                                                            style={{
                                                                background: colors.primary,
                                                                color: "#fff",
                                                                border: "none",
                                                                padding: "0.8rem 2rem",
                                                                borderRadius: "99px",
                                                                fontSize: "1.1rem",
                                                                fontWeight: 700,
                                                                cursor: "pointer",
                                                                display: "inline-flex",
                                                                alignItems: "center",
                                                                gap: "0.5rem",
                                                                boxShadow: "0 4px 12px rgba(0,0,0,0.3)"
                                                            }}
                                                        >
                                                            <Send size={18} />
                                                            Comprobar
                                                        </button>
                                                    </motion.div>
                                                ) : (
                                                    <motion.div
                                                        key="a"
                                                        initial={{ opacity: 0 }}
                                                        animate={{ opacity: 1 }}
                                                        style={{ width: "100%", display: "flex", flexDirection: "column", gap: "1rem" }}
                                                    >
                                                        {/* Score Indicator */}
                                                        {feedback && (
                                                            <div style={{
                                                                background: feedback.score >= 80 ? "rgba(34, 197, 94, 0.2)" : feedback.score >= 50 ? "rgba(234, 179, 8, 0.2)" : "rgba(239, 68, 68, 0.2)",
                                                                padding: "0.5rem",
                                                                borderRadius: "8px",
                                                                fontWeight: "bold",
                                                                border: `1px solid ${feedback.score >= 80 ? "#22c55e" : feedback.score >= 50 ? "#eab308" : "#ef4444"}`
                                                            }}>
                                                                Similitud: {feedback.score}%
                                                            </div>
                                                        )}

                                                        <div style={{
                                                            textAlign: "left",
                                                            background: "rgba(255,255,255,0.95)",
                                                            padding: "1rem",
                                                            borderRadius: "12px",
                                                            maxHeight: "200px",
                                                            overflowY: "auto",
                                                            color: "#334155",
                                                            fontSize: "1rem"
                                                        }}>
                                                            <div style={{ fontSize: "0.75rem", textTransform: "uppercase", color: "#64748b", marginBottom: "0.5rem", fontWeight: 600 }}>Respuesta Oficial</div>
                                                            {feedback ? (
                                                                <div>{highlightMatches(selectedCard.back, userAnswer)}</div>
                                                            ) : (
                                                                <div>{selectedCard.back}</div>
                                                            )}
                                                        </div>

                                                        {/* User Answer Review (Optional small display) */}
                                                        {userAnswer && (
                                                            <div style={{ textAlign: "left", fontSize: "0.9rem", opacity: 0.9, background: "rgba(0,0,0,0.2)", padding: "0.5rem", borderRadius: "8px" }}>
                                                                <div style={{ fontSize: "0.7rem", opacity: 0.7 }}>Tu respuesta:</div>
                                                                <div>{userAnswer}</div>
                                                            </div>
                                                        )}

                                                        <div style={{ marginTop: "1rem" }}>
                                                            <div style={{ fontSize: "0.9rem", marginBottom: "0.8rem", fontWeight: 600 }}>Califica tu recuerdo</div>
                                                            <div style={{ display: "flex", justifyContent: "center", gap: "0.5rem" }}>
                                                                {[
                                                                    { v: 1, c: "#ef4444", i: <XCircle size={24} />, l: "Mal" },
                                                                    { v: 3, c: "#eab308", i: <AlertCircle size={24} />, l: "Regular" },
                                                                    { v: 5, c: "#22c55e", i: <CheckCircle2 size={24} />, l: "Bien" }
                                                                ].map(btn => (
                                                                    <button
                                                                        key={btn.v}
                                                                        onClick={(e) => { e.stopPropagation(); handleRate(btn.v); }}
                                                                        style={{
                                                                            background: "#fff",
                                                                            border: `2px solid ${btn.c}`,
                                                                            borderRadius: "12px",
                                                                            width: "80px",
                                                                            height: "70px",
                                                                            display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
                                                                            color: btn.c,
                                                                            cursor: "pointer",
                                                                            boxShadow: "0 2px 4px rgba(0,0,0,0.1)"
                                                                        }}
                                                                    >
                                                                        {btn.i}
                                                                        <span style={{ fontSize: "0.8rem", fontWeight: 600, marginTop: "4px" }}>{btn.l}</span>
                                                                    </button>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    </motion.div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </motion.div>
                            </motion.div>
                        </div>
                    </React.Fragment>
                )}
            </AnimatePresence>

            {/* Victory Overlay */}
            <AnimatePresence>
                {isCompleted && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        style={{
                            position: "absolute",
                            inset: 0,
                            zIndex: 90,
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            justifyContent: "center",
                            background: "rgba(0,0,0,0.8)",
                            backdropFilter: "blur(8px)"
                        }}
                    >
                        <h1 style={{
                            fontSize: "3rem",
                            marginBottom: "1rem",
                            color: "#fff",
                            textShadow: "0 0 20px rgba(255,255,255,0.5)"
                        }}>
                            Constelación Completada
                        </h1>
                        <button
                            onClick={onBack}
                            style={{
                                padding: "1rem 2rem",
                                background: colors.primary,
                                color: "#fff",
                                border: "none",
                                borderRadius: "12px",
                                fontSize: "1.2rem",
                                fontWeight: "bold",
                                cursor: "pointer"
                            }}
                        >
                            Volver
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Victory Overlay */}
        </div >
    );
}

export default React.memo(NetworkPlayView);
