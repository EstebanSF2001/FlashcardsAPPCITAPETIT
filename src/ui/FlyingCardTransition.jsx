import React from "react";
import { motion } from "framer-motion";
import { colors } from "./theme";

export default function FlyingCardTransition({ fromRect, toRect, onComplete }) {
    if (!fromRect || !toRect) return null;

    const scaleStart = toRect.width ? fromRect.width / toRect.width : 1;

    return (
        <motion.div
            style={{
                position: "fixed",
                top: fromRect.top,
                left: fromRect.left,
                width: toRect.width,
                height: toRect.height,
                zIndex: 9999,
                pointerEvents: "none",
            }}
            initial={{
                x: 0,
                y: 0,
                scale: scaleStart,
                opacity: 0.9,
            }}
            animate={{
                x: toRect.left - fromRect.left,
                y: toRect.top - fromRect.top,
                scale: 1,
                opacity: 1,
            }}
            transition={{
                duration: 0.7,
                ease: "easeInOut",
            }}
            onAnimationComplete={onComplete}
        >
            <div
                style={{
                    width: "100%",
                    height: "100%",
                    borderRadius: "16px",
                    background: "linear-gradient(145deg, rgba(255,255,255,0.9), rgba(226,232,255,0.92))",
                    border: `2px solid ${colors.border}`,
                    boxShadow: "0 20px 40px rgba(15,23,42,0.25)",
                    overflow: "hidden",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                }}
            >
                <div
                    style={{
                        width: "70%",
                        height: "70%",
                        borderRadius: "12px",
                        border: `1px dashed rgba(15,23,42,0.15)`,
                        background: "linear-gradient(135deg, rgba(148,163,184,0.14), rgba(79,70,229,0.1))",
                        boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.6)",
                    }}
                />
            </div>
        </motion.div>
    );
}
