import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import { getCachedAudioUrl, base64ToBlob } from "../utils/mediaCache";

export default function DataCardPopup({ isOpen, title, content, onClose, card }) {
  const [audioUrl, setAudioUrl] = useState(null);
  const [isCheckingAudio, setIsCheckingAudio] = useState(false);
  const [images, setImages] = useState([]);
  const audioRef = useRef(null);

  useEffect(() => {
    let isMounted = true;
    // Do not revoke cached URL inside the effect cleanup or here
    // as it is shared. Only reset local state.
    setAudioUrl(null);

    if (!card || card.type !== "cartadato") return;

    setIsCheckingAudio(true);
    const loadAudio = async () => {
      try {
        if (!window.cartadatoAudio?.getAudioBufferForCard) {
          setIsCheckingAudio(false);
          return;
        }
        const result = await window.cartadatoAudio.getAudioBufferForCard(card.id);
        if (!isMounted) return;
        if (result && result.ok && result.hasAudio && result.base64) {
          const blob = base64ToBlob(result.base64, "audio/webm");
          const url = getCachedAudioUrl(card.id, blob);
          setAudioUrl(url);
        }
      } catch (err) {
        console.error("Error obteniendo audio de CartaDato:", err);
      } finally {
        if (isMounted) {
          setIsCheckingAudio(false);
        }
      }
    };

    loadAudio();

    return () => {
      // No revocation on unmount for cached URLs
      isMounted = false;
    };
  }, [card?.id, card?.type]);

  const displayTitle = title || card?.front || "CartaDato";
  const displayContent = content ?? card?.dataContent ?? "Sin contenido";

  useEffect(() => {
    let mounted = true;
    setImages([]);

    // PRIORITY: If card has embedded Data URI images, use them directly.
    // This fixes the 'local-resource' error by bypassing disk reads.
    if (card?.supportImages && Array.isArray(card.supportImages) && card.supportImages.length > 0) {
      // Map to structure expected by UI { dataUrl: ... }
      const fromCard = card.supportImages.map(img => (typeof img === 'string' ? { dataUrl: img } : img));
      setImages(fromCard);
      return;
    }

    if (!card || card.type !== "cartadato") return;
    if (!window.cartadatoMedia?.getImagesForCard) return;

    window.cartadatoMedia
      .getImagesForCard(card.id)
      .then((result) => {
        if (!mounted) return;
        if (result?.ok && Array.isArray(result.images)) {
          setImages(result.images);
        }
      })
      .catch((err) => {
        console.error("Error obteniendo imágenes de CartaDato:", err);
      });
    return () => {
      mounted = false;
    };
  }, [card?.id, card?.type, card?.supportImages]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15,23,42,0.65)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1400,
            padding: "1.5rem",
          }}
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            style={{
              background: "linear-gradient(180deg, #e0f2fe, #e2e8f0)",
              color: "#0f172a",
              borderRadius: "16px",
              padding: "1rem 1.2rem",
              maxWidth: "720px",
              width: "100%",
              boxShadow: "0 24px 50px rgba(15,23,42,0.35)",
              position: "relative",
              border: "1px solid rgba(59,130,246,0.35)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              aria-label="Cerrar"
              onClick={onClose}
              style={{
                position: "absolute",
                top: "10px",
                right: "10px",
                background: "transparent",
                border: "none",
                cursor: "pointer",
                color: "#0f172a",
              }}
            >
              <X size={18} />
            </button>
            <div style={{ marginBottom: "0.6rem", fontSize: "1.1rem", fontWeight: 800 }}>
              {displayTitle}
            </div>
            <div
              style={{
                background: "rgba(255,255,255,0.9)",
                borderRadius: "12px",
                padding: "0.85rem",
                boxShadow: "inset 0 0 0 1px rgba(15,23,42,0.06)",
                whiteSpace: "pre-wrap",
                lineHeight: 1.5,
              }}
            >
              {displayContent}
            </div>
            {card?.type === "cartadato" && images.length > 0 && (
              <div
                style={{
                  marginTop: "1rem",
                  paddingTop: "0.75rem",
                  borderTop: "1px solid rgba(148,163,184,0.4)",
                }}
              >
                <div
                  style={{
                    fontSize: "0.85rem",
                    marginBottom: "0.4rem",
                    color: "rgba(148,163,184,1)",
                  }}
                >
                  Imágenes asociadas a esta CartaDato
                </div>
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "0.5rem",
                  }}
                >
                  {images.map((img, idx) => (
                    <div
                      key={img.fileUrl || idx}
                      style={{
                        borderRadius: "10px",
                        overflow: "hidden",
                        border: "1px solid rgba(148,163,184,0.5)",
                        maxWidth: "48%",
                      }}
                    >
                      <img
                        src={img.dataUrl || img.fileUrl}
                        alt={img.fileName || `Imagen ${idx + 1}`}
                        style={{ width: "100%", height: "auto", display: "block" }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
            {card?.type === "cartadato" && (
              <div
                style={{
                  marginTop: "1rem",
                  paddingTop: "0.75rem",
                  borderTop: "1px solid rgba(148,163,184,0.4)",
                }}
              >
                <div
                  style={{
                    fontSize: "0.85rem",
                    marginBottom: "0.4rem",
                    color: "rgba(148,163,184,1)",
                  }}
                >
                  Audio guardado para esta CartaDato
                </div>
                {audioUrl ? (
                  <>
                    <audio
                      ref={audioRef}
                      controls
                      src={audioUrl}
                      style={{ width: "100%", marginBottom: "0.4rem" }}
                    />
                    <button
                      type="button"
                      onClick={() => audioRef.current?.play()}
                      style={{
                        background: "#2563eb",
                        color: "#fff",
                        border: "none",
                        borderRadius: "10px",
                        padding: "0.5rem 0.75rem",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      ▶ Reproducir audio
                    </button>
                  </>
                ) : (
                  <div style={{ color: "#9ca3af", fontSize: "0.9rem" }}>
                    {isCheckingAudio ? "Buscando audio guardado..." : "No hay audio guardado para esta carta."}
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
