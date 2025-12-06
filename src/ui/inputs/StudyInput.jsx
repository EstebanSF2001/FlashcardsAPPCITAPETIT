import React, { useState, useEffect } from "react";
import { Send, RotateCcw } from "lucide-react";
import { textAreaStyle, buttonStyles } from "../theme";

export default function StudyInput({
    onCheck,
    placeholder = "Escribe tu respuesta aquí...",
    autoFocus = true
}) {
    const [text, setText] = useState("");

    const handleSubmit = (e) => {
        e?.preventDefault();
        if (!text.trim()) return;
        onCheck(text);
        setText(""); // Clear after submit if needed, or keep it? Usually standard clears.
        // For flashcards, usually we want to clear or show feedback. 
        // If the parent handles clearing by unmounting or changing key, we are good.
        // But if we reuse, we might need to listen to props to clear.
    };

    const handleKeyDown = (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSubmit(e);
        }
    };

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            <textarea
                style={{
                    ...textAreaStyle,
                    width: "100%",
                    minHeight: "100px",
                    resize: "vertical",
                }}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={placeholder}
                autoFocus={autoFocus}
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
                    Comprobar
                </button>
            </div>
        </div>
    );
}
