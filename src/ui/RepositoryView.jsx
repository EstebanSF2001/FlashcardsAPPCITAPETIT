import React, { useEffect, useState, useMemo, useRef } from "react";
import { ArrowLeft, MessageSquare, Lightbulb, Music, Image as ImageIcon, Play, Pause, X } from "lucide-react";
import { colors, buttonStyles } from "./theme";
import { useCardImage } from "../hooks/useCardImage";

const styles = {
    container: {
        backgroundColor: "#f8fafc",
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        padding: "1rem",
        fontFamily: "'Inter', system-ui, sans-serif",
        color: colors.text,
    },
    header: {
        width: "100%",
        maxWidth: "700px",
        display: "flex",
        alignItems: "center",
        marginBottom: "1.5rem",
        position: "relative",
    },
    backButton: {
        background: "none",
        border: "none",
        padding: "0.5rem",
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        gap: "0.5rem",
        color: colors.textLight,
        fontWeight: 600,
        fontSize: "0.9rem",
        borderRadius: "8px",
        transition: "background 0.2s",
    },
    title: {
        fontSize: "1.25rem",
        fontWeight: 800,
        color: colors.text,
        marginLeft: "0.5rem",
    },
    feedContainer: {
        width: "100%",
        maxWidth: "700px",
        display: "flex",
        flexDirection: "column",
        gap: "1.5rem",
        paddingBottom: "3rem",
    },
    card: {
        backgroundColor: "#ffffff",
        borderRadius: "16px",
        boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03)",
        padding: "1.25rem",
        display: "flex",
        flexDirection: "column",
        gap: "0.75rem",
        border: `1px solid ${colors.border}`,
        transition: "transform 0.2s ease, box-shadow 0.2s ease",
    },
    cardHeader: {
        display: "flex",
        alignItems: "center",
        gap: "0.6rem",
        marginBottom: "0.25rem",
    },
    cardTypeIcon: {
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: "32px",
        height: "32px",
        borderRadius: "50%",
        backgroundColor: "rgba(59, 130, 246, 0.1)",
        color: "#2563eb",
    },
    cardMeta: {
        fontSize: "0.85rem",
        color: colors.textLight,
    },
    cardTitle: {
        fontSize: "1rem",
        fontWeight: 700,
        color: colors.primaryDark,
        lineHeight: 1.4,
    },
    cardBody: {
        fontSize: "0.95rem",
        lineHeight: 1.6,
        color: colors.text,
        whiteSpace: "pre-wrap",
    },
    mediaContainer: {
        marginTop: "0.75rem",
        borderRadius: "12px",
        overflow: "hidden",
        border: `1px solid ${colors.border}`,
        position: "relative",
    },
    image: {
        width: "100%",
        height: "auto",
        display: "block",
        maxHeight: "400px",
        objectFit: "cover",
    },
    loadMoreBtn: {
        ...buttonStyles.base,
        ...buttonStyles.secondary,
        width: "100%",
        padding: "0.85rem",
        marginTop: "1rem",
        justifyContent: "center",
    },
    galleryGrid: {
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(80px, 1fr))",
        gap: "0.5rem",
        marginTop: "0.5rem",
    },
    galleryItem: {
        aspectRatio: "1",
        borderRadius: "8px",
        overflow: "hidden",
        border: `1px solid ${colors.border}`,
        cursor: "pointer",
        position: "relative",
    },
    galleryImg: {
        width: "100%",
        height: "100%",
        objectFit: "cover",
    },
    audioPlayer: {
        display: "flex",
        alignItems: "center",
        gap: "0.75rem",
        marginTop: "0.75rem",
        backgroundColor: "#f1f5f9",
        padding: "0.75rem 1rem",
        borderRadius: "12px",
        border: `1px solid ${colors.border}`,
    },
    playBtn: {
        width: "36px",
        height: "36px",
        borderRadius: "50%",
        backgroundColor: colors.primary,
        color: "white",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        border: "none",
        cursor: "pointer",
        flexShrink: 0,
    },
    modalOverlay: {
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "rgba(0,0,0,0.85)",
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "column",
    },
    modalImage: {
        maxWidth: "90%",
        maxHeight: "80vh",
        objectFit: "contain",
        borderRadius: "8px",
    },
    modalClose: {
        position: "absolute",
        top: "20px",
        right: "20px",
        background: "white",
        borderRadius: "50%",
        padding: "0.5rem",
        border: "none",
        cursor: "pointer",
        zIndex: 10000,
    },
};

