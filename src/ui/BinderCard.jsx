import React, { memo } from "react";
import { motion } from "framer-motion";
import { Sparkles, Trophy, Crown, Star } from "lucide-react";
import { getCardRarity, getBinderCardColor } from "../utils/cardUtils";
import { getLabelConfig } from "../config/cardLabels";
import { useCardImage } from "../hooks/useCardImage";

function BinderCard({
    card,
    isMobile,
    isCurrent = false,
    onClick,
    children,
    title,
    showTitle = true,
    showStats = true,
    className,
    variant = "default",
    paddingTop,
    minHeight,
    subdecks = [],
    selectionMode = false,
    selectedForSubdeck = false,
    draggable = false,
    isDragging = false,
    onDragStart,
    onDragEnd,
    bulkTagMode = false,
    bulkSelected = false,

    onToggleBulkSelect,
    imageHeight,
    rootStyle,
    cardStyle,
}) {
    if (!card) return null;

    const progressValue = Math.min(100, Math.max(0, card.colorProgress ?? 0));
    const rarity = getCardRarity(card);
    const bg = getBinderCardColor(card);
    const assetBase =
        (typeof import.meta !== "undefined" && import.meta.env?.BASE_URL) || "/";
    const fallbackCover = `${assetBase}icons/Iconobase.jpg`;
    const perfectCount = (card.perfectDays ?? []).length;
    const hasMvpBadge = perfectCount >= 3 && (card.bestScore ?? 0) >= 95;
    const labelConfig = getLabelConfig(card.labelType);
    const labelStickerSrc =
        labelConfig?.stickerImage ||
        labelConfig?.image ||
        labelConfig?.icon ||
        null;
    const showLabelSticker = !!labelStickerSrc;
    const subdeckColor =
        subdecks.find((sd) => sd.id === card.subdeckId)?.color || null;
    const rarityFrame =
        rarity === "legendary"
            ? "linear-gradient(135deg, rgba(250,204,21,0.9), rgba(249,115,22,0.9))"
            : rarity === "epic"
                ? "linear-gradient(135deg, rgba(229,231,235,0.9), rgba(148,163,184,0.9))"
                : isMobile
                    ? "#0f172a" // Flat color on mobile for common cards
                    : "linear-gradient(135deg, rgba(15,23,42,0.95), rgba(15,23,42,0.8))";
    const outerGlow =
        rarity === "legendary"
            ? "0 0 18px rgba(250,204,21,0.6)"
            : rarity === "epic"
                ? "0 0 16px rgba(148,163,184,0.45)"
                : "0 12px 24px rgba(0,0,0,0.9)";
    const finalShadow = isMobile
        ? "0 2px 5px rgba(0,0,0,0.2)" // Simple shadow on mobile
        : isCurrent
            ? `${outerGlow}, 0 0 0 2px rgba(96,165,250,0.9)`
            : outerGlow;
    const titleText = title ?? card.front ?? "Sin titulo";
    const finalImageHeight = imageHeight !== undefined
        ? imageHeight
        : variant === "study"
            ? (isMobile ? "140px" : "480px")
            : (isMobile ? "70px" : "80px");
    const isInteractive = typeof onClick === "function";
    const enableHoverAnim = isInteractive && !isMobile && !selectionMode && !bulkTagMode;

    const resolvedCover = useCardImage(card); // Validate/resolve image source


    const handleKeyDown = (e) => {
        if (!isInteractive) return;
        if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onClick();
        }
    };

    const paddingTopValue = paddingTop
        ? typeof paddingTop === "number"
            ? `${paddingTop}px`
            : paddingTop
        : variant === "study"
            ? isMobile
                ? "150%"
                : "170%"
            : isMobile
                ? "135%"
                : "125%";

    const minHeightValue =
        minHeight !== undefined
            ? (typeof minHeight === "number" ? `${minHeight}px` : minHeight)
            : variant === "study" && !isMobile
                ? "410px"
                : undefined;

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem", ...rootStyle }}>
            <motion.div
                style={{
                    position: "relative",
                    width: "100%",
                    paddingTop: paddingTopValue,
                    minHeight: minHeightValue,
                    borderRadius: "12px",
                    background: rarityFrame,
                    boxShadow: finalShadow,
                    border: subdeckColor ? `2px solid ${subdeckColor}` : undefined,
                    overflow: "visible",
                    cursor: isInteractive ? "pointer" : "default",
                    opacity: isDragging ? 0.7 : 1, // DRAG: ghost cuando se arrastra
                    transform: isDragging ? "scale(0.98)" : undefined,
                    willChange: "transform", // PERF: Hint
                    ...cardStyle,
                }}
                whileHover={enableHoverAnim ? { y: -4, scale: 1.02 } : undefined}
                // Reduce spring complexity or use ease for better perf
                transition={{ type: "tween", ease: "easeOut", duration: 0.15 }}
                onClick={onClick}
                draggable={draggable}
                onDragStart={(e) => {
                    if (draggable && onDragStart) {
                        onDragStart(e);
                    }
                }}
                onDragEnd={(e) => {
                    if (draggable && onDragEnd) {
                        onDragEnd(e);
                    }
                }}
                role={isInteractive ? "button" : undefined}
                tabIndex={isInteractive ? 0 : undefined}
                onKeyDown={handleKeyDown}
                className={className}
            >
                {/* Checkbox de etiquetado masivo */}
                {bulkTagMode && (
                    <div
                        style={{
                            position: "absolute",
                            top: 6,
                            left: 6,
                            zIndex: 20,
                            background: "rgba(15,23,42,0.85)",
                            borderRadius: "999px",
                            padding: "2px 5px",
                            boxShadow: "0 4px 10px rgba(0,0,0,0.35)",
                        }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <input
                            type="checkbox"
                            checked={bulkSelected}
                            onChange={() => onToggleBulkSelect?.(card.id)}
                            style={{ width: 14, height: 14, cursor: "pointer" }}
                        />
                    </div>
                )}

                {/* Sticker de etiqueta (esquina inferior izquierda) */}
                {showLabelSticker && (
                    <div
                        style={{
                            position: "absolute",
                            bottom: 6,
                            left: 6,
                            zIndex: 18,
                            padding: "3px 6px",
                            borderRadius: "999px",
                            background: "rgba(15,23,42,0.88)",
                            boxShadow: "0 6px 14px rgba(0,0,0,0.4)",
                            display: "flex",
                            alignItems: "center",
                            gap: "4px",
                            maxWidth: "60%",
                        }}
                    >
                        <img
                            src={labelStickerSrc}
                            alt={labelConfig?.label || card.labelType || "Etiqueta"}
                            loading="lazy"
                            decoding="async"
                            style={{
                                width: 20,
                                height: 20,
                                objectFit: "contain",
                                display: "block",
                            }}
                        />
                    </div>
                )}

                <div
                    style={{
                        position: "absolute",
                        inset: "6px",
                        borderRadius: "14px",
                        background:
                            "linear-gradient(145deg, rgba(255,255,255,0.08), rgba(15,23,42,0.9))",
                        padding: "4px",
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "space-between",
                        boxShadow: "inset 0 0 20px rgba(0,0,0,0.65)",
                        overflow: "hidden",
                    }}
                >
                    <div
                        style={{
                            position: "absolute",
                            inset: "12px",
                            borderRadius: "16px",
                            border: "1px dashed rgba(255,255,255,0.25)",
                            opacity: 0.6,
                            pointerEvents: "none",
                        }}
                    />
                    <div
                        style={{
                            position: "absolute",
                            width: "120px",
                            height: "120px",
                            top: "-60px",
                            right: "-40px",
                            borderRadius: "50%",
                            background:
                                "radial-gradient(circle, rgba(255,255,255,0.25) 0%, rgba(255,255,255,0) 70%)",
                            opacity: 0.5,
                            pointerEvents: "none",
                        }}
                    />
                    <div
                        style={{
                            position: "absolute",
                            width: "140px",
                            height: "140px",
                            bottom: "-70px",
                            left: "-50px",
                            borderRadius: "50%",
                            background:
                                "radial-gradient(circle, rgba(251,191,36,0.18) 0%, rgba(251,191,36,0) 75%)",
                            opacity: rarity === "legendary" ? 0.7 : 0.35,
                            pointerEvents: "none",
                            filter: "blur(2px)",
                        }}
                    />
                    <div
                        style={{
                            position: "absolute",
                            top: "6px",
                            right: "6px",
                            zIndex: 2,
                        }}
                    >
                        {rarity === "legendary" && (
                            <Crown size={16} color="#facc15" />
                        )}
                        {rarity === "epic" && (
                            <Star size={14} color="#e5e7eb" />
                        )}
                    </div>

                    <div
                        style={{
                            position: "relative",
                            borderRadius: "10px",
                            background: bg,
                            backgroundColor: "rgba(255,255,255,0.02)",
                            border: "1px solid rgba(255,255,255,0.1)",
                            // Aggressive removal of blur on mobile
                            backdropFilter: isMobile ? "none" : "blur(0.5px)",
                            WebkitBackdropFilter: isMobile ? "none" : "blur(0.5px)",
                            flex: 1,
                            display: "flex",
                            flexDirection: "column",
                            padding: "6px",
                            paddingBottom: "44px",
                            boxShadow: "inset 0 0 10px rgba(0,0,0,0.15)",
                        }}
                    >
                        {(resolvedCover || fallbackCover) && (
                            <div
                                style={{
                                    position: "relative",
                                    height: finalImageHeight,
                                    borderRadius: "8px",
                                    overflow: "hidden",
                                    marginBottom: "0.45rem",
                                    border: "1px solid rgba(255,255,255,0.15)",
                                    background: "linear-gradient(135deg, rgba(255,255,255,0.08), rgba(15,23,42,0.35))",
                                }}
                                // DRAG: evitar que la imagen capture el arrastre
                                onDragStart={(e) => e.preventDefault()}
                            >
                                <img
                                    src={resolvedCover || fallbackCover}
                                    alt={card.front || "Caratula"}
                                    loading="lazy"
                                    decoding="async"
                                    style={{
                                        width: "100%",
                                        height: "100%",
                                        objectFit: "cover",
                                        display: "block",
                                        userSelect: "none",
                                        pointerEvents: "none",
                                    }}
                                    draggable={false}
                                />

                            </div>
                        )}

                        {children ? (
                            <div
                                style={{
                                    display: "flex",
                                    flexDirection: "column",
                                    gap: "0.35rem",
                                    color: "#0f172a",
                                    fontWeight: 700,
                                    padding: "0.2rem",
                                    borderRadius: "8px",
                                    background: "linear-gradient(180deg, rgba(255,255,255,0.65), rgba(255,255,255,0.35))",
                                    boxShadow: "inset 0 0 0 1px rgba(15,23,42,0.04)",
                                    flex: 1,
                                }}
                            >
                                {children}
                            </div>
                        ) : null}

                    </div>

                    {hasMvpBadge && (
                        <div
                            style={{
                                position: "absolute",
                                bottom: "10px",
                                left: "10px",
                                padding: "0.2rem 0.45rem",
                                borderRadius: "999px",
                                background: "rgba(15,23,42,0.85)",
                                color: "#e5e7eb",
                                display: "flex",
                                alignItems: "center",
                                gap: "0.25rem",
                                fontSize: "0.6rem",
                                fontWeight: 700,
                            }}
                        >
                            <Trophy size={12} />
                            MVP
                        </div>
                    )}
                    {showStats && (
                        <div
                            style={{
                                position: "absolute",
                                left: "10px",
                                right: "10px",
                                bottom: "10px",
                                borderRadius: "10px",
                                background: "linear-gradient(135deg, rgba(15,23,42,0.82), rgba(15,23,42,0.72))",
                                color: "#e5e7eb",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                padding: "0.35rem 0.6rem",
                                fontSize: isMobile ? "0.65rem" : "0.68rem",
                                boxShadow: "0 6px 16px rgba(0,0,0,0.25)",
                            }}
                        >
                            <span>{Math.round(progressValue)}%</span>
                            <span
                                style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "0.25rem",
                                    fontWeight: 700,
                                }}
                            >
                                <Sparkles size={12} />
                                {perfectCount}
                            </span>
                            {rarity !== "normal" && (
                                <span style={{ fontWeight: 700 }}>
                                    {rarity === "legendary" ? "DORADA" : "PLATEADA"}
                                </span>
                            )}
                        </div>
                    )}
                    {selectionMode && (
                        <div
                            style={{
                                position: "absolute",
                                top: "8px",
                                left: "8px",
                                width: "26px",
                                height: "26px",
                                borderRadius: "999px",
                                border: "2px solid rgba(255,255,255,0.9)",
                                background: selectedForSubdeck ? "rgba(34,197,94,0.85)" : "rgba(15,23,42,0.55)",
                                color: "#fff",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                boxShadow: "0 6px 12px rgba(0,0,0,0.25)",
                                fontWeight: 900,
                                zIndex: 7,
                            }}
                        >
                            {selectedForSubdeck ? "✓" : ""}
                        </div>
                    )}
                </div>
            </motion.div>

            {showTitle && (
                <div
                    style={{
                        fontSize: "0.7rem",
                        fontWeight: 700,
                        color: "#f8fafc",
                        textAlign: "center",
                        minHeight: "1.6em",
                        textOverflow: "ellipsis",
                        overflow: "hidden",
                        whiteSpace: "nowrap",
                    }}
                    title={titleText}
                >
                    {titleText}
                </div>
            )}
        </div>
    );
}

