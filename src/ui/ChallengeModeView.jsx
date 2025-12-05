import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Layers3, Sparkles, Trophy, RotateCcw } from "lucide-react";
import BinderCard from "./BinderCard";
import {
  colors,
  buttonStyles,
  disabledButtonStyle,
  selectStyle,
  textInputStyle,
  questionBoxStyle,
  layoutStyles,
} from "./theme";
import { compareListResponses } from "../utils/similarity";
import { computeAnswerSimilarity, computeKeywordScore } from "../utils/textUtils";
import { getCardBackText } from "../utils/cardUtils";
import { mapScoreToRecommendation } from "../utils/sm2";
import shuffle from "../utils/shuffle";

const SLOT_COUNT = 5;
const CARD_BACK_PATHS = ["/fondo/Cartaazul.png", "/fondo/cartaroja.png"];
const TABLE_PATH = "/fondo/fondoverde.jpg";
const RESULT_ANIMATION_MS = 700;
const SUCCESS_QUALITY = 5;

const CHALLENGE_CARD_WIDTH = 260;
const CHALLENGE_CARD_HEIGHT = 340;
const CHALLENGE_CARD_FRONT_SCALE = 0.9;

const challengeCardSlotStyle = {
  width: CHALLENGE_CARD_WIDTH,
  height: CHALLENGE_CARD_HEIGHT,
  minWidth: CHALLENGE_CARD_WIDTH,
  maxWidth: CHALLENGE_CARD_WIDTH,
  flex: "0 0 auto",
  flexShrink: 0,
  position: "relative",
  perspective: 1000,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  overflow: "visible",
  borderRadius: 18,
};

const challengeCardsRowStyle = {
  display: "flex",
  gap: "1rem",
  justifyContent: "space-evenly",
  alignItems: "center",
  flexWrap: "nowrap",
  overflowX: "auto",
  padding: "1.5rem 2rem 2.5rem",
};

// Genera el pool de cartas del modo Reto a partir de los mazos seleccionados.
// Se reutiliza el mismo set de cartas que los otros modos y se evita duplicar ids.
function buildChallengeCardPool(decks, selectedIds) {
  const selected = new Set(selectedIds || []);
  const pool = [];
  const seen = new Set();

  (decks || []).forEach((deck) => {
    if (!deck) return;
    if (selected.size > 0 && !selected.has(deck.id)) return;
    const cards = Array.isArray(deck.cards) ? deck.cards : [];
    cards.forEach((card) => {
      if (!card || seen.has(card.id)) return;
      seen.add(card.id);
      pool.push(card);
    });
  });

  return shuffle(pool);
}

function drawFromPool(pool, count) {
  const shuffled = shuffle([...pool]);
  return {
    selected: shuffled.slice(0, count),
    remaining: shuffled.slice(count),
  };
}

function isListCard(card) {
  return !!(card && Array.isArray(card.listItems) && card.listItems.length > 0);
}

