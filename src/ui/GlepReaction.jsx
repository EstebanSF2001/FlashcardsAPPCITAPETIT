import React from "react";
import { colors } from "./theme";

const reactionMessages = {
    success: "¡Respuesta correcta!",
    failure: "¡Sigue intentando!",
    partial: "Buen intento, repásala una vez más",
    neutral: "Concentra tu energía",
};

const reactionLabels = {
    success: "Victoria",
    failure: "Ups...",
    partial: "Casi",
    neutral: "Preparado",
};

export default function GlepReaction({
    reactionState = "neutral",
    gifSrc,
    message,
    isMobile,
    maxWidth,
    variant = "card",
}) {
    if (!gifSrc) return null;

    const tone =
        reactionState === "success"
            ? "#22c55e"
            : reactionState === "failure"
                ? "#ef4444"
                : reactionState === "partial"
                    ? "#f97316"
                    : colors.primaryDark;

    const bannerText = message ?? reactionMessages[reactionState] ?? reactionMessages.neutral;
    const badgeLabel = reactionLabels[reactionState] ?? reactionLabels.neutral;
    const isSticker = variant === "sticker";

    const containerStyle = {
        width: isMobile ? "100%" : isSticker ? "min(200px, 22vw)" : "min(240px, 24vw)",
        maxWidth: maxWidth ?? (isMobile ? "100%" : isSticker ? "220px" : "260px"),
        background: isSticker
            ? "linear-gradient(135deg, rgba(255,255,255,0.96), rgba(241,245,255,0.94))"
            : "linear-gradient(145deg, rgba(255,255,255,0.98), rgba(241,245,255,0.95))",
        borderRadius: isSticker ? "14px" : "16px",
        padding: isSticker ? "0.5rem 0.6rem" : "0.65rem 0.8rem",
        border: `1px solid ${colors.border}`,
        boxShadow: isSticker
            ? "0 10px 20px rgba(15,23,42,0.12), 0 4px 10px rgba(15,23,42,0.08)"
            : "0 14px 26px rgba(15,23,42,0.14), 0 6px 14px rgba(15,23,42,0.08)",
    };

    const imageWrapperStyle = {
        width: "100%",
        aspectRatio: isSticker ? "1 / 1" : "4 / 3",
        borderRadius: isSticker ? "12px" : "10px",
        overflow: "hidden",
        background: "#0f172a",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        boxShadow: isSticker ? "0 10px 18px rgba(15,23,42,0.12)" : "0 12px 26px rgba(15,23,42,0.14)",
        border: `1px solid ${colors.border}`,
    };

    return (
        <div style={containerStyle}>
            {!isSticker && (
                <div
                    style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "0.4rem",
                        marginBottom: "0.45rem",
                    }}
                >
                    <div
                        style={{
                            background: `${tone}1a`,
                            color: tone,
                            borderRadius: "999px",
                            padding: "0.15rem 0.65rem",
                            fontWeight: 800,
                            fontSize: "0.82rem",
                            letterSpacing: "0.01em",
                        }}
                    >
                        {badgeLabel}
                    </div>
                    <div style={{ fontSize: "0.75rem", color: colors.muted, fontWeight: 700 }}>
                        Glep reacciona
                    </div>
                </div>
            )}

            <div style={imageWrapperStyle}>
                <img
                    src={gifSrc}
                    alt="Reacción de Glep"
                    style={{ width: "100%", height: "100%", objectFit: "contain" }}
                />
            </div>

            <div
                style={{
                    marginTop: isSticker ? "0.4rem" : "0.55rem",
                    fontWeight: 800,
                    color: tone,
                    fontSize: isSticker ? "0.88rem" : "0.95rem",
                    textAlign: "center",
                }}
            >
                {bannerText}
            </div>
        </div>
    );
}
