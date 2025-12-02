import React from "react";
import { colors, layoutStyles, buttonStyles, textInputStyle, selectStyle, textAreaStyle } from "./theme";

export default function BankView({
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
}) {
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
                    <input
                        type="text"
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
                    >
                        <input
                            type="checkbox"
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
                    <label style={{ fontWeight: 600, color: colors.text }}>
                        Selecciona el mazo de destino
                    </label>
                    <select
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
                    <label style={{ fontWeight: 600, color: colors.text }}>
                        Modo de fusión
                    </label>
                    <select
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
                            ??Esta opci?n eliminar? las tarjetas actuales del mazo
                            seleccionado y las reemplazar? por las nuevas.
                        </p>
                    )}
                </div>
            </div>

            <div>
                <label style={{ fontWeight: 600, color: colors.text }}>
                    Pegado del cuestionario
                </label>
                <textarea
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
        </section>
    );
}
