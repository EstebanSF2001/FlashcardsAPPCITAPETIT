import React, { useState, useMemo } from "react";
import { parseProcessText } from "../utils/processParser";
import { Play, Trash2, Plus, Edit2, FileText, ArrowLeft, RotateCcw } from "lucide-react";
import { colors, buttonStyles, textInputStyle, textAreaStyle } from "./theme";

export default function ProcessManager({
    processes,
    onSaveProcess,
    onDeleteProcess,
    onStudyProcess,
    onResetProcess
}) {
    const [isCreating, setIsCreating] = useState(false);

    // Creation/Edit State
    const [title, setTitle] = useState("");
    const [content, setContent] = useState("");
    const [error, setError] = useState("");

    const handleCreate = () => {
        if (!title.trim() || !content.trim()) {
            setError("Debes ingresar un título y el contenido del proceso.");
            return;
        }

        const nodes = parseProcessText(content);
        if (nodes.length === 0) {
            setError("No se detectaron pasos. Revisa el formato (ej: '1. Paso Uno').");
            return;
        }

        const newProcess = {
            id: `proc-${Date.now()}`,
            title: title.trim(),
            nodes,
            rawContent: content, // Save raw text for editing later if needed
            createdAt: Date.now(),
        };

        onSaveProcess(newProcess);
        resetForm();
    };

    const resetForm = () => {
        setIsCreating(false);
        setTitle("");
        setContent("");
        setError("");
    };

    const handleDelete = (id, procTitle) => {
        if (window.confirm(`¿Eliminar el proceso "${procTitle}"?`)) {
            onDeleteProcess(id);
        }
    };

    if (isCreating) {
        return (
            <div style={{ maxWidth: "800px", margin: "0 auto", padding: "2rem" }}>
                <button
                    onClick={resetForm}
                    style={{
                        background: "transparent",
                        border: "none",
                        color: colors.textLight,
                        cursor: "pointer",
                        display: "flex", alignItems: "center", gap: "0.5rem",
                        marginBottom: "1rem"
                    }}
                >
                    <ArrowLeft size={16} /> Volver a la lista
                </button>

                <h2 style={{ color: colors.text, marginBottom: "1.5rem" }}>Nuevo Proceso</h2>

                <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                    <div>
                        <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: 600, color: colors.text }}>Título del Proceso</label>
                        <input
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="Ej: Juicio Ordinario Civil"
                            style={{ ...textInputStyle, width: "100%" }}
                        />
                    </div>

                    <div>
                        <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: 600, color: colors.text }}>
                            Definición (Texto Jerárquico)
                        </label>
                        <div style={{ fontSize: "0.85rem", color: colors.muted, marginBottom: "0.5rem" }}>
                            Usa el formato: `1. (Título) Contenido`, `1.1. [PLAZO] Detalle`.
                        </div>
                        <textarea
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                            rows={15}
                            style={{ ...textAreaStyle, width: "100%", fontFamily: "monospace" }}
                            placeholder={`1. (Demanda) Interposición de la demanda...
1.1. [PLAZO] 30 días para contestar
1.1.1. Excepciones Dilatorias
...`}
                        />
                    </div>

                    {error && <div style={{ color: "#ef4444", fontWeight: 600 }}>{error}</div>}

                    <div style={{ display: "flex", gap: "1rem", marginTop: "1rem" }}>
                        <button
                            onClick={handleCreate}
                            style={{ ...buttonStyles.base, ...buttonStyles.primary, flex: 1 }}
                        >
                            Guardar Proceso
                        </button>
                        <button
                            onClick={resetForm}
                            style={{ ...buttonStyles.base, ...buttonStyles.secondary, flex: 1 }}
                        >
                            Cancelar
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div style={{ maxWidth: "1000px", margin: "0 auto", padding: "2rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem" }}>
                <div>
                    <h1 style={{ fontSize: "2rem", color: colors.text, margin: 0 }}>Gestor de Procesos</h1>
                    <p style={{ color: colors.textLight, marginTop: "0.5rem" }}>
                        Crea y estudia árboles de decisión procesales.
                    </p>
                </div>
                <button
                    onClick={() => setIsCreating(true)}
                    style={{ ...buttonStyles.base, ...buttonStyles.primary, display: "flex", gap: "0.5rem" }}
                >
                    <Plus size={18} /> Nuevo Proceso
                </button>
            </div>

            {processes.length === 0 ? (
                <div style={{ textAlign: "center", padding: "4rem", color: colors.muted, border: `2px dashed ${colors.border}`, borderRadius: "16px" }}>
                    <FileText size={48} style={{ opacity: 0.3, marginBottom: "1rem" }} />
                    <p>No hay procesos creados.</p>
                    <button
                        onClick={() => setIsCreating(true)}
                        style={{ marginTop: "1rem", color: colors.primary, background: "none", border: "none", cursor: "pointer", fontWeight: 600 }}
                    >
                        Crear el primero
                    </button>
                </div>
            ) : (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "1.5rem" }}>
                    {processes.map(proc => (
                        <div key={proc.id} style={{
                            background: "white",
                            borderRadius: "16px",
                            padding: "1.5rem",
                            border: `1px solid ${colors.border}`,
                            boxShadow: "0 4px 6px rgba(0,0,0,0.02)",
                            display: "flex", flexDirection: "column", justifyContent: "space-between"
                        }}>
                            <div>
                                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: "1rem" }}>
                                    <h3 style={{ margin: 0, fontSize: "1.1rem", color: colors.text }}>{proc.title}</h3>
                                    <span style={{ fontSize: "0.75rem", background: "#f1f5f9", padding: "0.2rem 0.6rem", borderRadius: "12px", color: colors.muted }}>
                                        {proc.nodes.length} pasos
                                    </span>
                                </div>
                                <p style={{ fontSize: "0.85rem", color: colors.textLight, lineHeight: 1.5, marginBottom: "1.5rem" }}>
                                    {proc.nodes.slice(0, 3).map(n => n.title || "Paso").join(" → ")}...
                                </p>
                            </div>

                            <div style={{ display: "flex", gap: "0.75rem" }}>
                                <button
                                    onClick={() => onStudyProcess(proc)}
                                    style={{ ...buttonStyles.base, ...buttonStyles.primary, flex: 1, display: "flex", gap: "0.4rem", justifyContent: "center" }}
                                >
                                    <Play size={16} /> Estudiar
                                </button>
                                <button
                                    onClick={() => {
                                        if (window.confirm("¿Reiniciar el progreso de este proceso?")) {
                                            onResetProcess(proc.id);
                                        }
                                    }}
                                    style={{ ...buttonStyles.base, ...buttonStyles.secondary, padding: "0.75rem", color: colors.primary, background: "#fff", border: `1px solid ${colors.border}` }}
                                    title="Reiniciar Progreso"
                                >
                                    <RotateCcw size={16} />
                                </button>
                                <button
                                    onClick={() => handleDelete(proc.id, proc.title)}
                                    style={{ ...buttonStyles.base, ...buttonStyles.secondary, padding: "0.75rem", color: "#ef4444", background: "#fee2e2" }}
                                    title="Eliminar"
                                >
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
