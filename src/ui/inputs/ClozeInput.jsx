import React, { useState, useEffect } from "react";
import { Send, RotateCcw } from "lucide-react";
import { clozeInputStyle, buttonStyles, colors } from "../theme";

export default function ClozeInput({
    clozeParts,
    onCheck,
    value,
    onChange
}) {
    // clozeParts structure: [{ type: "text", content: "..." }, { type: "cloze", id: 0 }]

    // Internal state fallback
    const [internalInputs, setInternalInputs] = useState({});

    const isControlled = typeof value !== "undefined";
    const inputs = isControlled ? value : internalInputs;

    useEffect(() => {
        if (!isControlled) {
            setInternalInputs({});
        }
    }, [clozeParts, isControlled]);

    const handleChange = (id, val) => {
        const newInputs = { ...inputs, [id]: val };
        if (isControlled && onChange) {
            onChange(newInputs);
        } else {
            setInternalInputs(newInputs);
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === "Enter") {
            handleSubmit();
        }
    };

    const handleSubmit = () => {
        // Pass the inputs map. Prioritize parent state access in parent handler if desired, 
        // but passing it here ensures it works for both cases.
        onCheck(inputs);
    };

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
                    onClick={() => {
                        if (isControlled && onChange) onChange({});
                        else setInternalInputs({});
                    }}
                >
                    <RotateCcw size={16} />
                    Reiniciar
                </button>
                <button
                    type="button"
                    className="study-btn primary"
                    style={{ ...buttonStyles.base, ...buttonStyles.primary, padding: "0.6rem 1.2rem" }}
                    onClick={handleSubmit}
                // disabled={!isComplete} 
                >
                    <Send size={16} />
                    Comprobar
                </button>
            </div>
        </div>
    );
}