export default function ChallengeModeView({
  decks = [],
  assetBase = "/",
  onRegisterAnswer,
}) {
  const [selectedDeckIds, setSelectedDeckIds] = useState(() =>
    (decks || []).map((deck) => deck.id)
  );
  const [slots, setSlots] = useState(() => []);
  const [availablePool, setAvailablePool] = useState([]);
  const poolRef = useRef([]);
  const [activeSlotId, setActiveSlotId] = useState(null);
  const [activeSlotIndex, setActiveSlotIndex] = useState(null);
  const [userAnswer, setUserAnswer] = useState("");
  const [collectedCount, setCollectedCount] = useState(0);
  const [isResolving, setIsResolving] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");

  const assetPrefix = useMemo(() => {
    if (!assetBase) return "";
    const trimmed = assetBase.endsWith("/") ? assetBase.slice(0, -1) : assetBase;
    return trimmed === "/" ? "" : trimmed;
  }, [assetBase]);

  const toAssetPath = useCallback(
    (path) => `${assetPrefix}${path.startsWith("/") ? path : `/${path}`}`,
    [assetPrefix]
  );

  const tableBackground = useMemo(() => toAssetPath(TABLE_PATH), [toAssetPath]);
  const backImages = useMemo(
    () => CARD_BACK_PATHS.map((path) => toAssetPath(path)),
    [toAssetPath]
  );

  const getRandomBack = useCallback(() => {
    if (!backImages || backImages.length === 0) return null;
    const idx = Math.floor(Math.random() * backImages.length);
    return backImages[idx];
  }, [backImages]);

  // Reparte 7 cartas boca abajo al entrar o al modificar el filtro de mazos.
  const rebuildSlots = useCallback(() => {
    const pool = buildChallengeCardPool(decks, selectedDeckIds);
    const { selected, remaining } = drawFromPool(pool, SLOT_COUNT);
    const initialSlots = Array.from({ length: SLOT_COUNT }).map((_, idx) => ({
      id: `slot-${idx}`,
      card: selected[idx] || null,
      cardKey: selected[idx]
        ? `${selected[idx].id}-${idx}`
        : `empty-${idx}`,
      isFlipped: false,
      status: "idle",
      backImage: getRandomBack(),
    }));

    poolRef.current = remaining;
    setAvailablePool(remaining);
    setSlots(initialSlots);
    setActiveSlotId(null);
    setUserAnswer("");
    // Reiniciamos el contador de coleccionadas al cambiar filtros.
    setCollectedCount(0);
    setStatusMessage(
      pool.length === 0
        ? "No quedan cartas disponibles con los filtros actuales."
        : ""
    );
  }, [decks, selectedDeckIds, getRandomBack]);

  useEffect(() => {
    setSelectedDeckIds((prev) => {
      const deckIds = (decks || []).map((deck) => deck.id);
      if (prev.length === 0) return deckIds;
      const valid = prev.filter((id) => deckIds.includes(id));
      const missing = deckIds.filter((id) => !valid.includes(id));
      return [...valid, ...missing];
    });
  }, [decks]);

  useEffect(() => {
    rebuildSlots();
  }, [rebuildSlots]);

  const drawNextCardFromPool = useCallback(() => {
    const pool = Array.isArray(poolRef.current) ? poolRef.current : [];
    if (pool.length === 0) {
      poolRef.current = [];
      setAvailablePool([]);
      return null;
    }
    const idx = Math.floor(Math.random() * pool.length);
    const [card] = pool.splice(idx, 1);
    poolRef.current = pool;
    setAvailablePool([...pool]);
    return card;
  }, []);

  // Al resolver una carta, la sustituimos por otra del pool y la dejamos boca abajo.
  const replaceSlotCardByIndex = useCallback(
    (slotIndex) => {
      const nextCard = drawNextCardFromPool();
      setSlots((prev) => {
        const updated = prev.map((slot, idx) =>
          idx === slotIndex
            ? {
                ...slot,
                card: nextCard,
                cardKey: nextCard
                  ? `${nextCard.id}-${Date.now()}`
                  : `${slot.id}-empty-${Date.now()}`,
                isFlipped: false,
                status: "idle",
                backImage: getRandomBack(),
              }
            : slot
        );
        const anyCard = updated.some((slot) => slot.card);
        if (!anyCard && poolRef.current.length === 0) {
          setStatusMessage(
            "No quedan más cartas en el modo Reto con los filtros actuales."
          );
        }
        return updated;
      });
    },
    [drawNextCardFromPool, getRandomBack]
  );

  const activeSlot = useMemo(() => {
    if (activeSlotIndex == null) return null;
    return slots[activeSlotIndex] || null;
  }, [slots, activeSlotIndex]);
  const activeCard = activeSlot?.card || null;
  const canAnswer =
    !!activeCard && !isResolving && userAnswer.trim().length > 0;

  const handleSlotClick = (slotIndex) => {
    if (isResolving) return;
    setSlots((prev) =>
      prev.map((slot, idx) => {
        if (!slot.card) return slot;
        if (idx === slotIndex) {
          return { ...slot, isFlipped: true, status: "idle" };
        }
        return { ...slot, isFlipped: false, status: "idle" };
      })
    );
    const clicked = slots[slotIndex];
    if (!clicked || !clicked.card) return;
    setActiveSlotId(clicked.id);
    setActiveSlotIndex(slotIndex);
    setUserAnswer("");
    setStatusMessage("");
  };

  const handleDeckSelection = (e) => {
    const values = Array.from(e.target.selectedOptions).map((opt) => opt.value);
    setSelectedDeckIds(values);
  };

  // Reutiliza la misma lógica de evaluación del modo estudio (similitud y keywords/listas).
  const evaluateAnswer = useCallback((card, answerText) => {
    if (!card) {
      return { score: 0, quality: 1, detail: null };
    }

    if (isListCard(card)) {
      const parts = (answerText || "")
        .split(/\n|\/+/)
        .map((part) => part.trim())
        .filter(Boolean);
      const result = compareListResponses(parts, card.listItems || []);
      const recommendation = mapScoreToRecommendation(result.scorePercent ?? 0);
      return {
        score: result.scorePercent ?? 0,
        quality: recommendation.quality,
        detail: { ...result, recommendation },
      };
    }

    const trimmed = (answerText || "").trim();
    const similarity = computeAnswerSimilarity(
      getCardBackText(card),
      trimmed.length > 0 ? trimmed : ""
    );

    const BASE_WEIGHT = 0.3;
    const KEYWORD_WEIGHT = 0.7;

    let finalScore = similarity.score;
    let finalDetail = { ...similarity };

    if (Array.isArray(card.keywords) && card.keywords.length > 0) {
      const keywordScoreRatio = computeKeywordScore(trimmed, card.keywords);
      if (keywordScoreRatio != null) {
        const keywordScore = Math.round(keywordScoreRatio * 100);
        finalScore = Math.round(
          KEYWORD_WEIGHT * keywordScore + BASE_WEIGHT * similarity.score
        );
        finalDetail = {
          ...similarity,
          baseScore: similarity.score,
          keywordScore,
          keywordScoreRatio,
          combinedScore: finalScore,
        };
      }
    }

    const recommendation = mapScoreToRecommendation(finalScore);
    return {
      score: finalScore,
      quality: recommendation.quality,
      detail: { ...finalDetail, recommendation },
    };
  }, []);

  const handleSubmitAnswer = (e) => {
    e.preventDefault();
    if (isResolving) return;
    if (activeSlotIndex == null) {
      setStatusMessage("Primero da vuelta una carta para responder.");
      return;
    }
    const currentActiveSlot = slots[activeSlotIndex];
    const activeCardForCheck = currentActiveSlot?.card;
    if (!activeCardForCheck) {
      setStatusMessage("No hay carta activa en el modo Reto.");
      return;
    }
    const trimmed = (userAnswer || "").trim();
    onRegisterAnswer?.(activeCardForCheck, trimmed);
    const result = evaluateAnswer(activeCardForCheck, trimmed);
    const isSuccess = result.quality >= SUCCESS_QUALITY;

    setIsResolving(true);
    setSlots((prev) =>
      prev.map((slot, idx) =>
        idx === activeSlotIndex
          ? { ...slot, status: isSuccess ? "collecting" : "fading", isFlipped: false }
          : { ...slot, isFlipped: false }
      )
    );

    setTimeout(() => {
      if (isSuccess) {
        setCollectedCount((prev) => prev + 1);
      }
      replaceSlotCardByIndex(activeSlotIndex);
      setActiveSlotId(null);
      setActiveSlotIndex(null);
      setIsResolving(false);
    }, RESULT_ANIMATION_MS);

    setUserAnswer("");
  };

  const hasCardsInSlots = useMemo(
    () => slots.some((slot) => slot.card),
    [slots]
  );

  const renderCardFace = (card) => (
    <div style={questionBoxStyle}>
      <div style={layoutStyles.questionText}>{card?.front || "Sin pregunta"}</div>
      <p style={layoutStyles.helperText}>
        Ingresa tu respuesta arriba y presiona "Responder".
      </p>
    </div>
  );

  const collectionStack = (
    <div
      style={{
        position: "relative",
        width: "120px",
        height: "160px",
      }}
      aria-label="Mazo de colección"
    >
      {[0, 1, 2].map((idx) => (
        <div
          key={idx}
          style={{
            position: "absolute",
            inset: `${idx * 6}px ${idx * 6}px auto auto`,
            width: "100%",
            height: "100%",
            backgroundImage: `url(${backImages[idx % backImages.length]})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            borderRadius: "18px",
            boxShadow: "0 12px 24px rgba(0,0,0,0.28)",
            border: "2px solid rgba(15,23,42,0.15)",
            transform: `rotate(${idx * 4}deg)`,
          }}
        />
      ))}
      <motion.div
        style={{
          position: "absolute",
          bottom: "-14px",
          right: "0",
          padding: "0.5rem 0.7rem",
          borderRadius: "12px",
          background: "linear-gradient(135deg, #22c55e, #16a34a)",
          color: "#022c22",
          fontWeight: 800,
          boxShadow: "0 14px 24px rgba(22,163,74,0.4)",
          display: "inline-flex",
          alignItems: "center",
          gap: "0.35rem",
        }}
        animate={{ scale: [1, 1.05, 1], transition: { duration: 1.8, repeat: Infinity } }}
      >
        <Trophy size={18} />
        {collectedCount}
      </motion.div>
    </div>
  );

  return (
    <div
      style={{
        width: "100%",
        minHeight: "70vh",
        padding: "1.25rem",
        borderRadius: "20px",
        backgroundImage: `url("${tableBackground}")`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        boxShadow: "0 18px 40px rgba(0,0,0,0.35)",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "radial-gradient(circle at 30% 20%, rgba(255,255,255,0.12), transparent 40%)",
          pointerEvents: "none",
        }}
      />

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1.2fr 1fr",
          gap: "1rem",
          alignItems: "flex-start",
          marginBottom: "1rem",
          position: "relative",
          zIndex: 2,
        }}
      >
        <div
          style={{
            background: "rgba(255,255,255,0.9)",
            borderRadius: "16px",
            padding: "0.9rem",
            border: `1px solid ${colors.border}`,
            boxShadow: "0 14px 28px rgba(0,0,0,0.18)",
            display: "grid",
            gridTemplateColumns: "1fr 1.4fr",
            gap: "0.75rem",
            alignItems: "stretch",
          }}
        >
          <div>
            <div
              style={{
                ...layoutStyles.sectionTitle,
                marginBottom: "0.4rem",
                display: "flex",
                alignItems: "center",
                gap: "0.35rem",
              }}
            >
              <Layers3 size={16} />
              Mazos activos
            </div>
            <select
              multiple
              value={selectedDeckIds}
              onChange={handleDeckSelection}
              style={{ ...selectStyle, minHeight: "140px", width: "100%" }}
            >
              {decks.map((deck) => (
                <option key={deck.id} value={deck.id}>
                  {deck.name}
                </option>
              ))}
            </select>
            <div style={{ marginTop: "0.35rem", fontSize: "0.85rem", color: colors.textLight }}>
              Selecciona qué mazos participan. Cambiar los filtros reinicia las 7 cartas.
            </div>
          </div>

          <form
            onSubmit={handleSubmitAnswer}
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "0.55rem",
            }}
          >
            <div style={{ ...layoutStyles.sectionTitle, marginBottom: "0" }}>
              Respuesta del reto
            </div>
            <input
              type="text"
              value={userAnswer}
              onChange={(e) => setUserAnswer(e.target.value)}
              style={{ ...textInputStyle, width: "100%" }}
              placeholder={
                activeCard
                  ? "Escribe tu respuesta y presiona Responder"
                  : "Elige primero una carta boca abajo"
              }
              disabled={!hasCardsInSlots || isResolving}
            />
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              <button
                type="submit"
                className="study-btn primary"
                style={{
                  ...buttonStyles.base,
                  ...buttonStyles.primary,
                  ...(canAnswer ? {} : disabledButtonStyle),
                  padding: "0.65rem 1.1rem",
                }}
                disabled={!canAnswer}
              >
                <Sparkles size={18} />
                Responder
              </button>
              <button
                type="button"
                className="study-btn secondary"
                style={{ ...buttonStyles.base, ...buttonStyles.secondary, padding: "0.65rem 1rem" }}
                onClick={rebuildSlots}
              >
                <RotateCcw size={16} />
                Reiniciar ronda
              </button>
            </div>
            <div style={{ fontSize: "0.9rem", color: colors.textLight }}>
              {activeCard
                ? "Carta lista. Responde sin autoevaluación manual: el modo decide si aciertas."
                : "Haz click en una de las 7 cartas boca abajo para jugarla."}
            </div>
          </form>
        </div>

        <div
          style={{
            background: "rgba(15,23,42,0.86)",
            color: "#e2e8f0",
            borderRadius: "16px",
            padding: "0.85rem",
            border: "1px solid rgba(148,163,184,0.45)",
            boxShadow: "0 16px 30px rgba(0,0,0,0.35)",
            display: "grid",
            gridTemplateColumns: "1fr auto",
            gap: "0.5rem",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "0.3rem" }}>
            <div style={{ fontWeight: 800, letterSpacing: "0.05em", textTransform: "uppercase" }}>
              Mazo de colección
            </div>
            <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
              <div>
                <div style={{ fontSize: "0.78rem", color: "#cbd5e1" }}>Cartas acertadas</div>
                <div style={{ fontSize: "1.5rem", fontWeight: 900 }}>{collectedCount}</div>
              </div>
              <div>
                <div style={{ fontSize: "0.78rem", color: "#cbd5e1" }}>Cartas restantes</div>
                <div style={{ fontSize: "1.2rem", fontWeight: 800 }}>
                  {availablePool.length + slots.filter((s) => s.card).length}
                </div>
              </div>
            </div>
          </div>
          {collectionStack}
        </div>
      </div>

      <div style={{ ...challengeCardsRowStyle, position: "relative", zIndex: 2 }}>
        {slots.map((slot, slotIndex) => {
          const hasCard = !!slot.card;
          const isActive = slot.id === activeSlotId && slotIndex === activeSlotIndex;
          const isCollecting = slot.status === "collecting";
          const isFading = slot.status === "fading";
          const backFace = (
            <div
              style={{
                position: "absolute",
                inset: 0,
                backfaceVisibility: "hidden",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <img
                src={slot.backImage}
                alt="Dorso de carta"
                style={{
                  width: "100%",
                  height: "100%",
                  maxWidth: "100%",
                  maxHeight: "100%",
                  objectFit: "contain",
                  borderRadius: "18px",
                  boxShadow: "0 12px 24px rgba(0,0,0,0.35)",
                  border: "2px solid rgba(15,23,42,0.2)",
                  display: "block",
                }}
              />
            </div>
          );

          const frontFace = hasCard ? (
            <motion.div
              style={{
                position: "absolute",
                inset: 0,
                backfaceVisibility: "hidden",
                transform: "rotateY(180deg)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <div
                style={{
                  width: "100%",
                  height: "100%",
                  maxWidth: "100%",
                  maxHeight: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  transform: `scale(${CHALLENGE_CARD_FRONT_SCALE})`,
                  transformOrigin: "center",
                }}
              >
                <div
                  style={{
                    width: "100%",
                    height: "100%",
                  }}
                >
                  <BinderCard
                    card={slot.card}
                    variant="study"
                    paddingTop="150%"
                    className={`study-card-animated${
                      isCollecting ? " card-correct" : isFading ? " card-wrong" : ""
                    }`}
                  >
                    {renderCardFace(slot.card)}
                  </BinderCard>
                </div>
              </div>
            </motion.div>
          ) : (
            <div
              style={{
                position: "absolute",
                inset: 0,
                backfaceVisibility: "hidden",
                transform: "rotateY(180deg)",
                borderRadius: "18px",
                border: "2px dashed rgba(15,23,42,0.4)",
                background: "rgba(255,255,255,0.9)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 700,
                color: colors.muted,
              }}
            >
              Sin carta
            </div>
          );

          return (
            <div key={slot.id} style={challengeCardSlotStyle}>
              <motion.div
                style={{
                  position: "absolute",
                  inset: 0,
                  transformStyle: "preserve-3d",
                  cursor: hasCard && !isResolving ? "pointer" : "default",
                }}
                animate={
                  isCollecting
                    ? { x: 180, y: -140, scale: 0.6, opacity: 0 }
                    : isFading
                      ? { opacity: 0, y: 20, scale: 0.94 }
                      : { rotateY: slot.isFlipped ? 180 : 0, scale: isActive ? 1.02 : 1, opacity: 1 }
                }
                transition={{
                  duration: isCollecting || isFading ? 0.55 : 0.6,
                  ease: "easeInOut",
                }}
                onClick={() => (hasCard ? handleSlotClick(slotIndex) : null)}
              >
                {backFace}
                {frontFace}
              </motion.div>
            </div>
          );
        })}
      </div>

      {statusMessage && (
        <div
          style={{
            marginTop: "1rem",
            padding: "0.85rem 1rem",
            background: "rgba(15,23,42,0.9)",
            color: "#e2e8f0",
            borderRadius: "14px",
            border: "1px solid rgba(148,163,184,0.5)",
            fontWeight: 700,
            textAlign: "center",
            zIndex: 2,
            position: "relative",
          }}
        >
          {statusMessage}
        </div>
      )}
    </div>
  );
}
