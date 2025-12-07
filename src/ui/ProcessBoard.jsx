import React, { useState, useEffect, useMemo, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ArrowLeft, Send, CheckCircle2, AlertCircle, XCircle, Clock, Diamond } from "lucide-react";
import { colors } from "./theme";
import { computeAnswerSimilarity, normalizeWord, tokenizeForSimilarity, computeKeywordScore } from "../utils/textUtils";

// --- Constants & Styles ---
const NODE_WIDTH = 120;
const NODE_HEIGHT = 160;
const X_SPACING = 250;
const Y_SPACING = 200;
const ASSET_BASE = "/";

const RATE_COLORS = {
    1: "#ef4444", // Mal
    3: "#eab308", // Bien
    5: "#22c55e", // Perfecto
};



// --- Helper: Tree Layout Algorithm (Left-to-Right) ---

// Assigns {x, y} to each node.
// Approaches: Post-order traversal. Leaves get Y based on counter. Parents get avg Y of children.
const calculateLayout = (nodes) => {
    if (!nodes || nodes.length === 0) return [];

    const nodeMap = new Map();
    const childrenMap = new Map(); // parentId -> [childId, childId...]
    let rootIds = [];

    // 1. Build Graph
    nodes.forEach(n => {
        nodeMap.set(n.id, { ...n, x: 0, y: 0 });
        if (n.parentId) {
            if (!childrenMap.has(n.parentId)) childrenMap.set(n.parentId, []);
            childrenMap.get(n.parentId).push(n.id);
        } else {
            rootIds.push(n.id);
        }
    });

    // 2. Assign Y (Vertical) - Post-Order
    let leafCounter = 0;

    const traverse = (nodeId, depth) => {
        const node = nodeMap.get(nodeId);
        node.depth = depth; // Ensure depth is set
        const children = childrenMap.get(nodeId) || [];

        if (children.length === 0) {
            // Leaf
            node.y = leafCounter * Y_SPACING;
            leafCounter++;
        } else {
            // Parent
            let childYs = 0;
            children.forEach(childId => {
                traverse(childId, depth + 1);
                childYs += nodeMap.get(childId).y;
            });
            node.y = childYs / children.length;
        }
        node.x = depth * X_SPACING + 100; // Offset from left
    };

    rootIds.forEach(id => traverse(id, 0));

    // 3. Center vertically
    const maxY = leafCounter * Y_SPACING;
    // Calculate offset to center, BUT enforce a minimum top margin
    // Node renders with transform(-50%, -50%), so y=0 means top edge is at -Height/2.
    // Minimum safe y is Height/2. We add extra padding.
    const minSafeTop = (NODE_HEIGHT / 2) + 50;
    const centerOffset = (window.innerHeight - maxY) / 2;

    // Choose the larger of centering offset or minimum safe offset
    const finalOffsetY = Math.max(minSafeTop, centerOffset);

    // Convert map back to array
    return Array.from(nodeMap.values()).map(n => ({
        ...n,
        y: n.y + finalOffsetY
    }));
};

// --- Components ---

const REACTION_GIFS = {
    neutral: `${ASSET_BASE}glep-smiling-friends.gif`,
    success: `${ASSET_BASE}glep-dance.gif`,
    failure: `${ASSET_BASE}enojado.gif`,
    partial: `${ASSET_BASE}glep-coffee.gif`,
};