function areBinderCardPropsEqual(prev, next) {
    const prevCard = prev.card || {};
    const nextCard = next.card || {};
    if (
        prevCard.id !== nextCard.id ||
        prevCard.front !== nextCard.front ||
        prevCard.coverImage !== nextCard.coverImage ||
        prevCard.colorProgress !== nextCard.colorProgress ||
        (prevCard.perfectDays || []).length !== (nextCard.perfectDays || []).length ||
        prevCard.bestScore !== nextCard.bestScore ||
        prevCard.labelType !== nextCard.labelType ||
        prevCard.subdeckId !== nextCard.subdeckId
    ) {
        return false;
    }

    if (
        prev.isMobile !== next.isMobile ||
        prev.isCurrent !== next.isCurrent ||
        prev.selectionMode !== next.selectionMode ||
        prev.selectedForSubdeck !== next.selectedForSubdeck ||
        prev.isDragging !== next.isDragging ||
        prev.showTitle !== next.showTitle ||
        prev.showStats !== next.showStats ||
        prev.variant !== next.variant ||
        prev.paddingTop !== next.paddingTop ||
        prev.minHeight !== next.minHeight ||
        prev.bulkTagMode !== next.bulkTagMode ||
        prev.bulkSelected !== next.bulkSelected ||
        prev.rootStyle !== next.rootStyle ||
        prev.cardStyle !== next.cardStyle
    ) {
        return false;
    }
    return true;
}

export default memo(BinderCard, areBinderCardPropsEqual);
