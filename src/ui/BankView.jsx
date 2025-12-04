import React, { useEffect, useMemo, useRef, useState, memo } from "react";
import { colors, layoutStyles, buttonStyles, textInputStyle, selectStyle, textAreaStyle } from "./theme";

function BankView({
    isListTarget,
    newDeckName,
    setNewDeckName,
    newDeckIsList,
    setNewDeckIsList,
    handleCreateDeck,
    deckError,
    deckMessage,
    bulkTargetDeckId,
    setBulkTargetDeckId,
    decks,
    bulkMergeMode,
    setBulkMergeMode,
    bulkQuestionsText,
    setBulkQuestionsText,
    handleBulkImport,
    bulkError,
    bulkMessage,
    getButtonStyle,
    handleDeleteDeck,
}) {
    const [pdfUrl, setPdfUrl] = useState("");
    const [pdfNumPages, setPdfNumPages] = useState(null);
    const [pdfPage, setPdfPage] = useState(1);
    const [pdfError, setPdfError] = useState("");
    const [isLoadingPdf, setIsLoadingPdf] = useState(false);
    const [sideEditorText, setSideEditorText] = useState("");
    const [sideMessage, setSideMessage] = useState("");
    const [showSideSection, setShowSideSection] = useState(false);
    const objectUrlRef = useRef(null);

    useEffect(() => {
        return () => {
            if (objectUrlRef.current) {
                URL.revokeObjectURL(objectUrlRef.current);
            }
        };
    }, []);

    const resetPdfState = () => {
        setPdfUrl("");
        setPdfNumPages(null);
        setPdfPage(1);
    };

    const handlePdfFileChange = async (event) => {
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
            const [{ GlobalWorkerOptions, getDocument }, workerSrcModule] = await Promise.all([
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
    };

    const handlePrevPage = () => {
        setPdfPage((prev) => Math.max(1, prev - 1));
    };

    const handleNextPage = () => {
        setPdfPage((prev) => {
            if (pdfNumPages) {
                return Math.min(pdfNumPages, prev + 1);
            }
            return prev + 1;
        });
    };

    const handleReplaceBaseText = () => {
        setBulkQuestionsText(sideEditorText);
        setSideMessage("Base de preguntas reemplazada con tu texto.");
    };

    const handleAppendBaseText = () => {
        const cleanedSide = sideEditorText;
        if (!cleanedSide) return;
        const next = bulkQuestionsText
            ? `${bulkQuestionsText.trimEnd()}\n${cleanedSide}`
            : cleanedSide;
        setBulkQuestionsText(next);
        setSideMessage("Texto agregado al final de la base actual.");
    };

    const pdfViewerSrc = useMemo(() => {
        if (!pdfUrl) return "";
        return `${pdfUrl}#page=${pdfPage}`;
    }, [pdfUrl, pdfPage]);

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
                        En modo <strong>MAZO LISTA</strong>, pega una lista por línea en el siguiente formato:
                        <br />
                        <code>
                            Modos de adquirir el dominio: Ocupación / Tradición / Prescripción / Accesión / Ley
                        </code>
                        <br />
                        También puedes incluir numeración:
                        <br />
                        <code>
                            1.- Derechos reales del 577: Dominio / Herencia / Usufructo / Uso y habitación / ...
                        </code>
                    </>
                ) : (
                    <>
                        Pega tu listado de preguntas en el siguiente formato, una por línea:
                        <br />
                        <code>
                            1.- Definición de arrendamiento / El arrendamiento es un contrato...
                        </code>
                    </>
                )}
                <br />
                <span style={{ color: colors.textLight }}>
                    Puedes agregar notas escribiendo "#" al final de la línea; todo lo que siga se mostrará en los pop ups pero no se evalúa como respuesta.
                </span>
                Pulsa una carta para ver su pregunta, respuesta, nota y estadisticas.
            </p>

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
                    <label htmlFor="new-deck-name-input" style={{ fontWeight: 600, color: colors.text }}>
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
                            onChange={(e) => setNewDeckIsList(e.target.checked)}
                        />
                        Mazo de listas (MAZO LISTA)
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
                        style={{ ...getButtonStyle("secondary"), backgroundColor: "#fee2e2", color: "#7f1d1d" }}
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
                    <p style={{ color: "#16a34a", marginTop: "0.25rem" }}>
                        {deckMessage}
                    </p>
                )}
            </div>

            <div
                style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                    gap: "1rem",
                }}
            >
                <div>
                    <label htmlFor="bulk-target-deck" style={{ fontWeight: 600, color: colors.text }}>
                        Selecciona el mazo de destino
                    </label>
                    <select
                        id="bulk-target-deck"
                        name="bulk-target-deck"
                        value={bulkTargetDeckId}
                        onChange={(e) => setBulkTargetDeckId(e.target.value)}
                        style={selectStyle}
                    >
                        {decks.map((deck) => (
                            <option key={deck.id} value={deck.id}>
                                {deck.name} {deck.kind === "list" ? "?? [Lista]" : ""}
                            </option>
                        ))}
                    </select>
                </div>

                <div>
                    <label htmlFor="bulk-merge-mode" style={{ fontWeight: 600, color: colors.text }}>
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
                            Esta opcion eliminara las tarjetas actuales del mazo seleccionado y las reemplazara por las nuevas.
                        </p>
                    )}
                </div>
            </div>

            <div>
                <label htmlFor="bulk-questions-textarea" style={{ fontWeight: 600, color: colors.text }}>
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
Modos de adquirir el dominio: Ocupacion / Tradicion / Prescripcion / Accesion / Ley
Derechos reales del 577: Dominio / Herencia / Usufructo / Uso y habitacion / Servidumbres / Prenda / Hipoteca # Nota opcional sobre esta lista`
                            : `Ejemplo:
1.- Definicion de arrendamiento / El arrendamiento es un contrato en que...
2.- Elementos esenciales / La condicion resolutoria tacita permite...
3.- Responsabilidad / Juicio normativo en que se atribuye la obligacion de reparar a un sujeto por danio # Esta definicion viene del manual
`
                    }
                />
            </div>

            <div style={{ marginTop: "1rem" }}>
                <button
                    type="button"
                    className="study-btn primary"
                    style={getButtonStyle("primary")}
                    onClick={handleBulkImport}
                >
                    Procesar cuestionario e importar tarjetas
                </button>
            </div>

            {bulkError && (
                <p style={{ color: "#dc2626", marginTop: "0.5rem" }}>{bulkError}</p>
            )}
            {bulkMessage && (
                <p style={{ color: "#16a34a", marginTop: "0.5rem" }}>
                    {bulkMessage}
                </p>
            )}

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
                        <h3 style={{ margin: "0 0 0.25rem 0", color: colors.text }}>Utiliza tu texto</h3>
                        <p style={{ margin: 0, color: colors.muted }}>
                            Carga un PDF de referencia, navega por sus páginas y escribe al lado las preguntas en el formato
                            habitual (por ejemplo: <code>1.- Pregunta / Respuesta</code>). Luego envía ese texto al campo principal de
                            la base de preguntas.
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
                    <>
                        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                            <label htmlFor="pdf-file-input" style={{ fontWeight: 600, color: colors.text }}>Sube tu PDF</label>
                            <input
                                type="file"
                                id="pdf-file-input"
                                name="pdf-file-input"
                                accept="application/pdf"
                                onChange={handlePdfFileChange}
                                style={{ ...textInputStyle, maxWidth: "360px", padding: "0.6rem" }}
                            />
                            {pdfError && <span style={{ color: "#dc2626", fontWeight: 600 }}>{pdfError}</span>}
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
                                            onClick={handlePrevPage}
                                            disabled={!pdfUrl || pdfPage <= 1}
                                        >
                                            Página anterior
                                        </button>
                                        <button
                                            type="button"
                                            className="study-btn secondary"
                                            style={getButtonStyle("secondary")}
                                            onClick={handleNextPage}
                                            disabled={!pdfUrl || (pdfNumPages ? pdfPage >= pdfNumPages : false)}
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
                                    {isLoadingPdf && <span style={{ color: colors.muted }}>Cargando PDF...</span>}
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
                                        <div style={{ padding: "1rem", textAlign: "center", color: colors.muted }}>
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
                                <div style={{ marginBottom: "0.65rem" }}>
                                    <div style={{ fontWeight: 700, color: colors.text, marginBottom: "0.25rem" }}>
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

                                <label htmlFor="side-editor-text" style={{ fontWeight: 600, color: colors.text }}>
                                    Editor lateral
                                </label>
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
                                        onClick={handleReplaceBaseText}
                                    >
                                        Reemplazar base de preguntas con este texto
                                    </button>
                                    <button
                                        type="button"
                                        className="study-btn secondary"
                                        style={getButtonStyle("secondary")}
                                        onClick={handleAppendBaseText}
                                    >
                                        Agregar al final de la base actual
                                    </button>
                                </div>

                                {sideMessage && (
                                    <div style={{ marginTop: "0.5rem", color: colors.primary, fontWeight: 700 }}>
                                        {sideMessage}
                                    </div>
                                )}
                            </div>
                        </div>
                    </>
                )}
            </div>
        </section>
    );
}
export default memo(BankView);