function StudyModal({ node, onClose, onComplete }) {
    const isDeadline = node.type === "deadline";
    const [step, setStep] = useState("question");
    const [answer, setAnswer] = useState("");
    const [feedback, setFeedback] = useState(null);
    const [answerMood, setAnswerMood] = useState("neutral"); // neutral | success | failure | partial

    const handleCheck = () => {
        // 1. Base Similarity
        const result = computeAnswerSimilarity(node.content, answer);

        // 2. Keyword check
        const keywordScore = node.keywords && node.keywords.length > 0
            ? computeKeywordScore(answer, node.keywords)
            : null;

        // 3. Final Weighted Score
        let finalScore = result.score / 100; // Convert 0-100 to 0-1 base
        let usedKeywords = false;
        let keywordCount = 0;

        if (keywordScore !== null) {
            usedKeywords = true;
            // Keywords found count (approx)
            keywordCount = Math.round(keywordScore * node.keywords.length);
            // Weighted formula: 70% Keywords + 30% Text Similarity
            finalScore = (0.7 * keywordScore) + (0.3 * finalScore);
        }

        const displayScore = Math.round(finalScore * 100);

        setFeedback({
            ...result,
            keywordScore,
            usedKeywords,
            displayScore,
            keywordCount,
            totalKeywords: node.keywords ? node.keywords.length : 0
        });

        // Determine Mood
        let mood = "neutral";
        if (displayScore >= 80) mood = "success";
        else if (displayScore <= 40) mood = "failure";
        else mood = "partial";

        setAnswerMood(mood);
        setStep("feedback");
    };

    const handleRate = (rating) => {
        onComplete(node.id, rating);
    };

    // Render Answer with Highlights
    const renderUserFeedback = () => {
        if (!feedback) return null;

        // Manual highlighting logic to support custom styling
        const correctTokens = new Set(tokenizeForSimilarity(node.content));
        // Split user answer into words
        const userWords = answer.split(" ");

        return (
            <div style={{ lineHeight: 1.6 }}>
                {userWords.map((word, index) => {
                    const norm = normalizeWord(word);
                    const isMatch = norm && correctTokens.has(norm);
                    return (
                        <span
                            key={index}
                            style={{
                                color: isMatch ? "#4ade80" : "#cbd5e1",
                                fontWeight: isMatch ? 700 : 400,
                                marginRight: "4px"
                            }}
                        >
                            {word}
                        </span>
                    );
                })}
            </div>
        );
    };


    return (
        <div style={{
            position: "fixed", inset: 0, zIndex: 100,
            display: "flex", alignItems: "center", justifyContent: "center",
            backgroundColor: "rgba(0,0,0,0.8)", backdropFilter: "blur(4px)"
        }} onClick={onClose}>
            <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                style={{
                    width: "90%", maxWidth: "600px",
                    background: "#1e293b", border: "1px solid #334155",
                    borderRadius: "24px",
                    boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.5)",
                    position: "relative",
                    color: "#fff",
                    overflow: "hidden"
                }}
                onClick={e => e.stopPropagation()}
            >
                <button onClick={onClose} style={{
                    position: "absolute", top: "1rem", right: "1rem", zIndex: 10,
                    background: "rgba(0,0,0,0.2)", border: "none", color: "#fff", cursor: "pointer",
                    borderRadius: "50%", width: 32, height: 32, display: "flex", alignItems: "center", justifyContent: "center"
                }}><X size={18} /></button>

                {/* GLEP HEADER */}
                <div style={{
                    height: "180px",
                    background: `linear-gradient(to bottom, ${answerMood === 'success' ? 'rgba(34, 197, 94, 0.2)' :
                        answerMood === 'failure' ? 'rgba(239, 68, 68, 0.2)' :
                            'rgba(15, 23, 42, 0.5)'
                        }, #1e293b)`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    position: "relative", borderBottom: "1px solid #334155"
                }}>
                    <img
                        src={REACTION_GIFS[answerMood]}
                        alt="Glep Reaction"
                        style={{ height: "140px", objectFit: "contain", filter: "drop-shadow(0 4px 6px rgba(0,0,0,0.3))" }}
                    />
                </div>

                {/* CONTENT BODY */}
                <div style={{ padding: "2rem" }}>

                    <h2 style={{ marginTop: 0, marginBottom: "0.5rem", color: "#60a5fa", fontSize: "1.1rem", textTransform: "uppercase", letterSpacing: "1px" }}>
                        {isDeadline ? "Hito de Control" : "Paso del Proceso"}
                    </h2>

                    <div style={{ marginBottom: "1.5rem", fontSize: "1.5rem", fontWeight: 700, lineHeight: 1.2 }}>
                        {node.title || "Paso Sin Título"}
                    </div>

                    {step === "question" && (
                        <>
                            <p style={{ color: "#94a3b8", marginBottom: "1rem" }}>
                                {isDeadline ? "¿Cuál es el plazo o condición?" : "Describe el contenido de este paso:"}
                            </p>
                            <textarea
                                value={answer}
                                onChange={e => setAnswer(e.target.value)}
                                placeholder="Escribe tu respuesta aquí..."
                                style={{
                                    width: "100%", height: "120px",
                                    background: "#0f172a", border: "1px solid #334155",
                                    borderRadius: "12px", padding: "1rem",
                                    color: "#fff", fontSize: "1.1rem", marginBottom: "1.5rem",
                                    resize: "none"
                                }}
                            />
                            <button
                                onClick={handleCheck}
                                disabled={!answer.trim()}
                                style={{
                                    width: "100%", padding: "1rem",
                                    background: "#3b82f6",
                                    border: "none", borderRadius: "12px",
                                    color: "#fff", fontWeight: 700, fontSize: "1rem", cursor: "pointer",
                                    opacity: answer.trim() ? 1 : 0.5,
                                    boxShadow: "0 4px 6px -1px rgba(59, 130, 246, 0.5)"
                                }}
                            >
                                Comprobar Respuesta
                            </button>
                        </>
                    )}

                    {(step === "reveal" || step === "feedback") && (
                        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>

                            {/* RESULTS BOX */}
                            {feedback && (
                                <div style={{
                                    marginBottom: "1.5rem", padding: "1rem",
                                    background: "#0f172a", borderRadius: "12px", border: "1px solid #334155"
                                }}>
                                    <div style={{ marginBottom: "0.5rem", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                            <span style={{ color: "#94a3b8" }}>Puntaje Global:</span>
                                            <div style={{
                                                background: answerMood === 'success' ? 'rgba(34, 197, 94, 0.2)' : answerMood === 'failure' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(245, 158, 11, 0.2)',
                                                border: `1px solid ${answerMood === 'success' ? '#22c55e' : answerMood === 'failure' ? '#ef4444' : '#f59e0b'}`,
                                                padding: "4px 12px", borderRadius: "8px",
                                                color: answerMood === 'success' ? '#4ade80' : answerMood === 'failure' ? '#f87171' : '#fbbf24',
                                                fontWeight: 800, fontSize: "1.2rem"
                                            }}>
                                                {feedback.displayScore}%
                                            </div>
                                        </div>

                                        {/* Metrics Row */}
                                        <div style={{ display: "flex", gap: "1rem", fontSize: "0.8rem" }}>
                                            {/* Text Precision */}
                                            <div style={{
                                                color: feedback.score >= 80 ? "#4ade80" : feedback.score <= 40 ? "#f87171" : "#fbbf24"
                                            }}>
                                                • Texto: {feedback.score}%
                                            </div>

                                            {/* Keywords Metric */}
                                            {feedback.usedKeywords && (
                                                <div style={{
                                                    color: feedback.keywordScore >= 0.8 ? "#4ade80" : feedback.keywordScore <= 0.4 ? "#f87171" : "#fbbf24"
                                                }}>
                                                    • Palabras Clave: {feedback.keywordCount}/{feedback.totalKeywords}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    <div style={{ color: "#cbd5e1" }}>{renderUserFeedback()}</div>
                                </div>
                            )}

                            <div style={{ marginBottom: "0.5rem", color: "#94a3b8", fontSize: "0.9rem", fontWeight: 600 }}>RESPUESTA CORRECTA:</div>
                            <div style={{
                                padding: "1.25rem", background: "rgba(34,197,94,0.05)",
                                border: "1px solid rgba(34,197,94,0.2)", borderRadius: "12px",
                                color: "#dcfce7", lineHeight: 1.6, marginBottom: "2rem",
                                fontSize: "1.1rem"
                            }}>
                                {node.content || "Contenido no disponible"}
                            </div>

                            <div style={{ textAlign: "center", marginBottom: "1rem", color: "#94a3b8", fontSize: "0.9rem" }}>AUTOEVALUACIÓN</div>
                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "1rem" }}>
                                <button onClick={() => handleRate(1)} style={{ padding: "1rem", borderRadius: "12px", border: "none", background: "#ef4444", color: "white", cursor: "pointer", fontWeight: 700 }}>Mal (1)</button>
                                <button onClick={() => handleRate(3)} style={{ padding: "1rem", borderRadius: "12px", border: "none", background: "#f59e0b", color: "white", cursor: "pointer", fontWeight: 700 }}>Regular (3)</button>
                                <button onClick={() => handleRate(5)} style={{ padding: "1rem", borderRadius: "12px", border: "none", background: "#22c55e", color: "white", cursor: "pointer", fontWeight: 700 }}>Bien (5)</button>
                            </div>
                        </motion.div>
                    )}
                </div>
            </motion.div>
        </div>
    );
}

function ProcessNode({ node, isUnlocked, isCompleted, onClick }) {
    const isDeadline = node.type === "deadline";

    if (!isUnlocked) return null;

    // --- BLUEPRINT THEME CONSTANTS ---
    const BLUEPRINT_BLUE = "rgba(30, 58, 138, 0.8)"; // #1e3a8a
    const BLUEPRINT_BORDER = "1px solid rgba(255, 255, 255, 0.5)";
    const DEADLINE_COLOR = "#f59e0b"; // Warning Amber
    const DEADLINE_BORDER = "2px solid #0f172a";
    const MONOSPACE_FONT = "'ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', monospace";

    // --- DEADLINE / MILESTONE DESIGN ---
    if (isDeadline) {
        return (
            <motion.div
                style={{
                    position: "absolute",
                    left: node.x,
                    top: node.y,
                    zIndex: 20,
                    x: "-50%", y: "-50%",
                    cursor: "pointer",
                    display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center"
                }}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                whileHover={{ scale: 1.1 }}
                onClick={() => onClick(node)}
            >
                {/* Diamond Container */}
                <div style={{
                    width: "48px",
                    height: "48px",
                    background: DEADLINE_COLOR,
                    borderRadius: "4px", // Slight round for technical look
                    transform: "rotate(45deg)",
                    border: DEADLINE_BORDER,
                    boxShadow: "0 4px 6px rgba(0,0,0,0.3)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                    {/* Inner Content (Counter-rotated) */}
                    <div style={{ transform: "rotate(-45deg)", color: "#0f172a" }}>
                        {isCompleted ? <CheckCircle2 size={24} /> : <Clock size={24} />}
                    </div>
                </div>

                {/* Technical Label (Cota) */}
                <div style={{
                    position: "absolute",
                    top: "100%",
                    marginTop: "8px",
                    color: "#f59e0b",
                    fontFamily: MONOSPACE_FONT,
                    fontSize: "0.7rem",
                    fontWeight: 700,
                    textTransform: "uppercase",
                    letterSpacing: "1px",
                    whiteSpace: "nowrap",
                    textShadow: "0 1px 2px rgba(0,0,0,0.8)",
                    pointerEvents: "none",
                    background: "rgba(15, 23, 42, 0.8)",
                    padding: "2px 6px",
                    borderRadius: "2px",
                    border: "1px solid rgba(245, 158, 11, 0.3)"
                }}>
                    {node.title || "PLAZO"}
                </div>
            </motion.div>
        );
    }

    // --- STANDARD CARD DESIGN (Technical Blueprint) ---
    const variants = {
        hidden: { opacity: 0, scale: 0 },
        visible: { opacity: 1, scale: 1 },
    };

    const cardStyles = {
        width: NODE_WIDTH,
        height: NODE_HEIGHT,
        minWidth: NODE_WIDTH,
        minHeight: NODE_HEIGHT,
        position: "absolute",
        left: node.x,
        top: node.y,
        x: "-50%", y: "-50%",
        perspective: "1000px",
        cursor: "pointer",
        zIndex: 10,
        overflow: "visible"
    };

    const innerStyles = {
        width: "100%", height: "100%",
        position: "relative",
        transformStyle: "preserve-3d",
        transition: "transform 0.6s",
        transform: isCompleted ? "rotateY(180deg)" : "rotateY(0deg)",
    };

    const faceStyles = {
        position: "absolute", inset: 0,
        backfaceVisibility: "hidden",
        borderRadius: "4px", // Technical corners
        boxShadow: "0 4px 6px rgba(0,0,0,0.3)",
        display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center",
        padding: "0.75rem", textAlign: "center",
        border: BLUEPRINT_BORDER,
        background: BLUEPRINT_BLUE,
        backdropFilter: "blur(4px)",
        fontFamily: MONOSPACE_FONT
    };

    const frontFace = {
        ...faceStyles,
        // Optional: Add a subtle grid pattern overlay on the card too?
        // Let's keep it clean semi-transparent blue.
    };

    const backFace = {
        ...faceStyles,
        transform: "rotateY(180deg)",
        background: "rgba(15, 23, 42, 0.9)", // Darker for content
        borderColor: "#22d3ee" // Cyan border for completed
    };

    return (
        <motion.div
            style={cardStyles}
            initial="hidden"
            animate="visible"
            variants={variants}
            onClick={() => onClick(node)}
            whileHover={{ scale: 1.05 }}
        >
            <div style={innerStyles}>
                {/* FRONT (Face Down / Title) */}
                <div style={frontFace}>
                    <div style={{
                        color: "#fff",
                        fontWeight: 700,
                        fontSize: "0.8rem",
                        textTransform: "uppercase",
                        letterSpacing: "0.5px",
                        lineHeight: 1.2
                    }}>
                        {node.title || "PASO"}
                    </div>
                    {/* ID Badge */}
                    <div style={{
                        marginTop: "8px",
                        fontSize: "0.6rem",
                        color: "rgba(255,255,255,0.5)",
                        border: "1px solid rgba(255,255,255,0.3)",
                        padding: "1px 4px",
                        borderRadius: "2px"
                    }}>
                        {node.id}
                    </div>
                </div>

                {/* BACK (Face Up / Content) */}
                <div style={backFace}>
                    <div style={{
                        color: "#e2e8f0",
                        fontSize: "0.65rem",
                        overflow: "hidden",
                        display: "-webkit-box",
                        WebkitLineClamp: 6,
                        WebkitBoxOrient: "vertical",
                        lineHeight: 1.4,
                        textAlign: "left",
                        width: "100%"
                    }}>
                        {node.content}
                    </div>
                    {/* Status Indicator */}
                    <div style={{
                        position: "absolute", bottom: "8px", right: "8px",
                        color: "#22d3ee"
                    }}>
                        <CheckCircle2 size={16} />
                    </div>
                </div>
            </div>
        </motion.div>
    );
}

// --- Main Board Component ---
export default function ProcessBoard({ nodes, completedIds = [], onNodeComplete, onBack }) {
    // State
    const [selectedNode, setSelectedNode] = useState(null);
    const [layoutNodes, setLayoutNodes] = useState([]);

    // Calculate layout on load
    useEffect(() => {
        const layout = calculateLayout(nodes);
        setLayoutNodes(layout);
    }, [nodes]);

    // Derived: Unlocked nodes
    // Root (depth 0, parentId null) is always unlocked.
    // Others unlocked if parentId is in completedIds.
    // Actually, we should check hierarchy.
    // Derived: Unlocked nodes
    // Enforce strict sequentiality:
    // 1. A node is unlocked if its parent is completed (or it's a root).
    // 2. AND if it has a preceding sibling, that sibling must be completed.
    // Derived: Unlocked nodes
    // Tree Rule: A node is unlocked if it is a root OR its parent is completed.
    // Branching: Siblings are independent.
    const unlockedIds = useMemo(() => {
        const ids = new Set();
        nodes.forEach(n => {
            // Is unlocked if:
            // 1. It has no parent (Root)
            // 2. OR its parent is finished
            if (!n.parentId || completedIds.includes(n.parentId)) {
                ids.add(n.id);
            }
        });
        return ids;
    }, [nodes, completedIds]);

    // Handle Click
    const handleNodeClick = (node) => {
        // If completed, maybe show review modal? Or flip back?
        // User rq: "Click en carta boca abajo -> Modal"
        // If completed, user sees content. Maybe clicking opens read-only modal.
        // For now, let's allow re-studying or just viewing.
        setSelectedNode(node);
    };

    const handleComplete = (nodeId, rating) => {
        if (rating >= 3) {
            onNodeComplete(nodeId, rating);
        }
        setSelectedNode(null);
    };

    // Helper for anchor points
    const getAnchorPoint = (node, side) => { // side: 'left' | 'right'
        const isDeadline = node.type === "deadline";
        // Distance from center to edge
        // Card: 120 / 2 = 60
        // Diamond (48px rotated): bounding width approx 68px -> radius 34px. 
        // We add a tiny padding for visual separation (e.g. 2px)
        const radius = isDeadline ? 36 : NODE_WIDTH / 2;

        return {
            x: node.x + (side === 'right' ? radius : -radius),
            y: node.y
        };
    };

    // Connections (draw lines between unlocked nodes)
    const connections = useMemo(() => {
        const lines = [];
        layoutNodes.forEach(child => {
            if (child.parentId && unlockedIds.has(child.id) && unlockedIds.has(child.parentId)) {
                const parent = layoutNodes.find(n => n.id === child.parentId);
                if (parent) {
                    const start = getAnchorPoint(parent, 'right');
                    const end = getAnchorPoint(child, 'left');

                    lines.push({
                        id: `${parent.id}-${child.id}`,
                        x1: start.x,
                        y1: start.y,
                        x2: end.x,
                        y2: end.y
                    });
                }
            }
        });
        return lines;
    }, [layoutNodes, unlockedIds]);

    return (
        <div style={{
            position: "fixed", inset: 0,
            backgroundColor: "#1e3a8a", // Blueprint Blue Base
            backgroundImage: `
              linear-gradient(rgba(255, 255, 255, 0.05) 1px, transparent 1px),
              linear-gradient(90deg, rgba(255, 255, 255, 0.05) 1px, transparent 1px)
            `,
            backgroundSize: "20px 20px",
            zIndex: 50, overflow: "auto",
            fontFamily: "'ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', monospace"
        }}>
            <div style={{ minWidth: "2000px", minHeight: "100%", position: "relative", padding: "100px" }}>

                {/* HUD */}
                <div style={{ position: "fixed", top: 20, left: 20, zIndex: 60 }}>
                    <button onClick={onBack} style={{
                        background: "rgba(0,0,0,0.3)", border: "1px solid rgba(255,255,255,0.2)", borderRadius: "50%",
                        width: 40, height: 40, color: "white", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                        backdropFilter: "blur(4px)"
                    }}>
                        <ArrowLeft size={20} />
                    </button>
                </div>

                {/* SVG Connections Layer */}
                <svg style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 0 }}>
                    <AnimatePresence>
                        {connections.map(conn => (
                            <motion.path
                                key={conn.id}
                                d={`M ${conn.x1} ${conn.y1} C ${conn.x1 + 50} ${conn.y1}, ${conn.x2 - 50} ${conn.y2}, ${conn.x2} ${conn.y2}`}
                                fill="none"
                                stroke="#22d3ee" // Cyan Technical Line
                                strokeWidth="1.5"
                                strokeDasharray="5 5" // Dotted Line
                                initial={{ pathLength: 0, opacity: 0 }}
                                animate={{ pathLength: 1, opacity: 1 }}
                                transition={{ duration: 0.8 }}
                            />
                        ))}
                    </AnimatePresence>
                </svg>

                {/* Nodes Layer */}
                <AnimatePresence>
                    {layoutNodes.map(node => (
                        <ProcessNode
                            key={node.id}
                            node={node}
                            isUnlocked={unlockedIds.has(node.id)}
                            isCompleted={completedIds.includes(node.id)}
                            onClick={handleNodeClick}
                        />
                    ))}
                </AnimatePresence>

            </div>

            {/* Study Modal */}
            <AnimatePresence>
                {selectedNode && (
                    <StudyModal
                        node={selectedNode}
                        onClose={() => setSelectedNode(null)}
                        onComplete={handleComplete}
                    />
                )}
            </AnimatePresence>
        </div>
    );
}



