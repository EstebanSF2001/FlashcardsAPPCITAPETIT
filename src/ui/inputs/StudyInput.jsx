import React, { useState, useEffect } from "react";
import { Send, RotateCcw, Mic, Square, Loader2 } from "lucide-react";
import { textAreaStyle, buttonStyles } from "../theme";
import { useVoskBrowser } from "../../hooks/useVoskBrowser";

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

    // --- Voice Dictation Hook ---
    const { text: voiceText, isListening, isLoaded: isModelLoaded, start: startDictation, stop: stopDictation, reset, error: voiceError } = useVoskBrowser();

    // Effect to append voice text to current input
    useEffect(() => {
        if (voiceText && voiceText.trim() !== "") {
            const currentVal = isControlled ? value : internalText;
            const spacing = currentVal && currentVal.trim().length > 0 ? " " : "";
            const newVal = currentVal + spacing + voiceText;

            if (isControlled && onChange) {
                onChange(newVal);
            } else {
                setInternalText(newVal);
            }
            // Clear the hook's buffer immediately after consuming
            reset();
        }
    }, [voiceText, reset, isControlled, value, internalText, onChange]);
    // ----------------------------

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
            {/* Status Indicartor for Voice */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                {isListening && (
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.8rem", color: "#ef4444", fontWeight: 600 }} className="animate-pulse">
                        <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "#ef4444" }}></span>
                        Escuchando... {voiceText ? `"${voiceText}"` : ""}
                    </div>
                )}
                {voiceError && (
                    <div style={{ fontSize: "0.8rem", color: "#ef4444", fontWeight: 600 }}>
                        ⚠️ {voiceError}
                    </div>
                )}
            </div>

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
                {/* Voice Button */}
                <button
                    type="button"
                    className="study-btn secondary"
                    style={{
                        ...buttonStyles.base,
                        ...buttonStyles.secondary,
                        padding: "0.6rem 1rem",
                        color: isListening ? "#ef4444" : "inherit",
                        borderColor: isListening ? "#ef4444" : undefined
                    }}
                    onClick={isListening ? stopDictation : startDictation}
                    disabled={!isModelLoaded}
                    title={!isModelLoaded ? "Cargando voz..." : (isListening ? "Detener dictado" : "Dictar respuesta")}
                >
                    {!isModelLoaded ? <Loader2 size={16} className="spin" /> : (isListening ? <Square size={16} fill="currentColor" /> : <Mic size={16} />)}
                </button>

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
