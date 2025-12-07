import React from "react";
import { motion } from "framer-motion";
import { BookOpen, Share2, Swords } from "lucide-react";
import { colors } from "./theme";

export default function PlayHub({ setPlayMode, isMobile, activeDeckType }) {
    return (
        <div style={{ maxWidth: "1400px", margin: "0 auto", padding: "2rem" }}>
            <h1 style={{
                textAlign: "center",
                fontSize: "2.5rem",
                marginBottom: "0.5rem",
                color: colors.text
            }}>
                Elige tu modo de juego
            </h1>
            <p style={{ textAlign: "center", color: colors.textLight, marginBottom: "3rem" }}>
                Selecciona cómo quieres desafiar tu memoria hoy
            </p>

            <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(4, 1fr)", gap: "2rem" }}>
                {/* Process Mode */}
                <motion.div
                    whileHover={{ y: -5, boxShadow: "0 20px 40px rgba(0,0,0,0.1)" }}
                    style={{
                        background: "linear-gradient(135deg, #fff, #f8fafc)",
                        borderRadius: "24px",
                        padding: "2rem",
                        border: `1px solid ${colors.border}`,
                        cursor: "pointer",
                        display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center",
                        boxShadow: "0 10px 20px rgba(0,0,0,0.05)"
                    }}
                    onClick={() => setPlayMode("processes")}
                >
                    <div style={{ padding: "1.5rem", background: "rgba(34,197,94,0.1)", borderRadius: "50%", marginBottom: "1.5rem", color: "#16a34a" }}>
                        <Share2 size={48} />
                    </div>
                    <h3 style={{ fontSize: "1.5rem", fontWeight: 700, margin: "0 0 0.5rem 0", color: colors.text }}>Modo Proceso</h3>
                    <p style={{ color: colors.textLight, lineHeight: 1.6 }}>Crea y estudia procedimientos legales paso a paso.</p>
                </motion.div>

                {/* Classics */}
                <motion.div
                    whileHover={{ y: -5, boxShadow: "0 20px 40px rgba(0,0,0,0.1)" }}
                    style={{
                        background: "linear-gradient(135deg, #fff, #f8fafc)",
                        borderRadius: "24px",
                        padding: "2rem",
                        border: `1px solid ${colors.border}`,
                        cursor: "pointer",
                        display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center",
                        boxShadow: "0 10px 20px rgba(0,0,0,0.05)"
                    }}
                    onClick={() => setPlayMode("classic")}
                >
                    <div style={{ padding: "1.5rem", background: "rgba(59,130,246,0.1)", borderRadius: "50%", marginBottom: "1.5rem", color: colors.primary }}>
                        <BookOpen size={48} />
                    </div>
                    <h3 style={{ fontSize: "1.5rem", fontWeight: 700, margin: "0 0 0.5rem 0", color: colors.text }}>Estudio Clásico</h3>
                    <p style={{ color: colors.textLight, lineHeight: 1.6 }}>Repaso tradicional con algoritmos de memoria para maximizar tu retención a largo plazo.</p>
                </motion.div>

                {/* Networks */}
                <motion.div
                    whileHover={{ y: -5, boxShadow: "0 20px 40px rgba(0,0,0,0.1)" }}
                    style={{
                        background: "linear-gradient(135deg, #fff, #f8fafc)",
                        borderRadius: "24px",
                        padding: "2rem",
                        border: `1px solid ${colors.border}`,
                        cursor: "pointer",
                        display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center",
                        boxShadow: "0 10px 20px rgba(0,0,0,0.05)"
                    }}
                    onClick={() => setPlayMode("networks")}
                >
                    <div style={{ padding: "1.5rem", background: "rgba(168,85,247,0.1)", borderRadius: "50%", marginBottom: "1.5rem", color: "#a855f7" }}>
                        <Share2 size={48} />
                    </div>
                    <h3 style={{ fontSize: "1.5rem", fontWeight: 700, margin: "0 0 0.5rem 0", color: colors.text }}>Redes (El Firmamento)</h3>
                    <p style={{ color: colors.textLight, lineHeight: 1.6 }}>Conecta conceptos en el firmamento y descubre relaciones entre tus tarjetas.</p>
                </motion.div>

                {/* Challenge */}
                <motion.div
                    whileHover={{ y: -5, boxShadow: "0 20px 40px rgba(0,0,0,0.1)" }}
                    style={{
                        background: "linear-gradient(135deg, #fff, #f8fafc)",
                        borderRadius: "24px",
                        padding: "2rem",
                        border: `1px solid ${colors.border}`,
                        cursor: "pointer",
                        display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center",
                        boxShadow: "0 10px 20px rgba(0,0,0,0.05)"
                    }}
                    onClick={() => setPlayMode("challenge")}
                >
                    <div style={{ padding: "1.5rem", background: "rgba(234,179,8,0.1)", borderRadius: "50%", marginBottom: "1.5rem", color: "#eab308" }}>
                        <Swords size={48} />
                    </div>
                    <h3 style={{ fontSize: "1.5rem", fontWeight: 700, margin: "0 0 0.5rem 0", color: colors.text }}>Reto (Arena)</h3>
                    <p style={{ color: colors.textLight, lineHeight: 1.6 }}>Desafíos de alta intensidad para poner a prueba tu velocidad y precisión.</p>
                </motion.div>
            </div>
            {/* End Grid */}
        </div>
    );
}
