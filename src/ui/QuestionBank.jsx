import React, {
    memo,
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import {
    colors,
    layoutStyles,
    buttonStyles,
    disabledButtonStyle,
    textInputStyle,
    selectStyle,
    textAreaStyle,
} from "./theme";
import shuffle from "../utils/shuffle";
import { parseBulkMixedQuestions } from "../utils/importUtils";
import { StickyNote, Lightbulb, MessageSquare, KeyRound, FileCheck, Star, Mic, Square, Loader2 } from "lucide-react";
import { useVoskBrowser } from "../hooks/useVoskBrowser";
import confetti from "canvas-confetti";



// --- Helper: Shared Text Analysis ---
const analyzeCardText = (text) => {
    if (!text) return { validCards: 0, hintsCount: 0, notesCount: 0, keywordsCount: 0, incompleteCount: 0, hasContent: false };

    // 1. Valid Cards
    const validCardsMatch = text.match(/^\s*\d+[.\-)].+\/.+/gm);
    const validCards = validCardsMatch ? validCardsMatch.length : 0;

    // 1b. Incomplete
    const allNumberedMatch = text.match(/^\s*\d+[.\-)].+/gm);
    const allNumberedCount = allNumberedMatch ? allNumberedMatch.length : 0;
    const incompleteCount = Math.max(0, allNumberedCount - validCards);

    // 2. Keywords
    const keywordsMatch = text.match(/\[.+?\]/g);
    const keywordsCount = keywordsMatch ? keywordsMatch.length : 0;

    // 3. Notes
    const notesParenthesis = text.match(/\(.+?\)$/gm) || [];
    const notesHash = text.match(/#.+$/gm) || [];
    const notesCount = notesParenthesis.length + notesHash.length;

    // 4. Hints
    const curlyHints = text.match(/\{.+?\}/g) || [];
    const dollarHints = text.match(/\$/g) || [];
    const slashHintsCount = (validCardsMatch || []).reduce((acc, line) => {
        const parts = line.split('/');
        return parts.length >= 3 ? acc + 1 : acc;
    }, 0);
    const hintsCount = curlyHints.length + dollarHints.length + slashHintsCount;

    return {
        validCards,
        cardCount: validCards, // Alias per instructions
        keywordsCount,
        keywordCount: keywordsCount, // Alias
        notesCount,
        noteCount: notesCount, // Alias
        hintsCount,
        hintCount: hintsCount, // Alias
        incompleteCount,
        hasContent: true
    };
};

const DeckSelectorPanel = memo(
    ({
        newDeckName,
        setNewDeckName,
        newDeckIsList,
        setNewDeckIsList,
        newDeckIsProcess,
        setNewDeckIsProcess,
        getButtonStyle,
        handleCreateDeck,
        handleDeleteDeck,
        deckError,
        deckMessage,
    }) => (
        <div
            style={{
                marginBottom: "1.25rem",
                paddingBottom: "1rem",
                borderBottom: `1px dashed ${colors.border}`,
            }}
        >
            <div style={{ marginBottom: "0.5rem" }}>
                <span style={{ fontWeight: 600, color: colors.text }}>
                    Crear nuevo mazo
                </span>
                <span
                    style={{
                        fontSize: "0.85rem",
                        color: colors.muted,
                        marginLeft: "0.5rem",
                    }}
                >
                    (por ejemplo: "Arrendamiento", "Obligaciones", "Derecho Real
                    de Prenda")
                </span>
            </div>

            <div
                style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "0.5rem",
                    alignItems: "center",
                }}
            >
                <label
                    htmlFor="new-deck-name-input"
                    style={{ fontWeight: 600, color: colors.text }}
                >
                    Nombre del mazo
                </label>
                <input
                    type="text"
                    id="new-deck-name-input"
                    name="new-deck-name"
                    value={newDeckName}
                    onChange={(e) => setNewDeckName(e.target.value)}
                    style={{ ...textInputStyle, maxWidth: "260px" }}
                    placeholder="Nombre del nuevo mazo"
                />
                <label
                    style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "0.25rem",
                        fontSize: "0.85rem",
                        color: colors.muted,
                    }}
                    htmlFor="new-deck-is-list"
                >
                    <input
                        type="checkbox"
                        id="new-deck-is-list"
                        name="new-deck-is-list"
                        checked={newDeckIsList}
                        onChange={(e) => {
                            setNewDeckIsList(e.target.checked);
                        }}
                    />
                    Mazo de listas
                </label>

                <label
                    style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "0.25rem",
                        fontSize: "0.85rem",
                        color: colors.muted,
                    }}
                    htmlFor="new-deck-is-process"
                >
                    <input
                        type="checkbox"
                        id="new-deck-is-process"
                        name="new-deck-is-process"
                        checked={newDeckIsProcess}
                        onChange={(e) => {
                            setNewDeckIsProcess(e.target.checked);
                        }}
                    />
                    Mazo de procesos
                </label>

                <button
                    type="button"
                    className="study-btn primary"
                    style={getButtonStyle("primary")}
                    onClick={handleCreateDeck}
                >
                    Crear mazo
                </button>
                <button
                    type="button"
                    className="study-btn secondary"
                    style={{
                        ...getButtonStyle("secondary"),
                        backgroundColor: "#fee2e2",
                        color: "#7f1d1d",
                    }}
                    onClick={handleDeleteDeck}
                    title="Eliminar mazo seleccionado"
                >
                    Eliminar mazo
                </button>
            </div>

            {deckError && (
                <p style={{ color: "#dc2626", marginTop: "0.25rem" }}>{deckError}</p>
            )}

            {deckMessage && (
                <p style={{ color: "#16a34a", marginTop: "0.25rem" }}>{deckMessage}</p>
            )}
        </div>
    )
);

