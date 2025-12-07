import React, { useState, useEffect } from "react";
import { Send, RotateCcw } from "lucide-react";
import { textAreaStyle, buttonStyles } from "../theme";

export default function StudyInput({
    onCheck,
    onGiveUp,
    value,
    onChange,
    placeholder = "Escribe tu respuesta aquí...",
    autoFocus = true
}) {
    // Internal state for uncontrolled mode fallback
    const [internalText, setInternalText] = useState("");

    const isControlled = typeof value !== "undefined";
    const text = isControlled ? value : internalText;

    const handleChange = (e) => {
        const newVal = e.target.value;
        if (isControlled && onChange) {
            onChange(newVal);
        } else {
            setInternalText(newVal);
        }
    };

    const handleSubmit = (e) => {
        e?.preventDefault();

        // Allow explicit empty check if that is intended, but usually we block empty submit?
        // App.jsx controls this check too. But here we block empty submit button.
        if (!text.trim()) return;

        onCheck(text);

        if (!isControlled) {
            setInternalText("");
        }
    };

    const handleGiveUp = () => {
        if (onGiveUp) onGiveUp();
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
                onChange={handleChange}
                onKeyDown={handleKeyDown}
                placeholder={placeholder}
                autoFocus={autoFocus}
            />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.5rem" }}>
                <button
                    type="button"
                    className="study-btn secondary"
                    style={{ ...buttonStyles.base, ...buttonStyles.secondary, padding: "0.6rem 1rem" }}
                    onClick={handleGiveUp}
                    disabled={onGiveUp ? false : !text}
                >
                    <RotateCcw size={16} />
                    {onGiveUp ? "Me rindo" : "Borrar"}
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
