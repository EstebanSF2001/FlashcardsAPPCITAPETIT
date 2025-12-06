import React, { useState, useEffect } from "react";
import { Send, RotateCcw } from "lucide-react";
import { clozeInputStyle, buttonStyles, colors } from "../theme";

export default function ClozeInput({
    clozeParts,
    onCheck
}) {
    // clozeParts structure assumed: [{ type: "text", content: "..." }, { type: "cloze", id: 0 }]
    // We need to manage state for each cloze slot.
    const [inputs, setInputs] = useState({});

    useEffect(() => {
        setInputs({}); // Reset on new card prop change (clozeParts change)
    }, [clozeParts]);

    const handleChange = (id, val) => {
        setInputs(prev => ({ ...prev, [id]: val }));
    };

    const handleKeyDown = (e) => {
        if (e.key === "Enter") {
            handleSubmit();
        }
    };

    const handleSubmit = () => {
        // Convert object {0: "val", 1: "val"} to array ["val", "val"] sorted by ID
        // or just pass the map if parent expects map?
        // App.jsx usually expects an array of answers corresponding to slots index.
        // Let's check how App.jsx uses it. Assuming it wants an array matching the cloze count.

        // We will pass the 'inputs' object map, let the parent parse it or normalize here.
        // Standardizing: passing the object is safer if IDs are explicit, 
        // but typically we pass array. simpler: pass inputs map.
        onCheck(inputs);
    };

    const isComplete = clozeParts.filter(p => p.type === "cloze").every(p => inputs[p.id] && inputs[p.id].trim());

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <div style={{
                lineHeight: "2",
                fontSize: "1.1rem"
            }}>
                {clozeParts.map((part, index) => {
                    if (part.type === "text") {
                        return <span key={index}>{part.content}</span>;
                    } else if (part.type === "cloze") {
                        return (
                            <input
                                key={`cloze-${part.id}`}
                                type="text"
                                style={{
                                    ...clozeInputStyle,
                                    width: "120px",
                                    margin: "0 4px",
                                    borderColor: inputs[part.id] ? colors.primary : colors.border
                                }}
                                value={inputs[part.id] || ""}
                                onChange={(e) => handleChange(part.id, e.target.value)}
                                onKeyDown={handleKeyDown}
                                placeholder="?"
                                autoComplete="off"
                            />
                        );
                    }
                    return null;
                })}
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.5rem" }}>
                <button
                    type="button"
                    className="study-btn secondary"
                    style={{ ...buttonStyles.base, ...buttonStyles.secondary, padding: "0.6rem 1rem" }}
                    onClick={() => setInputs({})}
                >
                    <RotateCcw size={16} />
                    Reiniciar
                </button>
                <button
                    type="button"
                    className="study-btn primary"
                    style={{ ...buttonStyles.base, ...buttonStyles.primary, padding: "0.6rem 1.2rem" }}
                    onClick={handleSubmit}
                // disabled={!isComplete} // Optional: allow partial submit? usually yes for feedback.
                >
                    <Send size={16} />
                    Comprobar
                </button>
            </div>
        </div>
    );
}