const BulkControlsPanel = memo(
    ({
        isListTarget,
        deckOptions,
        bulkTargetDeckId,
        setBulkTargetDeckId,
        bulkMergeMode,
        setBulkMergeMode,
        bulkQuestionsText,
        setBulkQuestionsText,
        handleBulkImport,
        bulkError,
        bulkMessage,
        getButtonStyle,
        mainStats,
    }) => (
        <>
            <div
                style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                    gap: "1rem",
                }}
            >
                <div>
                    <label
                        htmlFor="bulk-target-deck"
                        style={{ fontWeight: 600, color: colors.text }}
                    >
                        Selecciona el mazo de destino
                    </label>
                    <select
                        id="bulk-target-deck"
                        name="bulk-target-deck"
                        value={bulkTargetDeckId}
                        onChange={(e) => setBulkTargetDeckId(e.target.value)}
                        style={selectStyle}
                    >
                        {deckOptions.map((deck) => (
                            <option key={deck.id} value={deck.id}>
                                {deck.label}
                            </option>
                        ))}
                    </select>
                </div>

                <div>
                    <label
                        htmlFor="bulk-merge-mode"
                        style={{ fontWeight: 600, color: colors.text }}
                    >
                        Modo de fusión
                    </label>
                    <select
                        id="bulk-merge-mode"
                        name="bulk-merge-mode"
                        value={bulkMergeMode}
                        onChange={(e) => setBulkMergeMode(e.target.value)}
                        style={selectStyle}
                    >
                        <option value="append">Anexar (no borrar cartas existentes)</option>
                        <option value="replace">Reemplazar (sobrescribir mazo)</option>
                    </select>
                    {bulkMergeMode === "replace" && (
                        <p
                            style={{
                                color: "#dc2626",
                                fontSize: "0.85rem",
                                marginTop: "0.35rem",
                            }}
                        >
                            Esta opción eliminará las tarjetas actuales del mazo seleccionado
                            y las reemplazará por las nuevas.
                        </p>
                    )}
                </div>
            </div>

            <div>
                <label
                    htmlFor="bulk-questions-textarea"
                    style={{ fontWeight: 600, color: colors.text }}
                >
                    Pegado del cuestionario
                </label>
                <textarea
                    id="bulk-questions-textarea"
                    name="bulk-questions-text"
                    value={bulkQuestionsText}
                    onChange={(e) => setBulkQuestionsText(e.target.value)}
                    style={{ ...textAreaStyle, minHeight: "200px" }}
                    placeholder={
                        isListTarget
                            ? `Ejemplo:
Modos de adquirir el dominio: Ocupación / Tradición / Prescripción / Accesión / Ley
Derechos reales del 577: Dominio / Herencia / Usufructo / Uso y habitación / Servidumbres / Prenda / Hipoteca # Nota opcional sobre esta lista`
                            : `Ejemplo:
1.- Definición de arrendamiento / El arrendamiento es un contrato en que...
2.- Elementos esenciales / La condición resolutoria tácita permite...
3.- Responsabilidad / Juicio normativo en que se atribuye la obligación de reparar a un sujeto por daño # Esta definición viene del manual
`
                    }
                />
            </div>

            {/* --- Resumen de Carga (Main Dashboard) --- */}
            {bulkQuestionsText && (
                <div style={{ marginTop: "1rem", padding: "0.75rem", backgroundColor: "#f8fafc", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                        <h4 style={{ margin: 0, fontSize: "0.85rem", color: colors.textSecondary, fontWeight: 700 }}>RESUMEN DEL LOTE A GUARDAR</h4>

                        {mainStats.cardCount === 0 && mainStats.hasContent ? (
                            <span style={{ fontSize: "0.75rem", color: "#ef4444", fontWeight: 600, display: "flex", alignItems: "center", gap: "0.25rem" }}>
                                ⚠️ No se detecta formato válido (1. P / R)
                            </span>
                        ) : mainStats.cardCount > 0 && (
                            <span style={{ fontSize: "0.75rem", color: "#16a34a", fontWeight: 600, display: "flex", alignItems: "center", gap: "0.25rem" }}>
                                <FileCheck size={14} /> Listo para procesar
                            </span>
                        )}
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "0.5rem", textAlign: "center" }}>
                        <div style={{ padding: "0.5rem", background: "white", borderRadius: "6px", border: "1px solid #f1f5f9" }}>
                            <div style={{ fontSize: "1.1rem", fontWeight: 700, color: mainStats.cardCount > 0 ? colors.primary : colors.muted }}>{mainStats.cardCount}</div>
                            <div style={{ fontSize: "0.7rem", color: colors.muted }}>Cartas</div>
                        </div>
                        <div style={{ padding: "0.5rem", background: "white", borderRadius: "6px", border: "1px solid #f1f5f9" }}>
                            <div style={{ fontSize: "1.1rem", fontWeight: 700, color: mainStats.keywordCount > 0 ? "#16a34a" : colors.muted }}>{mainStats.keywordCount}</div>
                            <div style={{ fontSize: "0.7rem", color: colors.muted }}>Keywords</div>
                        </div>
                        <div style={{ padding: "0.5rem", background: "white", borderRadius: "6px", border: "1px solid #f1f5f9" }}>
                            <div style={{ fontSize: "1.1rem", fontWeight: 700, color: mainStats.hintCount > 0 ? "#eab308" : colors.muted }}>{mainStats.hintCount}</div>
                            <div style={{ fontSize: "0.7rem", color: colors.muted }}>Pistas</div>
                        </div>
                        <div style={{ padding: "0.5rem", background: "white", borderRadius: "6px", border: "1px solid #f1f5f9" }}>
                            <div style={{ fontSize: "1.1rem", fontWeight: 700, color: mainStats.noteCount > 0 ? "#3b82f6" : colors.muted }}>{mainStats.noteCount}</div>
                            <div style={{ fontSize: "0.7rem", color: colors.muted }}>Notas</div>
                        </div>
                    </div>
                </div>
            )}

            <div style={{ marginTop: "1rem" }}>
                <button
                    type="button"
                    className="study-btn"
                    style={{
                        ...(mainStats.cardCount > 0 ? getButtonStyle("primary") : { ...getButtonStyle("secondary"), backgroundColor: "#f1f5f9", color: "#94a3b8", borderColor: "#e2e8f0" }),
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "0.5rem",
                        width: "100%",
                        padding: "0.8rem",
                        fontSize: "1rem"
                    }}
                    onClick={mainStats.cardCount > 0 ? handleBulkImport : undefined}
                    disabled={mainStats.cardCount === 0}
                >
                    {mainStats.cardCount > 0 ? (
                        <>
                            <span>Guardar <strong>{mainStats.cardCount}</strong> Flashcards en el Mazo</span>
                            {mainStats.keywordsCount > 0 && <Star size={18} fill="#fbbf24" stroke="#d97706" style={{ marginLeft: "0.25rem" }} />}
                        </>
                    ) : (
                        "Escribe o pega preguntas para comenzar"
                    )}
                </button>
            </div>

            {bulkError && (
                <p style={{ color: "#dc2626", marginTop: "0.5rem" }}>{bulkError}</p>
            )}
            {bulkMessage && (
                <p style={{ color: "#16a34a", marginTop: "0.5rem" }}>{bulkMessage}</p>
            )}
        </>
    )
);

