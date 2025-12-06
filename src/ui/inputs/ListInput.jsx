import React, { useState } from "react";
import { Send, RotateCcw } from "lucide-react";
import { textAreaStyle, buttonStyles, colors } from "../theme";

export default function ListInput({
    onCheck,
    placeholder = "Escribe los ítems separados por / o nuevas líneas...",
    countItems = 0
}) {
    const [text, setText] = useState("");

    const handleSubmit = (e) => {
        e?.preventDefault();
        if (!text.trim()) return;
        onCheck(text);
        setText("");
    };

    const handleKeyDown = (e) => {
        if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
            handleSubmit(e);
        }
    };

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            <div style={{ fontSize: "0.85rem", color: colors.textLight, marginBottom: "-0.5rem" }}>
                Se esperan {countItems} elementos. Sepáralos con <b>/</b> o <b>Enter</b>.
            </div>
            <textarea
                style={{
                    ...textAreaStyle,
                    width: "100%",
                    minHeight: "120px",
                    resize: "vertical",
                }}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={placeholder}
            />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.5rem" }}>
                <button
                    type="button"
                    className="study-btn secondary"
                    style={{ ...buttonStyles.base, ...buttonStyles.secondary, padding: "0.6rem 1rem" }}
                    onClick={() => setText("")}
                    disabled={!text}
                >
                    <RotateCcw size={16} />
                    Borrar
                </button>
                <button
                    type="button"
                    className="study-btn primary"
                    style={{ ...buttonStyles.base, ...buttonStyles.primary, padding: "0.6rem 1.2rem" }}
                    onClick={handleSubmit}
                    disabled={!text.trim()}
                >
                    <Send size={16} />
                    Comprobar Listado
                </button>
            </div>
        </div>
    );
}
