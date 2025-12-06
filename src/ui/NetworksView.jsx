import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    Network,
    Plus,
    ArrowRight,
    Search,
    BookOpen,
    X,
    Database,
    Grid,
    Trash2
} from "lucide-react";
import { colors, layoutStyles, buttonStyles, textInputStyle } from "./theme";

function NetworksView({ networks = [], decks = [], onSaveNetwork, onStudyNetwork, onDeleteNetwork }) {
    const [viewState, setViewState] = useState("list"); // "list" | "create" | "edit"
    const [editingNetwork, setEditingNetwork] = useState(null);

    // --- Editor State ---
    const [networkName, setNetworkName] = useState("");
    const [selectedCardIds, setSelectedCardIds] = useState(new Set());
    const [searchQuery, setSearchQuery] = useState("");

    const allCards = useMemo(() => {
        return decks.flatMap(d => d.cards || []).filter(c => c && c.id);
    }, [decks]);

    const filteredCards = useMemo(() => {
        if (!searchQuery.trim()) return [];
        const query = searchQuery.toLowerCase();
        return allCards.filter(card => {
            const front = (card.front || "").toLowerCase();
            // Exclude cards already selected to avoid duplicates in search result (optional choice)
            // For this UI, maybe better to show them but mark as added? 
            // Requirement says "Left: Search... Right: List of added". 
            // Let's filter out already added ones from left column for clarity.
            if (selectedCardIds.has(card.id)) return false;
            return front.includes(query);
        });
    }, [allCards, searchQuery, selectedCardIds]);

    const selectedCardsList = useMemo(() => {
        return allCards.filter(c => selectedCardIds.has(c.id));
    }, [allCards, selectedCardIds]);

    const handleStartCreate = () => {
        setNetworkName("");
        setSelectedCardIds(new Set());
        setSearchQuery("");
        setViewState("create");
        setEditingNetwork(null);
    };

    const handleStartEdit = (net) => {
        setNetworkName(net.name);
        setSelectedCardIds(new Set(net.cardIds));
        setSearchQuery("");
        setEditingNetwork(net);
        setViewState("edit");
    };

    const handleSave = () => {
        if (!networkName.trim()) return;

        const newNetwork = {
            id: editingNetwork ? editingNetwork.id : `net-${Date.now()}`,
            name: networkName.trim(),
            cardIds: Array.from(selectedCardIds),
        };

        onSaveNetwork(newNetwork);
        setViewState("list");
    };

    const toggleCard = (cardId) => {
        setSelectedCardIds(prev => {
            const next = new Set(prev);
            if (next.has(cardId)) {
                next.delete(cardId);
            } else {
                next.add(cardId);
            }
            return next;
        });
    };

    if (viewState === "list") {
        return (
            <div style={layoutStyles.container}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem" }}>
                    <div>
                        <h1 style={{ fontSize: "2rem", fontWeight: 800, color: colors.text, marginBottom: "0.5rem", display: "flex", alignItems: "center", gap: "0.75rem" }}>
                            <Network size={32} color={colors.primary} />
                            Redes de Conocimiento
                        </h1>
                        <p style={{ color: colors.muted }}>Conecta conceptos a través de diferentes mazos.</p>
                    </div>
                    <button
                        onClick={handleStartCreate}
                        style={{
                            ...buttonStyles.base,
                            ...buttonStyles.primary,
                            display: "flex",
                            alignItems: "center",
                            gap: "0.5rem"
                        }}
                    >
                        <Plus size={20} />
                        Crear nueva red
                    </button>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "1.5rem" }}>
                    {networks.length === 0 ? (
                        <div style={{ gridColumn: "1/-1", textAlign: "center", padding: "4rem", color: colors.muted, border: `2px dashed ${colors.border}`, borderRadius: "1rem" }}>
                            <Network size={48} style={{ marginBottom: "1rem", opacity: 0.5 }} />
                            <p>No has creado ninguna red todavía.</p>
                        </div>
                    ) : (
                        networks.map(net => (
                            <motion.div
                                key={net.id}
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                style={{
                                    background: "white",
                                    borderRadius: "1rem",
                                    padding: "1.5rem",
                                    boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
                                    border: `1px solid ${colors.border}`,
                                    display: "flex",
                                    flexDirection: "column",
                                    gap: "1rem"
                                }}
                            >
                                <div>
                                    <h3 style={{ fontSize: "1.25rem", fontWeight: 700, marginBottom: "0.5rem" }}>{net.name}</h3>
                                    <div style={{ display: "flex", gap: "1rem", fontSize: "0.9rem", color: colors.muted }}>
                                        <span style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}>
                                            <Database size={14} /> {net.cardIds?.length || 0} cartas
                                        </span>
                                    </div>
                                </div>

                                <div style={{ display: "flex", gap: "0.5rem", marginTop: "auto" }}>
                                    <button
                                        onClick={() => onStudyNetwork && onStudyNetwork(net)}
                                        style={{
                                            ...buttonStyles.base,
                                            ...buttonStyles.primary,
                                            flex: 1,
                                            fontSize: "0.9rem",
                                            padding: "0.6rem"
                                        }}
                                    >
                                        Estudiar en el Firmamento
                                    </button>
                                    <button
                                        onClick={() => handleStartEdit(net)}
                                        style={{
                                            ...buttonStyles.base,
                                            ...buttonStyles.secondary,
                                            padding: "0.6rem"
                                        }}
                                    >
                                        Editar
                                    </button>
                                    {onDeleteNetwork && (
                                        <button
                                            onClick={() => {
                                                if (window.confirm("¿Estás seguro de que quieres eliminar esta red? Esta acción no se puede deshacer.")) {
                                                    onDeleteNetwork(net.id);
                                                }
                                            }}
                                            style={{
                                                ...buttonStyles.base,
                                                padding: "0.6rem",
                                                background: "#fee2e2",
                                                color: "#ef4444",
                                                border: "1px solid #fecaca"
                                            }}
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    )}
                                </div>
                            </motion.div>
                        ))
                    )}
                </div>
            </div>
        );
    }

    // Create / Edit View
    return (
        <div style={{ ...layoutStyles.container, maxWidth: "1200px" }}>
            <div style={{ marginBottom: "1.5rem" }}>
                <button
                    onClick={() => setViewState("list")}
                    style={{ background: "none", border: "none", color: colors.muted, cursor: "pointer", display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1rem" }}
                >
                    <ArrowRight size={16} transform="rotate(180)" /> Volver a la lista
                </button>
                <h2 style={{ fontSize: "1.75rem", fontWeight: 800, color: colors.text }}>
                    {viewState === "create" ? "Crear Nueva Red" : "Editar Red"}
                </h2>
            </div>

            <div style={{ marginBottom: "2rem", display: "flex", gap: "1rem", alignItems: "flex-end" }}>
                <div style={{ flex: 1 }}>
                    <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: 600, color: colors.text }}>Nombre de la Red</label>
                    <input
                        type="text"
                        value={networkName}
                        onChange={(e) => setNetworkName(e.target.value)}
                        style={{ ...textInputStyle, width: "100%" }}
                        placeholder="Ej: Conceptos de Derecho Civil..."
                    />
                </div>
                <button
                    onClick={handleSave}
                    disabled={!networkName.trim()}
                    style={{
                        ...buttonStyles.base,
                        ...buttonStyles.primary,
                        opacity: !networkName.trim() ? 0.5 : 1
                    }}
                >
                    Guardar Red
                </button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "2rem", height: "600px" }}>
                {/* Left Column: Search */}
                <div style={{ display: "flex", flexDirection: "column", gap: "1rem", background: "white", padding: "1.5rem", borderRadius: "1rem", border: `1px solid ${colors.border}`, boxShadow: "0 4px 6px -1px rgba(0,0,0,0.05)" }}>
                    <h3 style={{ fontWeight: 700, display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <Search size={18} /> Buscar Cartas
                    </h3>
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Buscar por pregunta..."
                        style={{ ...textInputStyle, width: "100%" }}
                    />
                    <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                        {filteredCards.length === 0 ? (
                            <p style={{ color: colors.muted, textAlign: "center", marginTop: "2rem" }}>
                                {searchQuery ? "No se encontraron cartas" : "Escribe para buscar..."}
                            </p>
                        ) : (
                            filteredCards.map(card => (
                                <div
                                    key={card.id}
                                    onClick={() => toggleCard(card.id)}
                                    style={{
                                        padding: "0.75rem",
                                        borderRadius: "0.5rem",
                                        border: `1px solid ${colors.border}`,
                                        cursor: "pointer",
                                        display: "flex",
                                        justifyContent: "space-between",
                                        alignItems: "center",
                                        background: "#f8fafc"
                                    }}
                                >
                                    <span style={{ fontSize: "0.9rem", fontWeight: 500 }}>{card.front.slice(0, 50)}{card.front.length > 50 && "..."}</span>
                                    <Plus size={16} color={colors.primary} />
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* Right Column: Selected */}
                <div style={{ display: "flex", flexDirection: "column", gap: "1rem", background: "white", padding: "1.5rem", borderRadius: "1rem", border: `1px solid ${colors.border}`, boxShadow: "0 4px 6px -1px rgba(0,0,0,0.05)" }}>
                    <h3 style={{ fontWeight: 700, display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <Grid size={18} /> Cartas en la Red ({selectedCardsList.length})
                    </h3>
                    <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                        {selectedCardsList.length === 0 ? (
                            <p style={{ color: colors.muted, textAlign: "center", marginTop: "2rem" }}>
                                Aún no has añadido cartas.
                            </p>
                        ) : (
                            selectedCardsList.map(card => (
                                <div
                                    key={card.id}
                                    style={{
                                        padding: "0.75rem",
                                        borderRadius: "0.5rem",
                                        border: `1px solid ${colors.border}`,
                                        display: "flex",
                                        justifyContent: "space-between",
                                        alignItems: "center",
                                        background: "#fff"
                                    }}
                                >
                                    <span style={{ fontSize: "0.9rem" }}>{card.front.slice(0, 50)}{card.front.length > 50 && "..."}</span>
                                    <button
                                        onClick={() => toggleCard(card.id)}
                                        style={{ background: "none", border: "none", cursor: "pointer", color: colors.error || "#ef4444" }}
                                    >
                                        <X size={16} />
                                    </button>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default React.memo(NetworksView);