const SideSectionPanel = memo(
    ({
        pdfUrl,
        pdfNumPages,
        pdfPage,
        pdfError,
        isLoadingPdf,
        pdfViewerSrc,
        onPrevPage,
        onNextPage,
        onPdfFileChange,
        sideEditorText,
        setSideEditorText,
        onReplaceBaseText,
        onAppendBaseText,

        sideMessage,
        getButtonStyle,
        onOpenCreateCard,

        // Gamification Props
        sessionGoal,
        setSessionGoal,
        sessionCount,

        // Auto-Save Prop
        autoSaveStatus,
    }) => {
        // --- Rich Data & Real-time Detection ---
        const textStats = useMemo(() => analyzeCardText(sideEditorText), [sideEditorText]);

        // Use validCards as the primary "detectedCount" for gamification
        const detectedCount = textStats.validCards;

        // --- Handlers (Interceptors) ---
        const handleReplace = () => {
            onReplaceBaseText();
            if (detectedCount > 0) setSessionCount(prev => prev + detectedCount);
        };

        const handleAppend = () => {
            onAppendBaseText();
            if (detectedCount > 0) setSessionCount(prev => prev + detectedCount);
        };

        // --- Voice Dictation Hook ---
        const { text: voiceText, isListening, isLoaded: isModelLoaded, start: startDictation, stop: stopDictation, error: voiceError } = useVoskBrowser();

        useEffect(() => {
            if (voiceText && voiceText.trim() !== "") {
                // Append with a space if there is existing text, otherwise just set it.
                setSideEditorText(prev => {
                    const spacing = prev && prev.trim().length > 0 ? " " : "";
                    return prev + spacing + voiceText;
                });
            }
        }, [voiceText, setSideEditorText]);

        // --- Derived UI Values ---
        const progressPercent = Math.min((sessionCount / sessionGoal) * 100, 100);
        const isGoalReached = sessionCount >= sessionGoal;

        return (
            <div
                style={{
                    marginTop: "1.5rem",
                    paddingTop: "1.25rem",
                    borderTop: `1px solid ${colors.border}`,
                    display: "flex",
                    flexDirection: "column",
                    gap: "0.85rem",
                }}
            >
                <div
                    style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "0.75rem",
                        flexWrap: "wrap",
                    }}
                >
                    <div>
                        <h3 style={{ margin: "0 0 0.25rem 0", color: colors.text }}>
                            Utiliza tu texto
                        </h3>
                        <p style={{ margin: 0, color: colors.muted }}>
                            Carga un PDF de referencia, navega por sus páginas y escribe al lado
                            las preguntas en el formato habitual (por ejemplo:{" "}
                            <code>1.- Pregunta / Respuesta</code>). Luego envía ese texto al
                            campo principal de la base de preguntas.
                        </p>
                    </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                    <label
                        htmlFor="pdf-file-input"
                        style={{ fontWeight: 600, color: colors.text }}
                    >
                        Sube tu PDF
                    </label>
                    <input
                        type="file"
                        id="pdf-file-input"
                        name="pdf-file-input"
                        accept="application/pdf"
                        onChange={onPdfFileChange}
                        style={{ ...textInputStyle, maxWidth: "360px", padding: "0.6rem" }}
                    />
                    {pdfError && (
                        <span style={{ color: "#dc2626", fontWeight: 600 }}>{pdfError}</span>
                    )}
                </div>

                <div
                    style={{
                        display: "flex",
                        gap: "1rem",
                        flexWrap: "wrap",
                        alignItems: "flex-start",
                    }}
                >
                    <div
                        style={{
                            flex: "1 1 320px",
                            minWidth: "300px",
                            maxWidth: "100%",
                            backgroundColor: "#f8fafc",
                            border: `1px solid ${colors.border}`,
                            borderRadius: "14px",
                            padding: "0.85rem",
                            boxShadow: "0 12px 28px rgba(15,23,42,0.08)",
                        }}
                    >
                        <div
                            style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                gap: "0.5rem",
                                marginBottom: "0.65rem",
                                flexWrap: "wrap",
                            }}
                        >
                            <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
                                <button
                                    type="button"
                                    className="study-btn secondary"
                                    style={getButtonStyle("secondary")}
                                    onClick={onPrevPage}
                                    disabled={!pdfUrl || pdfPage <= 1}
                                >
                                    Página anterior
                                </button>
                                <button
                                    type="button"
                                    className="study-btn secondary"
                                    style={getButtonStyle("secondary")}
                                    onClick={onNextPage}
                                    disabled={
                                        !pdfUrl || (pdfNumPages ? pdfPage >= pdfNumPages : false)
                                    }
                                >
                                    Página siguiente
                                </button>
                            </div>
                            <div style={{ color: colors.muted, fontWeight: 600 }}>
                                Página {pdfUrl ? pdfPage : "-"} de {pdfNumPages ?? "?"}
                            </div>
                        </div>

                        <div
                            style={{
                                width: "100%",
                                minHeight: "420px",
                                backgroundColor: "#fff",
                                border: `1px dashed ${colors.border}`,
                                borderRadius: "12px",
                                overflow: "hidden",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                            }}
                        >
                            {isLoadingPdf && (
                                <span style={{ color: colors.muted }}>Cargando PDF...</span>
                            )}
                            {!isLoadingPdf && pdfViewerSrc && (
                                <iframe
                                    title="Visor PDF"
                                    src={pdfViewerSrc}
                                    style={{
                                        width: "100%",
                                        height: "520px",
                                        border: "none",
                                    }}
                                />
                            )}
                            {!isLoadingPdf && !pdfViewerSrc && (
                                <div
                                    style={{
                                        padding: "1rem",
                                        textAlign: "center",
                                        color: colors.muted,
                                    }}
                                >
                                    Sube un PDF para previsualizarlo aquí.
                                </div>
                            )}
                        </div>
                    </div>

                    <div
                        style={{
                            flex: "1 1 320px",
                            minWidth: "300px",
                            maxWidth: "100%",
                            border: `1px solid ${colors.border}`,
                            borderRadius: "14px",
                            padding: "0.9rem",
                            background:
                                "linear-gradient(135deg, rgba(255,255,255,0.98), rgba(239,246,255,0.95))",
                            boxShadow: "0 12px 28px rgba(15,23,42,0.08)",
                        }}
                    >
                        {/* --- GAMIFICATION HEADER --- */}
                        <div style={{ marginBottom: "1rem", padding: "0.75rem", background: "rgba(255,255,255,0.6)", borderRadius: "10px", border: `1px solid ${colors.border}` }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                                <div style={{ fontSize: "0.85rem", fontWeight: 700, color: colors.textSecondary }}>
                                    PROGRESO SESIÓN
                                </div>
                                <div style={{ fontSize: "0.75rem", color: colors.muted, display: "flex", alignItems: "center", gap: "0.25rem" }}>
                                    Meta:
                                    <input
                                        type="number"
                                        value={sessionGoal}
                                        onChange={(e) => setSessionGoal(Number(e.target.value) || 1)}
                                        style={{ width: "40px", border: "none", background: "transparent", fontWeight: "bold", textAlign: "right" }}
                                    />
                                </div>
                            </div>

                            <div style={{ height: "8px", width: "100%", backgroundColor: "#e2e8f0", borderRadius: "4px", overflow: "hidden", marginBottom: "0.5rem" }}>
                                <div style={{ height: "100%", width: `${progressPercent}%`, backgroundColor: isGoalReached ? "#22c55e" : colors.primary, transition: "width 0.5s ease" }} />
                            </div>

                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                <span style={{ fontSize: "0.8rem", fontWeight: 600, color: colors.text }}>
                                    Accionadas: {sessionCount} / {sessionGoal}
                                </span>
                                {detectedCount > 0 ? (
                                    <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "#16a34a", backgroundColor: "#dcfce7", padding: "2px 6px", borderRadius: "10px" }}>
                                        +{detectedCount} detectadas
                                    </span>
                                ) : (
                                    <span style={{ fontSize: "0.75rem", color: colors.muted }}>
                                        Escribe para detectar...
                                    </span>
                                )}
                            </div>

                            {isGoalReached && (
                                <div style={{ marginTop: "0.5rem", fontSize: "0.85rem", color: "#15803d", fontWeight: "bold", textAlign: "center", animation: "bounce 1s infinite" }}>
                                    ✨ ¡Estás en racha! Meta alcanzada ✨
                                </div>
                            )}

                            {/* --- Data Density Metrics --- */}
                            <div style={{
                                marginTop: "0.75rem",
                                paddingTop: "0.5rem",
                                borderTop: "1px dashed #e2e8f0",
                                display: "flex",
                                gap: "0.75rem",
                                justifyContent: "space-around",
                                flexWrap: "wrap"
                            }}>
                                <div title="Cartas Válidas" style={{ display: "flex", alignItems: "center", gap: "0.35rem", color: textStats.validCards > 0 ? colors.primary : colors.muted, fontSize: "0.75rem", fontWeight: 600 }}>
                                    <FileCheck size={14} />
                                    <span>{textStats.validCards} Cards</span>
                                </div>
                                <div title="Palabras Clave detectadas [...]" style={{ display: "flex", alignItems: "center", gap: "0.35rem", color: textStats.keywordsCount > 0 ? "#16a34a" : colors.muted, fontSize: "0.75rem", fontWeight: 500 }}>
                                    <KeyRound size={14} />
                                    <span>{textStats.keywordsCount} Keys</span>
                                </div>
                                <div title="Pistas detectadas {...}, /extra/ o $" style={{ display: "flex", alignItems: "center", gap: "0.35rem", color: textStats.hintsCount > 0 ? "#eab308" : colors.muted, fontSize: "0.75rem", fontWeight: 500 }}>
                                    <Lightbulb size={14} />
                                    <span>{textStats.hintsCount} Hints</span>
                                </div>
                                <div title="Notas detectadas (...) o #" style={{ display: "flex", alignItems: "center", gap: "0.35rem", color: textStats.notesCount > 0 ? "#3b82f6" : colors.muted, fontSize: "0.75rem", fontWeight: 500 }}>
                                    <MessageSquare size={14} />
                                    <span>{textStats.notesCount} Notas</span>
                                </div>
                            </div>

                            {/* --- Incomplete Warning --- */}
                            {textStats.incompleteCount > 0 && (
                                <div style={{
                                    marginTop: "0.5rem",
                                    padding: "0.25rem 0.5rem",
                                    backgroundColor: "#fff7ed",
                                    border: "1px solid #fed7aa",
                                    borderRadius: "6px",
                                    color: "#c2410c",
                                    fontSize: "0.75rem",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    gap: "0.4rem",
                                    fontWeight: 500
                                }}>
                                    <span>⚠️</span>
                                    <span>Se detectaron <strong>{textStats.incompleteCount}</strong> líneas numeradas sin respuesta (falta '/')</span>
                                </div>
                            )}
                        </div>

                        <div style={{ marginBottom: "0.65rem" }}>
                            <div
                                style={{
                                    fontWeight: 700,
                                    color: colors.text,
                                    marginBottom: "0.25rem",
                                }}
                            >
                                Redacta tu base de preguntas
                            </div>
                            <div style={{ color: colors.muted, fontSize: "0.95rem" }}>
                                Usa el formato existente, por ejemplo:
                                <br />
                                <code>1.- Pregunta / Respuesta</code>
                                <br />
                                Para listas: <code>Concepto: item 1 / item 2 / item 3</code>
                            </div>
                        </div>

                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.25rem" }}>
                            <label
                                htmlFor="side-editor-text"
                                style={{ fontWeight: 600, color: colors.text }}
                            >
                                Editor lateral
                            </label>
                            {isListening && (
                                <span style={{
                                    fontSize: "0.75rem",
                                    color: "#dc2626",
                                    fontWeight: 600,
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "0.5rem",
                                    animation: "pulse 1.5s infinite"
                                }}>
                                    🔴 Escuchando... {voiceText && <span style={{ color: colors.text, opacity: 0.8 }}>"{voiceText}"</span>}
                                </span>
                            )}
                            {voiceError && (
                                <span style={{
                                    fontSize: "0.75rem",
                                    color: "#ef4444",
                                    fontWeight: 600,
                                    marginLeft: "0.5rem"
                                }}>
                                    ⚠️ {voiceError}
                                </span>
                            )}
                        </div>
                        <textarea
                            id="side-editor-text"
                            name="side-editor-text"
                            value={sideEditorText}
                            onChange={(e) => setSideEditorText(e.target.value)}
                            placeholder="Escribe aquí tus preguntas y respuestas..."
                            style={{ ...textAreaStyle, minHeight: "220px" }}
                        />

                        <div
                            style={{
                                display: "flex",
                                flexWrap: "wrap",
                                gap: "0.5rem",
                                marginTop: "0.65rem",
                            }}
                        >
                            <button
                                type="button"
                                className="study-btn primary"
                                style={getButtonStyle("primary")}
                                onClick={handleReplace} // Use wrapped handler
                            >
                                Reemplazar base de preguntas con este texto
                            </button>
                            <button
                                type="button"
                                className="study-btn secondary"
                                style={getButtonStyle("secondary")}
                                onClick={handleAppend} // Use wrapped handler
                            >
                                Agregar al final de la base actual
                            </button>

                            {/* Voice Dictation Button */}
                            <button
                                type="button"
                                className="study-btn secondary"
                                style={{
                                    ...getButtonStyle("secondary"),
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "0.5rem",
                                    backgroundColor: isListening ? "#fef2f2" : undefined,
                                    borderColor: isListening ? "#ef4444" : undefined,
                                    color: isListening ? "#dc2626" : undefined,
                                }}
                                onClick={isListening ? stopDictation : startDictation}
                                disabled={!isModelLoaded}
                                title={!isModelLoaded ? "Cargando modelo de voz..." : (isListening ? "Detener dictado" : "Iniciar dictado por voz")}
                            >
                                {!isModelLoaded ? (
                                    <>
                                        <Loader2 size={16} className="spin" />
                                        <span style={{ fontSize: "0.85rem" }}>Cargando...</span>
                                    </>
                                ) : isListening ? (
                                    <>
                                        <Square size={16} fill="#dc2626" />
                                        <span>Detener</span>
                                    </>
                                ) : (
                                    <>
                                        <Mic size={16} />
                                        <span>Dictar</span>
                                    </>
                                )}
                            </button>
                        </div>

                        {sideMessage && (
                            <div
                                style={{
                                    marginTop: "0.5rem",
                                    color: colors.primary,
                                    fontWeight: 700,
                                }}
                            >
                                {sideMessage}
                            </div>
                        )}

                        <div style={{ marginTop: "1rem" }}>
                            <div style={{ marginTop: "1rem" }}>
                                <button
                                    type="button"
                                    className="study-btn"
                                    style={{
                                        ...getButtonStyle("primary"),
                                        width: "100%",
                                        justifyContent: "center",
                                        backgroundColor: "#f59e0b", // Amber-500
                                        borderColor: "#d97706",
                                        color: "#ffffff",
                                        gap: "0.5rem"
                                    }}
                                    onClick={onOpenCreateCard}
                                    title="Guardar selección o texto actual como Carta Dato"
                                >
                                    <StickyNote size={18} />
                                    Crear Nota Rápida
                                </button>
                            </div>
                        </div>

                    </div>
                </div>
            </div>
        );
    }
);