function RepositoryCard({ item }) {
    const isDataCard = item.type === "datacard";
    const [audioUrl, setAudioUrl] = useState(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const audioRef = useRef(null);
    const [galleryImages, setGalleryImages] = useState([]);
    const [selectedImage, setSelectedImage] = useState(null);

    const hasCover = !!item.image;

    // Use the hook to safely resolve the cover image (avoids file:// errors)
    // We construct a proxy card object because the hook expects { id, coverImage }
    const realId = isDataCard ? item.id.replace("data-", "") : null;
    const proxyCard = useMemo(() => isDataCard ? { id: realId, coverImage: item.image } : null, [isDataCard, realId, item.image]);
    const coverSrc = useCardImage(proxyCard);

    useEffect(() => {
        if (!isDataCard || !realId) return;

        // 2. Audio: Use buffer instead of path to avoid file:// restriction
        if (window.cartadatoAudio?.getAudioBufferForCard) {
            window.cartadatoAudio.getAudioBufferForCard(realId).then((res) => {
                if (res?.ok && res.hasAudio && res.base64) {
                    try {
                        const binary = atob(res.base64);
                        const array = [];
                        for (let i = 0; i < binary.length; i++) {
                            array.push(binary.charCodeAt(i));
                        }
                        const blob = new Blob([new Uint8Array(array)], { type: "audio/webm" });
                        const url = URL.createObjectURL(blob);
                        setAudioUrl(url);
                    } catch (e) {
                        console.error("Error converting audio base64:", e);
                    }
                }
            });
        }

        // 3. Images: Fetch full gallery for the grid
        if (window.cartadatoMedia?.getImagesForCard) {
            window.cartadatoMedia.getImagesForCard(realId).then((res) => {
                if (res?.ok && Array.isArray(res.images)) {
                    setGalleryImages(res.images);
                }
            });
        }
    }, [isDataCard, realId]);

    const handlePlay = () => {
        if (!audioUrl) return;

        if (!audioRef.current) {
            audioRef.current = new Audio(audioUrl);
            audioRef.current.onended = () => setIsPlaying(false);
            audioRef.current.onpause = () => setIsPlaying(false);
            audioRef.current.onerror = (e) => {
                console.error("Audio playback error:", e);
                setIsPlaying(false);
            };
        }

        audioRef.current.play()
            .then(() => setIsPlaying(true))
            .catch(e => {
                console.error("Play error:", e);
                setIsPlaying(false);
            });
    };

    const handlePause = () => {
        if (audioRef.current) {
            audioRef.current.pause();
            setIsPlaying(false);
        }
    };

    return (
        <article style={styles.card}>
            <div style={styles.cardHeader}>
                <div
                    style={{
                        ...styles.cardTypeIcon,
                        backgroundColor: item.type === "comment" ? "rgba(236, 72, 153, 0.1)" : "rgba(59, 130, 246, 0.1)",
                        color: item.type === "comment" ? "#db2777" : "#2563eb",
                    }}
                >
                    {item.type === "comment" ? <MessageSquare size={16} /> : <Lightbulb size={16} />}
                </div>
                <div style={{ display: "flex", flexDirection: "column" }}>
                    <span style={{ fontWeight: 600, fontSize: "0.9rem", color: colors.text }}>
                        {item.type === "comment" ? "Nota Personal" : "Dato de Interés"}
                    </span>
                    <span style={styles.cardMeta}>
                        {new Date(item.date).toLocaleDateString()} · {item.deckName}
                    </span>
                </div>
            </div>

            {item.type === "comment" ? (
                <>
                    <div style={{ fontSize: "0.9rem", color: colors.textLight, marginBottom: "0.25rem" }}>
                        En: <span style={{ fontWeight: 600 }}>{item.cardTitle}</span>
                    </div>
                    <div style={{ ...styles.cardBody, fontStyle: "italic", borderLeft: "3px solid #e2e8f0", paddingLeft: "0.75rem" }}>
                        "{item.text}"
                    </div>
                </>
            ) : (
                <>
                    <div style={styles.cardTitle}>{item.title}</div>
                    <div style={styles.cardBody}>{item.content}</div>

                    {/* Main Cover Image - Only render if we have a valid resolved source */}
                    {hasCover && coverSrc && (
                        <div style={styles.mediaContainer} onClick={() => setSelectedImage(coverSrc)}>
                            <img
                                src={coverSrc}
                                alt="Cover"
                                style={{ ...styles.image, cursor: "pointer" }}
                                loading="lazy"
                            />
                        </div>
                    )}

                    {/* Gallery Grid */}
                    {galleryImages.length > 0 && (
                        <div style={styles.galleryGrid}>
                            {galleryImages.map((img, idx) => (
                                <div
                                    key={idx}
                                    style={styles.galleryItem}
                                    onClick={() => setSelectedImage(img.fileUrl || img.dataUrl)}
                                >
                                    <img
                                        src={img.fileUrl || img.dataUrl}
                                        alt={img.fileName}
                                        style={styles.galleryImg}
                                        loading="lazy"
                                    />
                                </div>
                            ))}
                        </div>
                    )}

                    {audioUrl && (
                        <div style={styles.audioPlayer}>
                            <button onClick={isPlaying ? handlePause : handlePlay} style={styles.playBtn}>
                                {isPlaying ? <Pause size={18} /> : <Play size={18} fill="currentColor" />}
                            </button>
                            <div style={{ fontSize: "0.85rem", fontWeight: 600, color: colors.text }}>
                                {isPlaying ? "Reproduciendo..." : "Reproducir audio"}
                            </div>
                        </div>
                    )}
                </>
            )}

            {selectedImage && (
                <div style={styles.modalOverlay} onClick={() => setSelectedImage(null)}>
                    <button style={styles.modalClose} onClick={() => setSelectedImage(null)}>
                        <X size={24} color="black" />
                    </button>
                    <img
                        src={selectedImage}
                        style={styles.modalImage}
                        alt="Zoom"
                        onClick={(e) => e.stopPropagation()}
                    />
                </div>
            )}
        </article>
    );
}

export default function RepositoryView({ decks, onBack, studyJournal = [] }) {
    const [viewMode, setViewMode] = useState("repo"); // "repo" | "journal"
    const [items, setItems] = useState([]);
    const [displayCount, setDisplayCount] = useState(10);
    const [hasMore, setHasMore] = useState(false);

    // --- Repo Content Memo ---
    const fullContent = useMemo(() => {
        const rawComments = [];
        const rawDataCards = [];

        if (Array.isArray(decks)) {
            decks.forEach((deck) => {
                if (Array.isArray(deck.cards)) {
                    deck.cards.forEach((card) => {
                        if (Array.isArray(card.comments) && card.comments.length > 0) {
                            card.comments.forEach((comment) => {
                                rawComments.push({
                                    type: "comment",
                                    id: `comm-${comment.id}-${card.id}`,
                                    date: comment.date,
                                    cardTitle: card.front,
                                    text: comment.text,
                                    deckName: deck.name,
                                });
                            });
                        }
                        if (card.type === "cartadato") {
                            rawDataCards.push({
                                type: "datacard",
                                id: `data-${card.id}`,
                                date: card.nextReview || new Date().toISOString(),
                                title: card.front,
                                content: card.dataContent,
                                deckName: deck.name,
                                image: card.coverImage,
                            });
                        }
                    });
                }
            });
        }

        const combined = [...rawComments, ...rawDataCards].sort((a, b) => {
            return new Date(b.date).getTime() - new Date(a.date).getTime();
        });

        return combined;
    }, [decks]);

    useEffect(() => {
        const limit = 10;
        setItems(fullContent.slice(0, limit));
        setHasMore(fullContent.length > limit);
        setDisplayCount(limit);
    }, [fullContent]);

    const handleLoadMore = () => {
        const nextCount = displayCount + 10;
        setItems(fullContent.slice(0, nextCount));
        setDisplayCount(nextCount);
        setHasMore(fullContent.length > nextCount);
    };

    return (
        <div style={styles.container}>
            <header style={styles.header}>
                <button style={styles.backButton} onClick={onBack}>
                    <ArrowLeft size={20} />
                </button>
                <h1 style={styles.title}>Repositorio</h1>
                <div style={{ marginLeft: "auto", display: "flex", gap: "0.5rem" }}>
                    <button
                        onClick={() => setViewMode("repo")}
                        style={{
                            ...buttonStyles.base,
                            backgroundColor: viewMode === "repo" ? colors.primary : "transparent",
                            color: viewMode === "repo" ? "#fff" : colors.textLight,
                            padding: "0.4rem 0.8rem",
                            fontSize: "0.85rem"
                        }}
                    >
                        Contenido
                    </button>
                    <button
                        onClick={() => setViewMode("journal")}
                        style={{
                            ...buttonStyles.base,
                            backgroundColor: viewMode === "journal" ? colors.primary : "transparent",
                            color: viewMode === "journal" ? "#fff" : colors.textLight,
                            padding: "0.4rem 0.8rem",
                            fontSize: "0.85rem"
                        }}
                    >
                        Diario
                    </button>
                </div>
            </header>

            {viewMode === "repo" ? (
                <div style={styles.feedContainer}>
                    {items.length === 0 ? (
                        <div style={{ ...styles.feedContainer, alignItems: "center", marginTop: "4rem", color: colors.muted }}>
                            <p>No hay contenido en el repositorio.</p>
                            <p style={{ fontSize: "0.9rem" }}>Agrega notas a tus tarjetas o crea Cartas de Dato para verlas aquí.</p>
                        </div>
                    ) : (
                        items.map((item) => (
                            <RepositoryCard key={item.id} item={item} />
                        ))
                    )}

                    {hasMore && (
                        <button onClick={handleLoadMore} style={styles.loadMoreBtn}>
                            Cargar anteriores
                        </button>
                    )}
                </div>
            ) : (
                <div style={styles.feedContainer}>
                    {studyJournal.length === 0 ? (
                        <div style={{ ...styles.feedContainer, alignItems: "center", marginTop: "4rem", color: colors.muted }}>
                            <p>No hay registros en el diario aún.</p>
                            <p style={{ fontSize: "0.9rem" }}>Completa tu sesión de hoy para ver tu progreso mañana.</p>
                        </div>
                    ) : (
                        studyJournal.map((entry, idx) => (
                            <div key={idx} style={styles.card}>
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                    <div style={{ fontWeight: 700, fontSize: "1.1rem", color: colors.primaryDark }}>
                                        {new Date(entry.date).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                                    </div>
                                    <div style={{
                                        backgroundColor: "#f0f9ff",
                                        color: "#0369a1",
                                        padding: "0.3rem 0.8rem",
                                        borderRadius: "999px",
                                        fontWeight: 600,
                                        fontSize: "0.9rem"
                                    }}>
                                        {entry.count} repasos
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            )}
        </div>
    );
}