function QuestionBank({
    decks,
    setDecks,
    activeDeckId,
    setActiveDeckId,

    setCurrentIndex,
    onOpenCreateCard,
}) {
    // State from App.jsx
    const [newDeckName, setNewDeckName] = useState("");
    const [newDeckIsList, setNewDeckIsList] = useState(false);
    const [newDeckIsProcess, setNewDeckIsProcess] = useState(false);
    const [deckError, setDeckError] = useState("");
    const [deckMessage, setDeckMessage] = useState("");

    const [bulkQuestionsText, setBulkQuestionsText] = useState("");
    const mainStats = useMemo(() => analyzeCardText(bulkQuestionsText), [bulkQuestionsText]);
    const [bulkTargetDeckId, setBulkTargetDeckId] = useState(activeDeckId || "");
    const [bulkError, setBulkError] = useState("");
    const [bulkMessage, setBulkMessage] = useState("");
    const [bulkMergeMode, setBulkMergeMode] = useState("append");

    // Local PDF/Side Panel state
    const [pdfUrl, setPdfUrl] = useState("");
    const [pdfNumPages, setPdfNumPages] = useState(null);
    const [pdfPage, setPdfPage] = useState(1);
    const [pdfError, setPdfError] = useState("");
    const [isLoadingPdf, setIsLoadingPdf] = useState(false);
    const [sideEditorText, setSideEditorText] = useState("");
    const [sideMessage, setSideMessage] = useState("");
    const [showSideSection, setShowSideSection] = useState(false);

    // Gamification State (Lifted from SidePanel)
    const [sessionGoal, setSessionGoal] = useState(10);
    const [cardsCreatedSession, setCardsCreatedSession] = useState(0);

    const objectUrlRef = useRef(null);

    // --- Auto-Save State & Logic ---
    const [autoSaveStatus, setAutoSaveStatus] = useState("");
    const saveTimeoutRef = useRef(null);

    // 1. Load on Mount
    useEffect(() => {
        const savedEditor = localStorage.getItem('flashcards_autosave_editor');
        const savedMain = localStorage.getItem('flashcards_autosave_main');

        if (savedEditor && !sideEditorText) {
            setSideEditorText(savedEditor);
        }
        if (savedMain && !bulkQuestionsText) {
            setBulkQuestionsText(savedMain);
        }
    }, []); // Run once on mount

    // 2. Save on Change (Debounced)
    useEffect(() => {
        if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);

        // Only save if there is something to save or if we need to clear (empty string)
        setStatusSaving();

        saveTimeoutRef.current = setTimeout(() => {
            localStorage.setItem('flashcards_autosave_editor', sideEditorText);
            localStorage.setItem('flashcards_autosave_main', bulkQuestionsText);
            setStatusSaved();
        }, 1000);

        return () => clearTimeout(saveTimeoutRef.current);
    }, [sideEditorText, bulkQuestionsText]);

    const setStatusSaving = useCallback(() => {
        setAutoSaveStatus("Guardando...");
    }, []);

    const setStatusSaved = useCallback(() => {
        const date = new Date();
        const time = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        setAutoSaveStatus(`Guardado ${time}`);
    }, []);

    // --- End Auto-Save ---

    // Synchronize bulkTargetDeckId with activeDeckId on mount or change if empty
    useEffect(() => {
        if (!bulkTargetDeckId && activeDeckId) {
            setBulkTargetDeckId(activeDeckId);
        }
    }, [activeDeckId, bulkTargetDeckId]);

    const getButtonStyle = useCallback((variant = "secondary", disabled = false) => {
        const baseStyle =
            variant === "primary" ? buttonStyles.primary : buttonStyles.secondary;
        const combined = { ...buttonStyles.base, ...baseStyle };
        return disabled ? { ...combined, ...disabledButtonStyle } : combined;
    }, []);

    const handleCreateDeck = () => {
        const trimmedName = newDeckName.trim();
        if (!trimmedName) {
            setDeckError("Debes ingresar un nombre para el mazo.");
            setDeckMessage("");
            return;
        }
        const exists = decks.some(
            (deck) => deck.name.toLowerCase() === trimmedName.toLowerCase()
        );
        if (exists) {
            setDeckError("Ya existe un mazo con ese nombre.");
            setDeckMessage("");
            return;
        }

        const slug = trimmedName
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "");

        const newId = `deck-${slug || "sin-nombre"}-${Date.now()}`;
        const newDeck = {
            id: newId,
            name: trimmedName,
            kind: newDeckIsList ? "list" : "normal",
            cards: [],
        };

        setDecks((prev) => [...prev, newDeck]);
        setActiveDeckId(newId);
        setBulkTargetDeckId(newId);
        setCurrentIndex(0);
        setNewDeckName("");
        setNewDeckIsList(false);
        setDeckError("");
        setDeckMessage(`Mazo "${trimmedName}" creado correctamente.`);
    };

    const handleDeleteDeck = useCallback(() => {
        const targetId = bulkTargetDeckId || activeDeckId;
        const deckToDelete = decks.find((deck) => deck.id === targetId);

        if (!deckToDelete) {
            setDeckError("Selecciona un mazo válido para eliminar.");
            setDeckMessage("");
            return;
        }

        if (decks.length <= 1) {
            setDeckError(
                "Debe existir al menos un mazo. Crea otro antes de borrar este."
            );
            setDeckMessage("");
            return;
        }

        const confirmed =
            typeof window === "undefined"
                ? true
                : window.confirm(
                    `¿Seguro que deseas eliminar el mazo "${deckToDelete.name}" y todas sus tarjetas?`
                );

        if (!confirmed) return;

        const remainingDecks = decks.filter((deck) => deck.id !== deckToDelete.id);
        const fallbackDeckId = remainingDecks[0]?.id || "";

        setDecks(remainingDecks);
        setActiveDeckId((prev) =>
            prev === deckToDelete.id ? fallbackDeckId : prev
        );
        setBulkTargetDeckId((prev) =>
            prev === deckToDelete.id ? fallbackDeckId : prev
        );

        if (activeDeckId === deckToDelete.id) {
            setCurrentIndex(0);
        }

        setDeckError("");
        setDeckMessage(`Mazo "${deckToDelete.name}" eliminado correctamente.`);
    }, [activeDeckId, bulkTargetDeckId, decks, setActiveDeckId, setDecks, setCurrentIndex]);

    const handleBulkImport = () => {
        const activeBulkDeck = decks.find((deck) => deck.id === bulkTargetDeckId);
        if (!activeBulkDeck) {
            setBulkError("Debes seleccionar un mazo de destino válido.");
            setBulkMessage("");
            return;
        }

        const trimmed = bulkQuestionsText.trim();
        if (!trimmed) {
            setBulkError(
                "Debes pegar al menos una linea con el formato Pregunta / Respuesta o Concepto: item1 / item2 / item3."
            );
            setBulkMessage("");
            return;
        }

        const result = parseBulkMixedQuestions(trimmed);
        const newCards = result.cards;
        const ignoredCount = result.ignoredCount;

        if (!newCards || newCards.length === 0) {
            setBulkError(
                "No se pudo importar ninguna tarjeta. Revisa el formato (usa '/' para separar pregunta y respuesta o ':' + '/' para listas)."
            );
            setBulkMessage("");
            return;
        }

        setDecks((prev) =>
            prev.map((deck) => {
                if (deck.id !== bulkTargetDeckId) return deck;
                const existingCards = Array.isArray(deck.cards) ? deck.cards : [];
                const updatedCards =
                    bulkMergeMode === "replace"
                        ? newCards
                        : [...existingCards, ...newCards];
                const shuffledCards = shuffle(updatedCards);
                return {
                    ...deck,
                    cards: shuffledCards,
                };
            })
        );

        if (bulkTargetDeckId === activeDeckId) {
            setCurrentIndex(0);
        }

        setBulkQuestionsText("");
        setBulkError("");
        setBulkMessage(
            `Se importaron ${newCards.length} tarjetas correctamente.` +
            (ignoredCount > 0
                ? ` Se ignoraron ${ignoredCount} línea(s) por no cumplir el formato.`
                : "")
        );

        if (bulkMergeMode === "replace") {
            setBulkMessage((prevMsg) =>
                prevMsg + " El mazo seleccionado fue sobrescrito con estas tarjetas."
            );
        }

        // --- Auto-Save Cleanup ---
        // Clear storage on successful import to start fresh
        localStorage.removeItem('flashcards_autosave_editor');
        localStorage.removeItem('flashcards_autosave_main');
        // We don't clear the text state itself because the user might want to verify what they imported,
        // but we clear the cache so if they reload they don't get stale "successfully imported" data.
        // Actually, existing logic does setBulkQuestionsText("") (line 823).
        // So we are consistent.
    };

    // PDF Logic
    useEffect(() => {
        return () => {
            if (objectUrlRef.current) {
                URL.revokeObjectURL(objectUrlRef.current);
            }
        };
    }, []);

    const resetPdfState = useCallback(() => {
        setPdfUrl("");
        setPdfNumPages(null);
        setPdfPage(1);
    }, []);

    const handlePdfFileChange = useCallback(
        async (event) => {
            const file = event.target.files?.[0];
            setSideMessage("");

            if (!file) return;

            const isPdfType = file.type === "application/pdf";
            const isPdfName = file.name?.toLowerCase().endsWith(".pdf");

            if (!isPdfType && !isPdfName) {
                setPdfError("Sube un archivo PDF válido.");
                resetPdfState();
                return;
            }

            setPdfError("");
            setIsLoadingPdf(true);
            resetPdfState();

            if (objectUrlRef.current) {
                URL.revokeObjectURL(objectUrlRef.current);
            }

            try {
                const url = URL.createObjectURL(file);
                objectUrlRef.current = url;
                setPdfUrl(url);
                setPdfPage(1);

                const arrayBuffer = await file.arrayBuffer();
                const [{ GlobalWorkerOptions, getDocument }, workerSrcModule] =
                    await Promise.all([
                        import("pdfjs-dist"),
                        import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
                    ]);

                if (workerSrcModule?.default) {
                    GlobalWorkerOptions.workerSrc = workerSrcModule.default;
                }

                const pdf = await getDocument({ data: arrayBuffer }).promise;
                setPdfNumPages(pdf.numPages || null);
            } catch (error) {
                console.error("Error al leer PDF", error);
                setPdfError("No se pudo leer el PDF. Intenta con otro archivo.");
                resetPdfState();
            } finally {
                setIsLoadingPdf(false);
            }
        },
        [resetPdfState]
    );

    const handlePrevPage = useCallback(() => {
        setPdfPage((prev) => Math.max(1, prev - 1));
    }, []);

    const handleNextPage = useCallback(() => {
        setPdfPage((prev) => {
            if (pdfNumPages) {
                return Math.min(pdfNumPages, prev + 1);
            }
            return prev + 1;
        });
    }, [pdfNumPages]);

    const handleReplaceBaseText = useCallback((addedCount = 0) => {
        setBulkQuestionsText(sideEditorText);
        setSideMessage("Base de preguntas reemplazada con tu texto.");

        // Gamification Logic
        if (typeof addedCount === 'number' && addedCount > 0) {
            setCardsCreatedSession(prev => {
                const next = prev + addedCount;
                if (next >= sessionGoal && prev < sessionGoal) {
                    confetti({
                        particleCount: 150,
                        spread: 70,
                        origin: { y: 0.6 }
                    });
                }
                return next;
            });
        }
    }, [setBulkQuestionsText, sideEditorText, sessionGoal]);

    const handleAppendBaseText = useCallback((addedCount = 0) => {
        const cleanedSide = sideEditorText;
        if (!cleanedSide) return;
        const next = bulkQuestionsText
            ? `${bulkQuestionsText.trimEnd()}\n${cleanedSide}`
            : cleanedSide;
        setBulkQuestionsText(next);
        setSideMessage("Texto agregado al final de la base actual.");

        // Gamification Logic
        if (typeof addedCount === 'number' && addedCount > 0) {
            setCardsCreatedSession(prev => {
                const next = prev + addedCount;
                if (next >= sessionGoal && prev < sessionGoal) {
                    confetti({
                        particleCount: 150,
                        spread: 70,
                        origin: { y: 0.6 }
                    });
                }
                return next;
            });
        }
    }, [bulkQuestionsText, sideEditorText, setBulkQuestionsText, sessionGoal]);

    const pdfViewerSrc = useMemo(() => {
        if (!pdfUrl) return "";
        return `${pdfUrl}#page=${pdfPage}`;
    }, [pdfUrl, pdfPage]);

    const deckOptions = useMemo(
        () =>
            (decks || []).map((deck) => ({
                id: deck.id,
                label: `${deck.name}${deck.kind === "list" ? " – [Lista]" : ""}`,
            })),
        [decks]
    );

    const isListTarget = useMemo(() => {
        const target = decks.find((d) => d.id === bulkTargetDeckId);
        return target?.kind === "list";
    }, [decks, bulkTargetDeckId]);

    return (
        <section style={layoutStyles.studyCard}>
            <div style={layoutStyles.sectionTitle}>Ingreso de cuestionarios</div>

            <h2
                style={{
                    margin: 0,
                    marginBottom: "0.5rem",
                    fontSize: "1.4rem",
                    color: colors.text,
                }}
            >
                Carga masiva de preguntas y respuestas
            </h2>

            <p
                style={{
                    color: colors.muted,
                    marginBottom: "1rem",
                    fontSize: "0.95rem",
                }}
            >
                {isListTarget ? (
                    <>
                        En modo <strong>MAZO LISTA</strong>, pega una lista por línea en el
                        siguiente formato:
                        <br />
                        <code>
                            Modos de adquirir el dominio: Ocupación / Tradición / Prescripción
                            / Accesión / Ley
                        </code>
                        <br />
                        También puedes incluir numeración:
                        <br />
                        <code>
                            1.- Derechos reales del 577: Dominio / Herencia / Usufructo / Uso
                            y habitación / ...
                        </code>
                    </>
                ) : (
                    <>
                        Pega tu listado de preguntas en el siguiente formato, una por
                        línea:
                        <br />
                        <code>
                            1.- Definición de arrendamiento / El arrendamiento es un
                            contrato...
                        </code>
                    </>
                )}
                <br />
                <span style={{ color: colors.textLight }}>
                    Puedes agregar notas escribiendo "#" al final de la línea; todo lo que
                    siga se mostrará en los pop ups pero no se evalúa como respuesta.
                </span>
                Pulsa una carta para ver su pregunta, respuesta, nota y estadisticas.
            </p>

            <DeckSelectorPanel
                newDeckName={newDeckName}
                setNewDeckName={setNewDeckName}
                newDeckIsList={newDeckIsList}
                setNewDeckIsList={setNewDeckIsList}
                newDeckIsProcess={newDeckIsProcess}
                setNewDeckIsProcess={setNewDeckIsProcess}
                getButtonStyle={getButtonStyle}
                handleCreateDeck={handleCreateDeck}
                handleDeleteDeck={handleDeleteDeck}
                deckError={deckError}
                deckMessage={deckMessage}
            />

            <BulkControlsPanel
                isListTarget={isListTarget}
                deckOptions={deckOptions}
                bulkTargetDeckId={bulkTargetDeckId}
                setBulkTargetDeckId={setBulkTargetDeckId}
                bulkMergeMode={bulkMergeMode}
                setBulkMergeMode={setBulkMergeMode}
                bulkQuestionsText={bulkQuestionsText}
                setBulkQuestionsText={setBulkQuestionsText}
                handleBulkImport={handleBulkImport}
                bulkError={bulkError}
                bulkMessage={bulkMessage}
                getButtonStyle={getButtonStyle}
                mainStats={mainStats}
            />

            <div
                style={{
                    marginTop: "1.5rem",
                    paddingTop: "1.25rem",
                    borderTop: `1px solid ${colors.border}`,
                    display: "flex",
                    flexDirection: "column",
                    gap: "0.85rem",
                }}
            >
                <div
                    style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "0.75rem",
                        flexWrap: "wrap",
                    }}
                >
                    <div>
                        <h3 style={{ margin: "0 0 0.25rem 0", color: colors.text }}>
                            Utiliza tu texto
                        </h3>
                        <p style={{ margin: 0, color: colors.muted }}>
                            Carga un PDF de referencia, navega por sus páginas y escribe al
                            lado las preguntas en el formato habitual (por ejemplo:{" "}
                            <code>1.- Pregunta / Respuesta</code>). Luego envía ese texto al
                            campo principal de la base de preguntas.
                        </p>
                    </div>
                    <button
                        type="button"
                        className="study-btn secondary"
                        style={getButtonStyle("secondary")}
                        onClick={() => setShowSideSection((prev) => !prev)}
                    >
                        {showSideSection ? "Ocultar sección" : "Mostrar sección"}
                    </button>
                </div>

                {showSideSection && (
                    <SideSectionPanel
                        pdfUrl={pdfUrl}
                        pdfNumPages={pdfNumPages}
                        pdfPage={pdfPage}
                        pdfError={pdfError}
                        isLoadingPdf={isLoadingPdf}
                        pdfViewerSrc={pdfViewerSrc}
                        onPrevPage={handlePrevPage}
                        onNextPage={handleNextPage}
                        onPdfFileChange={handlePdfFileChange}
                        sideEditorText={sideEditorText}
                        setSideEditorText={setSideEditorText}
                        onReplaceBaseText={handleReplaceBaseText}
                        onAppendBaseText={handleAppendBaseText}
                        sideMessage={sideMessage}
                        getButtonStyle={getButtonStyle}
                        onOpenCreateCard={() => onOpenCreateCard(bulkTargetDeckId || activeDeckId)}

                        // Gamification Props
                        sessionGoal={sessionGoal}
                        setSessionGoal={setSessionGoal}
                        sessionCount={cardsCreatedSession}

                        // Auto-Save Prop
                        autoSaveStatus={autoSaveStatus}
                    />
                )}
            </div>
        </section>
    );
}

export default memo(QuestionBank);
