import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";


import { motion, AnimatePresence } from "framer-motion";


import {


  Play,


  BookOpen,


  Database,


  Layers3,


  CheckCircle2,


  XCircle,


  CircleHelp,


  Sparkles,


  Trophy,


  Star,


  Flame,

  RotateCcw,

  Crown,


  PartyPopper,
  Network,
  Gamepad2,
  Share2,
  Swords,
  ArrowLeft,
  Construction,
  Newspaper,
  Copy,
  Check,
} from "lucide-react";


import {


  colors,


  layoutStyles,


  buttonStyles,


  disabledButtonStyle,


  chipStyle,


  metaItemStyle,


  progressTrackStyle,


  progressFillStyle,


  summaryStatItemStyle,


  summaryStatLabelStyle,


  summaryStatValueStyle,


  controlCardStyle,


  controlLabelStyle,


  selectStyle,


  textAreaStyle,


  clozeInputStyle,


  textInputStyle,


  feedbackCardStyle,


  questionBoxStyle,


  warningCardStyle,


  miniBinderContainerStyle,
  miniBinderGridStyle,
  miniBinderCardStyle,
  miniBinderCardInnerStyle,
  buttonClassStyles,
} from "./ui/theme";

import ProcessBoard from "./ui/ProcessBoard";
import ProcessManager from "./ui/ProcessManager";
import CorrectionPopup from "./ui/CorrectionPopup";
import DataCardPopup from "./ui/DataCardPopup";
import { useDeckManager } from "./hooks/useDeckManager";
import { useProcessManager } from "./hooks/useProcessManager";
import { useStudySession } from "./hooks/useStudySession";
import { useAudioRecorder } from "./hooks/useAudioRecorder";
import { useCardFilter } from "./hooks/useCardFilter";
import { useCardImage } from "./hooks/useCardImage";
import { getInitialStateFromStorage, saveStateToStorage } from "./utils/storage";
import {
  MOJIBAKE_REPLACEMENTS,
  fixMojibakeString,

  removeDiacritics,
  normalizeWord,
  normalizeForCompare,
  normalizeListItem,
  highlightMatches,
  tokenizeForSimilarity,
  computeAnswerSimilarity,
  computeKeywordScore,
  stripSuffixForSimilarity,
  escapeRegExp,
  splitNoteFromText,
} from "./utils/textUtils";
import { updateCardWithQuality, mapScoreToRecommendation } from "./utils/sm2";
import {
  computeWordSimilarityForList,
  compareListAnswers,
  buildMixedOptionsForCard,
} from "./utils/listUtils";
import { exportDeckToText } from "./utils/exportUtils";
import { levenshtein } from "./utils/similarity";


import {
  parseCloze,
  generateAutoClozeTemplate,
  getClozeTemplateForCard,
} from "./utils/clozeUtils";
import {
  animalGallery,
  getRandomAnimalId,
  getCardAnimalImage,
  getCardBackText,
  createEmptyCard,
  buildInitialsHint,
  buildWordSampleMap,
  updateWordStatsForCard,
  summarizeWordStats,
  shuffle,
} from "./utils/cardUtils";
import { STUDY_MODES } from "./config/studyModes";


// --- Hint Modal Component ---
function HintModal({ hint, onClose }) {
  if (!hint) return null;
  return (
    <div style={{
      position: "fixed",
      inset: 0,
      backgroundColor: "rgba(0,0,0,0.4)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      zIndex: 1300,
      padding: "1rem"
    }} onClick={onClose}>
      <div style={{
        backgroundColor: "#fffbe6",
        border: "2px solid #fbbf24",
        borderRadius: "16px",
        padding: "1.5rem",
        maxWidth: "400px",
        width: "100%",
        boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)",
        position: "relative"
      }} onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.8rem", color: "#d97706", fontWeight: 700, fontSize: "1.1rem" }}>
          <Sparkles size={20} />
          <span>Pista</span>
        </div>
        <div style={{ fontSize: "1rem", color: "#451a03", lineHeight: 1.6 }}>
          {hint}
        </div>
        <button
          onClick={onClose}
          style={{
            marginTop: "1.2rem",
            width: "100%",
            backgroundColor: "#f59e0b",
            color: "white",
            border: "none",
            borderRadius: "10px",
            padding: "0.6rem",
            fontWeight: 600,
            cursor: "pointer",
            fontSize: "0.95rem"
          }}
        >
          Entendido
        </button>
      </div>
    </div>
  );
}

const StudyView = React.lazy(() => import("./ui/StudyView"));
const QuestionBank = React.lazy(() => import("./ui/QuestionBank"));
const BinderView = React.lazy(() => import("./ui/BinderView"));
const ChallengeModeView = React.lazy(() => import("./ui/ChallengeModeView"));
const NetworksView = React.lazy(() => import("./ui/NetworksView"));
const NetworkPlayView = React.lazy(() => import("./ui/NetworkPlayView"));
const RepositoryView = React.lazy(() => import("./ui/RepositoryView"));
const PlayHub = React.lazy(() => import("./ui/PlayHub"));

import StudyInput from "./ui/inputs/StudyInput";
import ListInput from "./ui/inputs/ListInput";
import ClozeInput from "./ui/inputs/ClozeInput";








/** @typedef {import("./config/studyModes").StudyModeId} StudyModeId */





const choiceOptionsGridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
  gap: "1rem",
  marginTop: "1rem",
};





const choiceOptionStyle = {


  borderRadius: "18px",


  padding: "1rem 1.1rem",


  border: `1px solid ${colors.border}`,


  background:


    "linear-gradient(145deg, rgba(255,255,255,0.94), rgba(237,242,255,0.92))",


  boxShadow: "0 14px 26px rgba(15, 23, 42, 0.08)",


  cursor: "pointer",


  transition:


    "transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease, background 0.2s ease",


  position: "relative",


  overflow: "hidden",


};





const LIST_STUDY_MODES = [


  { id: "list-written", label: "Listado escrito" },


  { id: "list-slots", label: "Listado casillas" },


  { id: "list-mixed", label: "Listado mezclado" },


];





const LIST_MODE_IDS = LIST_STUDY_MODES.map((mode) => mode.id);





const REACTION_GIFS = {
  neutral: "glep-smiling-friends.gif",
  success: "glep-dance.gif",
  failure: "enojado.gif",
  partial: "glep-coffee.gif",
};







const STORAGE_KEY = "flashcards-memorizacion-state";


const COLOR_PROGRESS_DAILY_MAX = 24;





const modeColorContribution = {


  written: 6,


  cloze: 5,


  choice: 5,


  initials: 4,


  mental: 3,


  "list-written": 4,


  "list-slots": 4,


  "list-mixed": 4,


};





const getColorContributionForMode = (mode) =>
  modeColorContribution[mode] ?? 1;





const assetBase =


  (typeof import.meta !== "undefined" && import.meta.env?.BASE_URL) || "/";

// Paleta para submazos (se usa al crear nuevos subdecks desde el Binder).
const SUBDECK_COLORS = ["#F59E0B", "#60A5FA", "#34D399", "#F472B6", "#A78BFA", "#F97316"];

// FASE 1: helpers de tipo de carta y modo efectivo
function isListCard(card) {
  return !!(card && Array.isArray(card.listItems) && card.listItems.length > 0);
}

function getEffectiveModeForCard(requestedMode, card, options = {}) {
  const baseMode =
    requestedMode === "random"
      ? options.randomResolvedMode || "mental"
      : requestedMode;

  const list = isListCard(card);

  if (list) {
    if (baseMode === "written") return "list-written";
    if (baseMode === "cloze") return "list-slots";
    if (baseMode === "choice") return "list-mixed";
    if (!["list-written", "list-slots", "list-mixed"].includes(baseMode)) {
      return "list-written";
    }
  } else {
    if (baseMode === "list-written") return "written";
    if (baseMode === "list-slots") return "cloze";
    if (baseMode === "list-mixed") return "choice";
  }

  return baseMode;
}


















function extractKeywordsFromDefinition(rawDefinition) {


  const keywordRegex = /\[([^\]]+)\]/g;


  const keywords = [];


  let match;


  while ((match = keywordRegex.exec(rawDefinition)) !== null) {


    const keyword = match[1].trim();


    if (keyword) {


      keywords.push(keyword);


    }


  }


  const cleanDefinition = rawDefinition.replace(keywordRegex, "$1");


  return { cleanDefinition, keywords };


}



/* ========= Utilidad de importación masiva ========= */










/* ========= Datos de ejemplo ========= */





const todayISO = new Date().toISOString();





const initialCards = [


  {


    id: "c1",


    front: "Definición de arrendamiento (art. 1915 CC chileno).",


    back:


      "El arrendamiento es un contrato en que las dos partes se obligan recíprocamente, " +


      "la una a conceder el goce de una cosa, obra o servicio, y la otra a pagar por este goce, obra o servicio un precio determinado.",


    note: "",


    clozeBack:


      "El arrendamiento es un contrato en que las dos partes se obligan {recíprocamente}, " +


      "la una a {conceder el goce de una cosa, obra o servicio}, y la otra a {pagar un precio determinado}.",


    tags: ["arrendamiento", "definición"],


    nextReview: todayISO,


    easeFactor: 2.5,


    intervalDays: 0,


    repetitions: 0,


    totalAttempts: 0,


    totalScoreAccum: 0,


    bestScore: 0,


    perfectDays: [],


    animalId: "arc-de-triomphe",


    colorProgress: 0,


    colorProgressToday: 0,


    colorProgressDate: null,


    wordStats: {},


  },


  {


    id: "c2",


    front:


      "Elementos esenciales de un contrato bilateral con condiciones resolutorias tácitas.",


    back:


      "En todo contrato bilateral se entiende incorporada de pleno derecho la condición resolutoria tácita, que permite al acreedor resolver el contrato por incumplimiento grave de la contraparte.",


    clozeBack:


      "En todo contrato {bilateral} se entiende {incorporada de pleno derecho} la condición {resolutoria tácita}, " +


      "que permite al acreedor {resolver el contrato} por {incumplimiento grave} de la contraparte.",


    tags: ["condición resolutoria tácita"],


    nextReview: todayISO,


    easeFactor: 2.5,


    intervalDays: 0,


    repetitions: 0,


    totalAttempts: 0,


    totalScoreAccum: 0,


    bestScore: 0,


    perfectDays: [],


    animalId: "big-ben",


    colorProgress: 0,


    colorProgressToday: 0,


    colorProgressDate: null,


    wordStats: {},


  },


  {


    id: "c3",


    front: "¿Qué caracteriza a las obligaciones recíprocas en un contrato bilateral?",


    back:


      "En las obligaciones recíprocas cada parte es a la vez acreedora y deudora, y el cumplimiento de una está condicionado al cumplimiento de la otra.",


    note: "",


    clozeBack: null,


    tags: ["obligaciones recíprocas"],


    nextReview: todayISO,


    easeFactor: 2.5,


    intervalDays: 0,


    repetitions: 0,


    totalAttempts: 0,


    totalScoreAccum: 0,


    bestScore: 0,


    perfectDays: [],


    animalId: "taj-mahal",


    colorProgress: 0,


    colorProgressToday: 0,


    colorProgressDate: null,


    wordStats: {},


  },


];





function SuccessGRP({ mode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -10, scale: 0.95 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      style={{
        position: "absolute",
        top: "-10px",
        right: "16px",
        background: "linear-gradient(135deg, #22c55e, #4ade80)",
        color: "#022c22",
        padding: "0.4rem 0.75rem",
        borderRadius: "999px",
        boxShadow: "0 12px 25px rgba(22,163,74,0.45)",
        display: "flex",
        alignItems: "center",
        gap: "0.4rem",
        fontSize: "0.8rem",
        fontWeight: 700,
        zIndex: 10,
      }}
    >


      <PartyPopper size={16} />


      <span>


        {mode === "written" && "¡Respuesta top!"}


        {mode === "cloze" && "¡Cloze perfecto!"}


        {mode === "initials" && "¡La reconstruiste genial!"}


        {mode === "mental" && "¡Memoria afilada!"}


        {!mode && "¡Bien hecho!"}


      </span>


      <Sparkles size={14} />


    </motion.div >


  );


}









function BinderCardModal({ card, onClose, averageScore, wordSummary, onSave }) {
  if (!card) return null;

  const isDataCard = card.type === "cartadato";

  const [isEditing, setIsEditing] = useState(false);
  const [editFront, setEditFront] = useState(card.front || "");
  const [editBack, setEditBack] = useState(card.type === "cartadato" ? card.dataContent || "" : card.back || getCardBackText(card) || "");
  const [editNote, setEditNote] = useState(card.note || "");
  const [editCover, setEditCover] = useState(card.coverImage || "");
  const [editType, setEditType] = useState(card.type === "cartadato" ? "data" : isListCard(card) ? "list" : "written");
  const [editError, setEditError] = useState("");
  const [editMessage, setEditMessage] = useState("");
  const [modalAudioUrl, setModalAudioUrl] = useState(null);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [editPendingAudioFile, setEditPendingAudioFile] = useState(null);
  const [editPendingImages, setEditPendingImages] = useState([]);
  const [editPendingSupportImages, setEditPendingSupportImages] = useState([]); // Data URIs
  const [editImagePreviews, setEditImagePreviews] = useState([]);
  const MAX_COVER_BYTES = 1.5 * 1024 * 1024; // ~1.5MB
  const MAX_COVER_DIMENSION = 1200;
  const typeSelectId = `binder-edit-type-${card.id}`;
  const editQuestionId = `binder-edit-front-${card.id}`;
  const editAnswerId = `binder-edit-back-${card.id}`;
  const editNoteId = `binder-edit-note-${card.id}`;

  useEffect(() => {
    setIsEditing(false);
    setEditFront(card.front || "");
    setEditBack(card.type === "cartadato" ? card.dataContent || "" : card.back || getCardBackText(card) || "");
    setEditNote(card.note || "");
    setEditCover(card.coverImage || "");
    setEditType(card.type === "cartadato" ? "data" : isListCard(card) ? "list" : "written");
    setEditError("");
    setEditMessage("");
    if (modalAudioUrl) {
      URL.revokeObjectURL(modalAudioUrl);
    }
    setModalAudioUrl(null);
    setEditPendingAudioFile(null);
    if (editImagePreviews.length > 0) {
      editImagePreviews.forEach((url) => URL.revokeObjectURL(url));
    }
    setEditImagePreviews([]);
    setEditPendingImages([]);
  }, [card]);

  useEffect(() => {
    let mounted = true;
    if (modalAudioUrl) {
      URL.revokeObjectURL(modalAudioUrl);
    }
    setModalAudioUrl(null);
    if (!isDataCard || !card.id || !window.cartadatoAudio?.getAudioBufferForCard) {
      return () => {
        mounted = false;
      };
    }
    setIsLoadingAudio(true);
    window.cartadatoAudio
      .getAudioBufferForCard(card.id)
      .then((result) => {
        if (!mounted) return;
        if (result?.ok && result.hasAudio && result.base64) {
          const binary = atob(result.base64);
          const len = binary.length;
          const bytes = new Uint8Array(len);
          for (let i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i);
          const blob = new Blob([bytes], { type: "audio/webm" });
          const url = URL.createObjectURL(blob);
          setModalAudioUrl(url);
        }
      })
      .catch((err) => {
        console.error("Error obteniendo audio de CartaDato (CardBinder):", err);
      })
      .finally(() => {
        if (mounted) setIsLoadingAudio(false);
      });
    return () => {
      mounted = false;
      if (modalAudioUrl) {
        URL.revokeObjectURL(modalAudioUrl);
      }
    };
  }, [card.id, card.type]);

  const resolvedCover = useCardImage(card);

  const bestWords = wordSummary?.best || [];
  const worstWords = wordSummary?.worst || [];

  const highlightKeywords = (text, keywords) => {
    if (!text || !Array.isArray(keywords) || keywords.length === 0) return text || "";
    const safeKeywords = keywords
      .map((kw) => kw && kw.trim())
      .filter(Boolean)
      .sort((a, b) => b.length - a.length);
    if (safeKeywords.length === 0) return text;
    const pattern = safeKeywords.map((kw) => kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
    const regex = new RegExp(`(${pattern})`, "gi");
    return text.split(regex).map((part, idx) =>
      regex.test(part) ? (
        <span key={`${part}-${idx}`} style={{ backgroundColor: "rgba(34,197,94,0.25)", padding: "0 3px", borderRadius: "4px" }}>
          {part}
        </span>
      ) : (
        <span key={`${part}-${idx}`}>{part}</span>
      )
    );
  };

  const formatWords = (entries) =>
    entries.length === 0
      ? "Sin datos"
      : entries
        .map((entry) => `${entry.label} (${Math.round(entry.accuracy * 100)}%)`)
        .join(" · ");

  const handleTypeChange = (nextType) => {
    if (nextType === editType) return;
    const normalizedNext = nextType === "list" ? "list" : nextType === "data" ? "data" : "written";
    if (normalizedNext === "list") {
      const items = (editBack || "")
        .split("/")
        .map((item) => item.trim())
        .filter(Boolean);
      setEditBack(items.join(" / "));
    } else {
      const items = (editBack || "")
        .split("/")
        .map((item) => item.trim())
        .filter(Boolean);
      const merged = items.length > 0 ? items.join(" / ") : (editBack || "");
      setEditBack(merged);
    }
    setEditType(normalizedNext);
    setEditError("");
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditFront(card.front || "");
    setEditBack(card.type === "cartadato" ? card.dataContent || "" : card.back || getCardBackText(card) || "");
    setEditNote(card.note || "");
    setEditCover(card.coverImage || "");
    setEditType(card.type === "cartadato" ? "data" : isListCard(card) ? "list" : "written");
    setEditError("");
    setEditPendingAudioFile(null);
    if (editImagePreviews.length > 0) {
      editImagePreviews.forEach((url) => URL.revokeObjectURL(url));
    }
    setEditImagePreviews([]);
    setEditPendingImages([]);
    setEditPendingSupportImages([]);
  };

  const handleSelectEditAudioFile = (event) => {
    const file = event?.target?.files?.[0];
    setEditPendingAudioFile(file || null);
  };

  const handleSelectEditImages = async (event) => {
    const files = Array.from(event?.target?.files || []);
    if (editImagePreviews.length > 0) {
      editImagePreviews.forEach((url) => URL.revokeObjectURL(url));
    }
    setEditPendingImages(files); // Keep for legacy
    const previews = files.map((file) => URL.createObjectURL(file));
    setEditImagePreviews(previews);

    // Optimize for Data URI storage
    try {
      // Re-use optimizeImage from scope or duplicate if not accessible.
      // Since BinderCardModal is inside App, it can access 'optimizeImage' IF 'optimizeImage' is defined in App scope.
      // BUT 'optimizeImage' is defined inside App function body, and BinderCardModal is also inside App function body?
      // No, BinderCardModal is defined outside or inside?
      // BinderCardModal is defined at line 806. App is defined at 1632.
      // So BinderCardModal CANNOT see optimizeImage defined in App.
      // I must duplicate optimizeImage logic or move it outside.
      // For safety, I will inline the processing here or move optimizeImage to outer scope.
      // Moving to outer scope is better, but requires another chunk.
      // I'll inline a simplified version or rely on the fact I should move optimizeImage to global.
      // I will MOVE optimizeImage to global scope in a later step. For now, inline it here to be safe.

      const process = (file) => {
        return new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
              const cvs = document.createElement('canvas');
              const scale = Math.min(1, 1200 / Math.max(img.width, img.height));
              cvs.width = img.width * scale;
              cvs.height = img.height * scale;
              const ctx = cvs.getContext('2d');
              ctx.drawImage(img, 0, 0, cvs.width, cvs.height);
              // Simple optimization
              resolve(cvs.toDataURL('image/jpeg', 0.8));
            };
            img.src = e.target.result;
          };
          reader.readAsDataURL(file);
        });
      };

      const optimized = await Promise.all(files.map(f => process(f)));
      setEditPendingSupportImages(optimized);

    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveClick = async () => {
    const frontText = (editFront || "").trim();
    const backText = (editBack || "").trim();
    const isListType = editType === "list";
    const isDataType = editType === "data";

    if (!frontText || !backText) {
      setEditError("La pregunta y la respuesta no pueden estar vacias.");
      return;
    }

    if (isListType) {
      const items = backText
        .split("/")
        .map((item) => item.trim())
        .filter(Boolean);
      if (items.length === 0) {
        setEditError("Ingresa al menos un elemento separado por / para una carta de lista.");
        return;
      }
    }

    setEditError("");

    const updatedCard = {
      ...card,
      front: frontText,
      back: backText,
      // If passing to data type, we might want to sync back/dataContent or keep them separate?
      // Assuming 'back' is the primary field for text content in most modes including 'data' in this refactor.
      // If legacy 'dataContent' is used, we can update it too.
      dataContent: isDataType ? backText : (card.dataContent || ""),
      note: (editNote || "").trim(),
      coverImage: editCover || "",
      type: editType,
    };

    onSave?.(updatedCard);
    setIsEditing(false);
    setEditMessage("Carta actualizada en el mazo.");

    if (isDataType && card.id) {
      if (editPendingAudioFile && window.cartadatoAudio?.saveAudioForCard) {
        try {
          const buf = await editPendingAudioFile.arrayBuffer();
          await window.cartadatoAudio.saveAudioForCard(card.id, buf);
        } catch (err) {
          console.error("Error guardando audio subido (edicion CartaDato):", err);
        }
      }

      if (editPendingSupportImages.length > 0) {
        updatedCard.supportImages = editPendingSupportImages;
      } else if (card.supportImages) {
        // Preserve existing if not changed?
        // Logic: if editPendingImages is empty, assume no change?
        // But if user wants to DELETE?
        // Current UI only allows "Add new". It doesn't show existing ones to delete individually easily.
        // If user uploads new files, we replace.
        // If editPendingSupportImages is empty, keep old ones?
        // Wait, editImagePreviews is set to empty on init.
        // If user doesn't touch images, we should keep card.supportImages.
        updatedCard.supportImages = card.supportImages || [];
      }

      if (editPendingImages.length > 0 && window.cartadatoMedia?.saveImageForCard) {
        for (const file of editPendingImages) {
          try {
            const buf = await file.arrayBuffer();
            await window.cartadatoMedia.saveImageForCard(card.id, file.name, buf);
          } catch (err) {
            console.error("Error guardando imagen (edicion CartaDato):", err);
          }
        }
      }
    }

    setEditPendingAudioFile(null);
    if (editImagePreviews.length > 0) {
      editImagePreviews.forEach((url) => URL.revokeObjectURL(url));
    }
    setEditImagePreviews([]);
    setEditPendingImages([]);
  };

  const handleCoverFile = (file) => {
    setEditError("");
    if (!file) {
      setEditCover("");
      return;
    }
    if (!file.type || !file.type.startsWith("image/")) {
      setEditError("Sube un archivo de imagen (jpg, png, webp).");
      return;
    }

    const dataUrlSize = (dataUrl) => {
      const commaIndex = dataUrl.indexOf(",");
      const base64 = commaIndex === -1 ? dataUrl : dataUrl.slice(commaIndex + 1);
      return Math.round((base64.length * 3) / 4);
    };

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      if (!dataUrl) {
        setEditError("No se pudo leer la imagen.");
        return;
      }

      const image = new Image();
      image.onload = () => {
        const maxSide = Math.max(image.width, image.height);
        const scale = maxSide > MAX_COVER_DIMENSION ? MAX_COVER_DIMENSION / maxSide : 1;
        const targetWidth = Math.max(1, Math.round(image.width * scale));
        const targetHeight = Math.max(1, Math.round(image.height * scale));

        const canvas = document.createElement("canvas");
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          setEditError("No se pudo procesar la imagen.");
          return;
        }
        ctx.drawImage(image, 0, 0, targetWidth, targetHeight);

        let quality = 0.9;
        let output = canvas.toDataURL("image/jpeg", quality);
        while (dataUrlSize(output) > MAX_COVER_BYTES && quality > 0.55) {
          quality -= 0.1;
          output = canvas.toDataURL("image/jpeg", quality);
        }

        if (dataUrlSize(output) > MAX_COVER_BYTES) {
          setEditError("La carátula es muy pesada incluso tras optimizar (límite 1.5MB).");
          return;
        }

        setEditCover(output);
        setEditMessage("Carátula cargada y optimizada.");
      };
      image.onerror = () => setEditError("No se pudo procesar la imagen.");
      image.src = dataUrl;
    };
    reader.onerror = () => setEditError("No se pudo leer el archivo de imagen.");
    reader.readAsDataURL(file);
  };

  const overlayStyle = {
    position: "fixed",
    inset: 0,
    backgroundColor: "rgba(6, 12, 34, 0.7)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1100,
    padding: "1.25rem",
  };

  const modalStyle = {
    background:
      "linear-gradient(145deg, rgba(255,255,255,0.97), rgba(226,232,240,0.96))",
    borderRadius: "22px",
    width: "100%",
    maxWidth: "760px",
    maxHeight: "90vh",
    overflowY: "auto",
    padding: "1.5rem 1.75rem",
    boxShadow: "0 30px 70px rgba(15, 23, 42, 0.25)",
    border: `1px solid ${colors.border}`,
  };

  const labelStyle = {
    fontSize: "0.85rem",
    color: colors.textLight,
    marginBottom: "0.35rem",
    fontWeight: 600,
    letterSpacing: "0.02em",
  };

  const textBoxStyle = {
    backgroundColor: "#f8fafc",
    border: `1px solid ${colors.border}`,
    borderRadius: "12px",
    padding: "0.85rem 0.95rem",
    color: colors.text,
    lineHeight: 1.5,
  };

  const noteBoxStyle = {
    ...textBoxStyle,
    backgroundColor: "rgba(15, 23, 42, 0.04)",
    maxHeight: "180px",
    overflowY: "auto",
  };

  const statCardStyle = {
    backgroundColor: "rgba(59,130,246,0.06)",
    border: `1px solid ${colors.border}`,
    borderRadius: "12px",
    padding: "0.9rem",
    display: "flex",
    flexDirection: "column",
    gap: "0.35rem",
    minHeight: "100px",
  };

  const statLabelStyle = {
    fontSize: "0.85rem",
    color: colors.textLight,
    letterSpacing: "0.02em",
  };

  const statValueStyle = {
    fontSize: "1.1rem",
    fontWeight: 700,
    color: colors.text,
    lineHeight: 1.2,
  };

  // Helper to ensure we NEVER render a raw local file path
  const getSafeCoverSrc = (cover, resolved) => {
    if (!cover) return null;
    const isLocal =
      cover.startsWith("file:") ||
      cover.startsWith("/") ||
      cover.match(/^[a-zA-Z]:\\/);

    // If it's local, ONLY return resolved (base64). If resolved is null, return null (don't show broken path).
    if (isLocal) {
      return resolved || null;
    }
    // If not local (http or data:), return it as is
    return cover;
  };

  return (
    <AnimatePresence>
      <motion.div
        style={overlayStyle}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      >
        <motion.div
          style={modalStyle}
          initial={{ scale: 0.94, opacity: 0, y: 16 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.94, opacity: 0, y: 16 }}
          transition={{ type: "spring", stiffness: 280, damping: 24 }}
          onClick={(e) => e.stopPropagation()}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              gap: "1rem",
              marginBottom: "1rem",
            }}
          >
            <div style={{ display: "flex", gap: "0.75rem", alignItems: "flex-start" }}>
              <div
                style={{
                  width: "120px",
                  height: "200px",
                  borderRadius: "12px",
                  border: `1px solid ${colors.border}`,
                  backgroundColor: "rgba(15, 23, 42, 0.02)",
                  overflow: "hidden",
                  boxShadow: "0 10px 24px rgba(15,23,42,0.12)",
                  flexShrink: 0,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {getSafeCoverSrc(card.coverImage, resolvedCover) ? (
                  <img
                    src={getSafeCoverSrc(card.coverImage, resolvedCover)}
                    alt="Carátula de la carta"
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                ) : (
                  <span style={{ color: colors.textLight, fontSize: "0.8rem", padding: "0.35rem", textAlign: "center" }}>
                    Sin carátula
                  </span>
                )}
              </div>
              <div>
                <div style={{ fontSize: "0.78rem", textTransform: "uppercase", letterSpacing: "0.08em", color: colors.textLight }}>
                  Card Binder
                </div>
                <div style={{ fontSize: "1.25rem", fontWeight: 800, color: colors.text }}>
                  Detalle de la carta
                </div>
              </div>
            </div>
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              <button
                type="button"
                style={{ ...buttonStyles.base, ...buttonStyles.primary, padding: "0.65rem 0.95rem" }}
                onClick={() => {
                  if (isEditing) {
                    handleCancelEdit();
                  } else {
                    setIsEditing(true);
                    setEditError("");
                    setEditMessage("");
                  }
                }}
              >
                {isEditing ? "Cancelar edición" : "Editar"}
              </button>
              <button
                type="button"
                style={{ ...buttonStyles.base, ...buttonStyles.secondary, padding: "0.65rem 0.95rem" }}
                onClick={onClose}
              >
                Cerrar
              </button>
            </div>
          </div>

          {isEditing && (
            <div
              style={{
                marginBottom: "1rem",
                padding: "0.9rem 1rem",
                borderRadius: "14px",
                border: `1px solid ${colors.border}`,
                backgroundColor: "rgba(59,130,246,0.06)",
                display: "flex",
                flexDirection: "column",
                gap: "0.7rem",
              }}
            >
              <div style={{ fontSize: "0.95rem", fontWeight: 800, color: colors.text }}>
                Editar contenido
              </div>
              <div style={{ fontSize: "0.85rem", color: colors.textLight, lineHeight: 1.4 }}>
                Usa corchetes [ ] en la respuesta para marcar palabras clave. Si agregas #nota al final también se guardará como nota (o escribe la nota en el campo dedicado).
              </div>
              <div>
                <label htmlFor={typeSelectId} style={labelStyle}>Tipo de carta</label>
                <select
                  id={typeSelectId}
                  name={typeSelectId}
                  value={editType}
                  onChange={(e) => handleTypeChange(e.target.value)}
                  style={{ ...selectStyle, width: "100%" }}
                >
                  <option value="written">Escrita</option>
                  <option value="list">Lista</option>
                  <option value="data">CartaDato</option>
                </select>
              </div>
              <div>
                <label htmlFor={editQuestionId} style={labelStyle}>Pregunta</label>
                <input
                  id={editQuestionId}
                  name={editQuestionId}
                  value={editFront}
                  onChange={(e) => setEditFront(e.target.value)}
                  style={{ ...textInputStyle, width: "100%" }}
                  placeholder="Pregunta de la carta"
                />
              </div>
              <div>
                <label htmlFor={editAnswerId} style={labelStyle}>Respuesta</label>
                <textarea
                  id={editAnswerId}
                  name={editAnswerId}
                  value={editBack}
                  onChange={(e) => setEditBack(e.target.value)}
                  rows={4}
                  style={{ ...textAreaStyle, width: "100%" }}
                  placeholder={
                    editType === "list"
                      ? "Lista separada por / (ej: Item 1 / Item 2 / Item 3)"
                      : editType === "data"
                        ? "Contenido de la CartaDato (se mostrara en el popup)"
                        : "Respuesta; marca palabras clave con [corchetes]"
                  }
                />
              </div>
              <div>
                <label htmlFor={editNoteId} style={labelStyle}>Nota (opcional)</label>
                <textarea
                  id={editNoteId}
                  name={editNoteId}
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  rows={2}
                  style={{ ...textAreaStyle, width: "100%" }}
                  placeholder="Notas o contexto adicional"
                />
              </div>
              <div>
                <div style={labelStyle}>Carátula (opcional)</div>
                <div
                  style={{
                    display: "flex",
                    gap: "0.75rem",
                    alignItems: "center",
                    flexWrap: "wrap",
                  }}
                >
                  <div
                    style={{
                      width: "140px",
                      height: "96px",
                      borderRadius: "10px",
                      border: `1px dashed ${colors.border}`,
                      backgroundColor: "rgba(15,23,42,0.04)",
                      overflow: "hidden",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      position: "relative",
                    }}
                  >
                    {getSafeCoverSrc(editCover, resolvedCover) ? (
                      <img
                        src={getSafeCoverSrc(editCover, resolvedCover)}
                        alt="Carátula seleccionada"
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      />
                    ) : (
                      <span style={{ color: colors.textLight, fontSize: "0.85rem" }}>
                        Sin carátula
                      </span>
                    )}
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleCoverFile(e.target.files?.[0] || null)}
                    />
                    <div style={{ fontSize: "0.8rem", color: colors.textLight }}>
                      Se optimiza hasta 1200px y 1.5MB para un render fluido.
                    </div>
                    <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                      <button
                        type="button"
                        style={{ ...buttonStyles.base, ...buttonStyles.secondary }}
                        onClick={() => setEditCover("")}
                      >
                        Quitar carátula
                      </button>
                    </div>
                  </div>
                </div>
              </div>
              {editType === "data" && (
                <div
                  style={{
                    marginTop: "0.75rem",
                    paddingTop: "0.75rem",
                    borderTop: `1px solid ${colors.border}`,
                    display: "grid",
                    gap: "0.6rem",
                  }}
                >
                  <div style={{ fontSize: "0.9rem", fontWeight: 700, color: colors.text }}>Multimedia</div>
                  <div>
                    <div style={{ fontSize: "0.8rem", color: colors.textLight, marginBottom: "0.25rem" }}>
                      Subir archivo de audio
                    </div>
                    <input type="file" accept="audio/*" onChange={handleSelectEditAudioFile} style={{ fontSize: "0.8rem" }} />
                    {editPendingAudioFile && (
                      <div style={{ fontSize: "0.75rem", marginTop: "0.25rem", color: colors.textLight }}>
                        Audio seleccionado: {editPendingAudioFile.name}
                      </div>
                    )}
                  </div>
                  <div>
                    <div style={{ fontSize: "0.8rem", color: colors.textLight, marginBottom: "0.25rem" }}>
                      Imágenes de apoyo
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleSelectEditImages}
                      style={{ fontSize: "0.8rem" }}
                    />
                    {editImagePreviews.length > 0 && (
                      <div
                        style={{
                          marginTop: "0.45rem",
                          display: "flex",
                          flexWrap: "wrap",
                          gap: "0.4rem",
                        }}
                      >
                        {editImagePreviews.map((src, idx) => (
                          <div
                            key={src}
                            style={{
                              width: 64,
                              height: 64,
                              borderRadius: "8px",
                              overflow: "hidden",
                              border: `1px solid ${colors.border}`,
                            }}
                          >
                            <img
                              src={src}
                              alt={`Img ${idx + 1}`}
                              style={{ width: "100%", height: "100%", objectFit: "cover" }}
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {editError && (
                <div style={{ color: "#b91c1c", fontWeight: 700, fontSize: "0.9rem" }}>{editError}</div>
              )}
              {editMessage && !editError && (
                <div style={{ color: "#15803d", fontWeight: 700, fontSize: "0.9rem" }}>{editMessage}</div>
              )}
              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                <button
                  type="button"
                  style={{ ...buttonStyles.base, ...buttonStyles.primary }}
                  onClick={handleSaveClick}
                >
                  Guardar cambios
                </button>
                <button
                  type="button"
                  style={{ ...buttonStyles.base, ...buttonStyles.secondary }}
                  onClick={handleCancelEdit}
                >
                  Descartar
                </button>
              </div>
            </div>
          )}

          <div style={{ marginBottom: "0.85rem" }}>
            <div style={labelStyle}>Pregunta</div>
            <div style={textBoxStyle}>{card.front || "Sin pregunta"}</div>
          </div>

          {/* Hint System */}
          {/* Hint System (Refactored: Button in Sidebar) */}
          {card.hint && showHint && (
            <div style={{ marginBottom: "0.85rem", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              <motion.div
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                style={{
                  ...textBoxStyle,
                  backgroundColor: "rgba(255, 249, 196, 0.4)",
                  border: `1px solid ${colors.warning}40`,
                  color: colors.textStart,
                  fontStyle: "italic",
                  fontSize: "0.95rem"
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.2rem", fontWeight: 600, fontSize: "0.8rem", color: colors.warning }}>
                  <Sparkles size={12} /> PISTA
                </div>
                {card.hint}
              </motion.div>
            </div>
          )}

          <div style={{ marginBottom: "0.85rem" }}>
            <div style={labelStyle}>{card.type === "cartadato" ? "Contenido" : "Respuesta"}</div>
            <div style={{ ...textBoxStyle, display: "flex", flexWrap: "wrap", gap: "0.1rem" }}>
              {card.type === "cartadato"
                ? (card.dataContent || "Sin contenido")
                : highlightKeywords(getCardBackText(card) || "Sin respuesta", card.keywords || [])}
            </div>
          </div>


          {card.note && card.note.trim() && (
            <div style={{ marginBottom: "1rem" }}>
              <div style={labelStyle}>Nota</div>
              <div style={{ ...noteBoxStyle, whiteSpace: "pre-wrap" }}>{card.note}</div>
            </div>
          )}

          {card.type === "cartadato" ? (
            <div style={{ ...statCardStyle, marginTop: "0.75rem" }}>
              <div style={statLabelStyle}>Audio guardado</div>
              {modalAudioUrl ? (
                <audio controls src={modalAudioUrl} style={{ width: "100%" }} />
              ) : (
                <div style={{ color: colors.textLight, fontSize: "0.9rem" }}>
                  {isLoadingAudio ? "Cargando audio..." : "No hay audio guardado para esta CartaDato."}
                </div>
              )}
            </div>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: "0.8rem",
              }}
            >
              <div style={statCardStyle}>
                <div style={statLabelStyle}>Cantidad de veces jugada</div>
                <div style={statValueStyle}>{card.totalAttempts ?? 0}</div>
              </div>
              <div style={statCardStyle}>
                <div style={statLabelStyle}>Precisión promedio</div>
                <div style={statValueStyle}>{Math.round(averageScore || 0)}%</div>
              </div>
              <div style={statCardStyle}>
                <div style={statLabelStyle}>Palabras más recordadas</div>
                <div style={{ ...statValueStyle, fontSize: "0.95rem", fontWeight: 600 }}>
                  {formatWords(bestWords)}
                </div>
              </div>
              <div style={statCardStyle}>
                <div style={statLabelStyle}>Palabras menos recordadas</div>
                <div style={{ ...statValueStyle, fontSize: "0.95rem", fontWeight: 600 }}>
                  {formatWords(worstWords)}
                </div>
              </div>
            </div>
          )}

          {/* Section: Notas Personales */}
          <div style={{ marginTop: "1rem", borderTop: `1px solid ${colors.border}`, paddingTop: "0.75rem" }}>
            <div style={{ ...labelStyle, marginBottom: "0.5rem" }}>
              Notas Personales
            </div>
            {card.comments && card.comments.length > 0 ? (
              <div style={{ maxHeight: "150px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                {card.comments.slice().reverse().map((c) => (
                  <div key={c.id} style={{
                    backgroundColor: "rgba(241, 245, 249, 0.5)",
                    padding: "0.5rem",
                    borderRadius: "6px",
                    fontSize: "0.85rem"
                  }}>
                    <div style={{ fontSize: "0.75rem", color: colors.textLight, marginBottom: "0.2rem" }}>
                      {new Date(c.date).toLocaleString()}
                    </div>
                    <div style={{ whiteSpace: "pre-wrap", color: colors.text }}>{c.text}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ color: colors.muted, fontSize: "0.9rem", fontStyle: "italic", textAlign: "center", paddingBottom: "0.5rem" }}>
                No hay notas personales registradas
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
/* ========= Componente principal ========= */

function App() {

  const [savedState] = useState(() => getInitialStateFromStorage());

  // --- SESSION STATS ---
  const [sessionStats, setSessionStats] = useState({ seen: 0, correct: 0, partial: 0, incorrect: 0 });
  const [sessionCards, setSessionCards] = useState([]);
  const [sessionGrades, setSessionGrades] = useState({});
  const [isSessionComplete, setIsSessionComplete] = useState(false);

  // --- HOOKS ---
  const {
    decks,
    setDecks,
    activeDeckId,
    setActiveDeckId,
    activeDeck,
    handleDeleteDeck,
    handleCreateDeckFromBinder,
    updateCardInDeck
  } = useDeckManager(savedState.decks, savedState.activeDeckId);



  const {
    labelFilters,
    setLabelFilters,
    activeTagFilter,
    setActiveTagFilter,
    defectiveQueue,

    setDefectiveQueue,
    isDefectiveRound,
    setIsDefectiveRound,
    defectiveMessage,
    setDefectiveMessage,
    studyCards: filteredStudyCards,
    availableTags
  } = useCardFilter(activeDeck ? activeDeck.cards : [], activeDeck ? activeDeck.id : null);

  const {
    currentIndex,
    setCurrentIndex,
    studiedToday,
    hasGradedCurrent,
    setHasGradedCurrent,
    answerMood,
    setAnswerMood,
    currentCard,
    studyCards,
    handleGrade: handleGradeSession,
    goToNextCard: hookGoToNextCard,
    lastStudyDate,
    studyJournal
  } = useStudySession(
    decks,
    activeDeckId,
    updateCardInDeck,
    savedState.currentIndex,
    savedState.studiedToday,
    sessionCards, // Pass our controlled session cards
    savedState.lastStudyDate,
    savedState.studyJournal
  );

  const studyCardsLength = sessionCards.length;

  const {
    processes,
    processProgress,
    handleSaveProcess,
    handleDeleteProcess,
    handleProcessComplete,
    handleProcessReset
  } = useProcessManager();

  const {
    isRecording,
    toggleRecording,
    previewAudioUrl,
    pendingAudioFile,
    pendingAudioBlob,
    handleSelectAudioFile,
    resetAudioState
  } = useAudioRecorder();

  // --- LOCAL UI STATE ---

  const [answerFeedback, setAnswerFeedback] = useState(null);
  const [showCorrectionPopup, setShowCorrectionPopup] = useState(false);
  const [popupSelectedGrade, setPopupSelectedGrade] = useState(null);
  const [popupCorrectAnswer, setPopupCorrectAnswer] = useState("");
  const [popupUserAnswer, setPopupUserAnswer] = useState("");
  const [popupKeywords, setPopupKeywords] = useState([]);
  const [popupFeedbackDetails, setPopupFeedbackDetails] = useState(null);
  const [popupNote, setPopupNote] = useState("");
  const [commentText, setCommentText] = useState("");
  const [autoCloseCorrectionPopup, setAutoCloseCorrectionPopup] = useState(() => savedState.autoCloseCorrectionPopup ?? true);



  // --- CARD INTERACTION STATE ---
  const [writtenAnswer, setWrittenAnswer] = useState("");
  const [listWrittenAnswer, setListWrittenAnswer] = useState("");
  const [clozeAnswers, setClozeAnswers] = useState({});
  const [initialsAnswer, setInitialsAnswer] = useState("");
  const [showHint, setShowHint] = useState(false);
  const [showOfficialBack, setShowOfficialBack] = useState(false);

  // List Modes
  const [shuffledListItems, setShuffledListItems] = useState([]);
  const [listSlotsInputs, setListSlotsInputs] = useState([]);
  const [listSlotsChecked, setListSlotsChecked] = useState(false);
  const [mixedSelected, setMixedSelected] = useState(new Set());
  const [mixedChecked, setMixedChecked] = useState(false);
  const [mixedOptions, setMixedOptions] = useState([]);
  const [listFeedback, setListFeedback] = useState(null);

  // Choice Mode
  const [choiceOptions, setChoiceOptions] = useState([]);
  const [choiceSelectedId, setChoiceSelectedId] = useState(null);
  const [choiceAnswered, setChoiceAnswered] = useState(false);

  // Reorder Mode
  const [reorderChunks, setReorderChunks] = useState([]);
  const [reorderAnswer, setReorderAnswer] = useState([]);
  const [reorderUserOrder, setReorderUserOrder] = useState([]);
  const [reorderChecked, setReorderChecked] = useState(false);

  // Helper State
  const [showDataCardPopup, setShowDataCardPopup] = useState(false);
  const [currentIsListCard, setCurrentIsListCard] = useState(false);





  const [view, setView] = useState(() => savedState.view || "play");
  const [playMode, setPlayMode] = useState(null);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);
  const [controlsOpen, setControlsOpen] = useState(true);
  const [tabsOpen, setTabsOpen] = useState(true);
  const [nachoModeEnabled, setNachoModeEnabled] = useState(false);
  const [nachoAutoGradeResult, setNachoAutoGradeResult] = useState(null);
  const [nachoTimeoutFired, setNachoTimeoutFired] = useState(false);
  const [playingNetwork, setPlayingNetwork] = useState(null);
  const [playingProcess, setPlayingProcess] = useState(null);
  const processNodes = useMemo(() => playingProcess?.nodes || [], [playingProcess]);
  const [networks, setNetworks] = useState(() => savedState.networks || []);
  const [mode, setMode] = useState("written");
  const [copiedBankDeck, setCopiedBankDeck] = useState(false);
  /* FASE FIX: Permitir cambio de modo */
  // Inicializar modo según config del mazo al cambiar de mazo
  useEffect(() => {
    if (activeDeck && activeDeck.studyConfig && activeDeck.studyConfig.mode) {
      setMode(activeDeck.studyConfig.mode);
    } else {
      setMode("written"); // Default
    }
  }, [activeDeck?.id]);



  // Reset session stats and init cards when changing deck
  useEffect(() => {
    setSessionStats({ seen: 0, correct: 0, partial: 0, incorrect: 0 });
    setSessionGrades({});
    setIsSessionComplete(false);
    if (activeDeck && activeDeck.cards) {
      setSessionCards(shuffle([...activeDeck.cards]));
    } else {
      setSessionCards([]);
    }
  }, [activeDeckId]);

  // EFFECT: Persistence
  // --- PERSISTENCIA (OPTIMIZADA) ---
  // Ref para tener siempre el estado más reciente disponible para el evento 'beforeunload'
  const latestStateRef = useRef({
    decks,
    activeDeckId,
    currentIndex,
    studiedToday,
    view,
    autoCloseCorrectionPopup,
    lastStudyDate,
    studyJournal
  });

  // Actualizar la ref cada vez que cambia algo relevante
  useEffect(() => {
    latestStateRef.current = {
      decks,
      activeDeckId,
      currentIndex,
      studiedToday,
      view,
      autoCloseCorrectionPopup,
      lastStudyDate,
      studyJournal
    };
  }, [decks, activeDeckId, currentIndex, studiedToday, view, autoCloseCorrectionPopup, lastStudyDate, studyJournal]);

  // Efecto de guardado con Debounce + Safety Net
  useEffect(() => {
    const saveData = () => {
      saveStateToStorage(latestStateRef.current);
    };

    // 1. Debounce save
    const timerId = setTimeout(saveData, 1500);

    // 2. Safety Net for closing tab
    const handleBeforeUnload = () => {
      saveData();
    };
    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      clearTimeout(timerId);
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [decks, activeDeckId, currentIndex, studiedToday, view, autoCloseCorrectionPopup, lastStudyDate, studyJournal]);

  const effectiveMode = useMemo(() => {
    return getEffectiveModeForCard(mode, currentCard);
  }, [mode, currentCard]);


  const dueCount = useMemo(() => {
    if (!activeDeck || !activeDeck.cards) return 0;
    const now = new Date();
    return activeDeck.cards.filter(c => {
      if (!c.nextReview) return true;
      return new Date(c.nextReview) <= now;
    }).length;
  }, [activeDeck]);


  // Binder UI State
  const [showBinderCreateDeck, setShowBinderCreateDeck] = useState(false);
  const [binderDeckName, setBinderDeckName] = useState("");
  const [binderDeckIsList, setBinderDeckIsList] = useState(false);
  const [binderDeckError, setBinderDeckError] = useState("");
  const [binderDeckMessage, setBinderDeckMessage] = useState("");
  const [showBinderCreateCard, setShowBinderCreateCard] = useState(false);
  const [binderCardDeckId, setBinderCardDeckId] = useState("");
  const [binderCardFront, setBinderCardFront] = useState("");
  const [binderCardBack, setBinderCardBack] = useState("");
  const [binderCardCover, setBinderCardCover] = useState("");
  const [binderCardNote, setBinderCardNote] = useState("");
  const [binderCardType, setBinderCardType] = useState("written");
  const [binderCardError, setBinderCardError] = useState("");
  const [pendingImages, setPendingImages] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [binderPage, setBinderPage] = useState(0);
  const [binderPreviewCard, setBinderPreviewCard] = useState(null);

  const closeBinderCreateCardModal = useCallback(() => {
    setShowBinderCreateCard(false);
  }, []);

  const openBinderPreview = useCallback((card) => {
    setBinderPreviewCard(card);
  }, []);

  const closeBinderPreview = useCallback(() => {
    setBinderPreviewCard(null);
  }, []);

  const handleBinderEditSave = useCallback((updatedCard) => {
    setDecks((prevDecks) => {
      return prevDecks.map((deck) => {
        const cardIndex = deck.cards.findIndex((c) => c.id === updatedCard.id);
        if (cardIndex === -1) return deck;
        const newCards = [...deck.cards];
        newCards[cardIndex] = updatedCard;
        return { ...deck, cards: newCards };
      });
    });
    setBinderPreviewCard(null);
    setBinderDeckMessage("Carta actualizada correctamente.");
    setTimeout(() => setBinderDeckMessage(""), 3000);
  }, []);

  const binderAverageScore = useMemo(() => {
    if (!binderPreviewCard) return 0;
    if (binderPreviewCard.stats && typeof binderPreviewCard.stats.averageScore === 'number') {
      return binderPreviewCard.stats.averageScore;
    }
    return 0;
  }, [binderPreviewCard]);

  const binderWordSummary = useMemo(() => {
    if (!binderPreviewCard) return null;
    return summarizeWordStats(binderPreviewCard);
  }, [binderPreviewCard]);


  // Drag State
  const [draggedCardId, setDraggedCardId] = useState(null);
  const [draggedFromDeckId, setDraggedFromDeckId] = useState(null);

  // Other State
  const allCardsGlobal = useMemo(() => decks.flatMap(d => d.cards || []), [decks]);
  const dataCardIdsViewedThisSession = useRef(new Set());
  const [dataCardsViewed, setDataCardsViewed] = useState(0);
  const [showSuccessGRP, setShowSuccessGRP] = useState(false);
  const [lastSuccessMode, setLastSuccessMode] = useState(null);

  // Refs
  const prevViewRef = useRef("study");
  const prevPlayModeRef = useRef(null);
  const nachoControlsRef = useRef(null);
  const lastAnswerRef = useRef({ cardId: null, text: "" });

  // --- STYLE HELPERS ---
  const getButtonStyle = (variant, disabled) => {
    const style = { ...buttonStyles.base };
    if (variant === "primary") Object.assign(style, buttonStyles.primary);
    if (variant === "secondary") Object.assign(style, buttonStyles.secondary);
    if (disabled) Object.assign(style, disabledButtonStyle);
    return style;
  };

  // --- MEMOS ---

  const clozeStructure = useMemo(() => {
    // Only compute if needed
    if (effectiveMode !== "cloze" || !currentCard) return [];
    const template = getClozeTemplateForCard(currentCard);
    if (!template) return [];

    const parts = [];
    const regex = /{([^}]+)}/g;
    let lastIndex = 0;
    let match;
    let idCounter = 0;

    while ((match = regex.exec(template)) !== null) {
      if (match.index > lastIndex) {
        parts.push({ type: "text", content: template.slice(lastIndex, match.index) });
      }
      parts.push({ type: "cloze", id: idCounter++, answer: match[1] });
      lastIndex = match.index + match[0].length;
    }
    if (lastIndex < template.length) {
      parts.push({ type: "text", content: template.slice(lastIndex) });
    }
    return parts;
  }, [currentCard, effectiveMode]);

  // --- WRAPPERS ---

  const openCorrection = useCallback(({ correctAnswer, userAnswer, note, keywords, feedbackDetails }) => {
    setPopupCorrectAnswer(correctAnswer);
    setPopupUserAnswer(userAnswer);
    setPopupNote(note);
    setPopupKeywords(keywords || []);
    setPopupFeedbackDetails(feedbackDetails || null);
    setShowCorrectionPopup(true);
    setControlsOpen(false); // Hide main controls to focus
  }, []);

  const rememberUserAnswerForStats = useCallback((card, answer) => {
    if (!card) return;
    lastAnswerRef.current = { cardId: card.id, text: answer };
    // Future stats update logic could go here
  }, []);


  const handleWrittenCheck = useCallback((providedAnswer) => {
    // Check if providedAnswer is a specialized string (explicit call) or an Event object (onClick)
    const isExplicitString = typeof providedAnswer === "string";

    // If it's not a string (e.g. event), fallback to state
    const textToCheck = isExplicitString ? providedAnswer : writtenAnswer;

    // Validation: If no explicit string provided, AND state is empty, ignore
    if (!isExplicitString && !textToCheck.trim()) return;

    rememberUserAnswerForStats(currentCard, textToCheck);

    // Compute similarity
    const correctAnswer = getCardBackText(currentCard);
    const similarityResult = computeAnswerSimilarity(correctAnswer, textToCheck);

    // Fix: extract score (0-100) and normalize to 0-1 for internal logic consistency
    // computeAnswerSimilarity returns object { score: number, ... }
    const rawScore = (similarityResult && typeof similarityResult.score === "number") ? similarityResult.score : 0;

    // Keyword Boost Logic
    const extractedObj = extractKeywordsFromDefinition(correctAnswer);
    const extractedKeywords = extractedObj ? extractedObj.keywords : [];
    const effectiveKeywords = (currentCard?.keywords && currentCard.keywords.length > 0)
      ? currentCard.keywords
      : extractedKeywords;

    // Explicitly count matches data for the UI stats
    // We use the same 'effectiveKeywords' source for logic AND display

    // Compute score using effective keywords
    const keywordScoreRatio = computeKeywordScore(textToCheck, effectiveKeywords); // 0 to 1

    // Recovery of count from ratio (reliable because computeKeywordScore is straightforward)
    const reliableFoundCount = effectiveKeywords.length > 0 ? Math.round((keywordScoreRatio || 0) * effectiveKeywords.length) : 0;

    let finalScore = rawScore;
    if (effectiveKeywords.length > 0 && keywordScoreRatio !== null) {
      // 25% similarity, 75% keywords (scaled 0-100)
      finalScore = Math.round(rawScore * 0.25 + (keywordScoreRatio * 100) * 0.75);
    }

    const similarity = finalScore / 100;

    // Feedback
    let feedback = "failure"; // default
    if (similarity >= 0.95) feedback = "success";
    else if (similarity >= 0.7) feedback = "partial";

    setAnswerFeedback(feedback);

    // Keyword analysis for popup
    const feedbackDetails = {
      score: finalScore,
      keywordStats: { found: reliableFoundCount, total: effectiveKeywords.length },
      recommendation: mapScoreToRecommendation(finalScore)
    };

    openCorrection({
      correctAnswer,
      userAnswer: textToCheck,
      note: currentCard?.note || "",
      keywords: effectiveKeywords, // PASS EFFECTIVE KEYWORDS
      feedbackDetails
    });

    if (similarity === 1) {
      // handleGrade(5); // Optional
    }

  }, [writtenAnswer, currentCard, openCorrection]);

  const handleClozeCheck = useCallback((providedInputs) => {
    // Reconstruct
    let userAnswer = "";
    let correctAnswer = "";
    let userGapsOnly = [];
    let correctGapsOnly = [];

    // Determine inputs source
    // If called from button: likely explicit object.
    // If called from wrapper/click: might be event or undefined.
    const inputsToUse = (providedInputs && typeof providedInputs === "object" && !providedInputs.nativeEvent && !providedInputs.preventDefault)
      ? providedInputs
      : clozeAnswers;

    clozeStructure.forEach(part => {
      if (part.type === "text") {
        userAnswer += part.content;
        correctAnswer += part.content;
      } else {
        const uVal = (inputsToUse[part.id] || "").trim();
        userAnswer += uVal;
        correctAnswer += part.answer;

        userGapsOnly.push(uVal);
        correctGapsOnly.push(part.answer);
      }
    });

    rememberUserAnswerForStats(currentCard, userAnswer);

    // Scoring based ONLY on gaps content to avoid inflating score with static text
    const scoringUser = userGapsOnly.join(" | ");
    const scoringCorrect = correctGapsOnly.join(" | ");

    const similarityResult = computeAnswerSimilarity(scoringCorrect, scoringUser);

    // Fix: extract score (0-100)
    const rawScore = (similarityResult && typeof similarityResult.score === "number") ? similarityResult.score : 0;
    const similarity = rawScore / 100;

    // Feedback
    let feedback = "failure";
    if (similarity >= 0.95) feedback = "success";
    else if (similarity >= 0.7) feedback = "partial";

    setAnswerFeedback(feedback);

    const feedbackDetails = {
      score: rawScore,
      keywordStats: null,
      recommendation: mapScoreToRecommendation(rawScore)
    };

    openCorrection({
      correctAnswer,
      userAnswer,
      note: currentCard?.note || "",
      keywords: [],
      feedbackDetails
    });

  }, [clozeStructure, currentCard, openCorrection, clozeAnswers]);


  // EFFECT: Reset interaction state when card changes
  useEffect(() => {
    // Reset all
    setWrittenAnswer("");
    setListWrittenAnswer("");
    setClozeAnswers({});
    setInitialsAnswer("");
    setShowHint(false);
    setShowOfficialBack(false);
    setListSlotsInputs([]);
    setListSlotsChecked(false);
    setMixedSelected(new Set());
    setMixedChecked(false);
    setMixedOptions([]);
    setListFeedback(null);
    setChoiceOptions([]);
    setChoiceSelectedId(null);
    setChoiceAnswered(false);
    setReorderAnswer([]);
    setReorderUserOrder([]);
    setReorderChunks([]);
    setReorderChecked(false);
    setShuffledListItems([]);

    if (!currentCard) return;

    // Determine effective mode
    const computedMode = getEffectiveModeForCard(mode, currentCard);
    // setEffectiveMode(computedMode); // Removed derived state setter

    // Setup specific modes
    const isList = isListCard(currentCard);
    setCurrentIsListCard(isList);

    if (isList) {
      const items = [...(currentCard.listItems || [])];
      // Shuffle for display if needed
      if (["list-mixed", "list-order"].includes(computedMode)) {
        setShuffledListItems(shuffle([...items]));
      }

      if (computedMode === "list-slots") {
        setListSlotsInputs(new Array(items.length).fill(""));
      }

      if (computedMode === "list-mixed") {
        // Fix: Use correct distractor logic
        const mixedWithDistractors = buildMixedOptionsForCard(currentCard, decks);
        // Smart sizing is now handled inside buildMixedOptionsForCard (1:1 ratio, capped at 20)
        setMixedOptions(mixedWithDistractors);
      }
    } else {
      // Non-list specific setups
      if (computedMode === "choice") {
        const correctAnswer = getCardBackText(currentCard);
        const distractors = activeDeck ? activeDeck.cards
          .filter(c => c.id !== currentCard.id)
          .map(c => ({ id: c.id, text: getCardBackText(c), isCorrect: false })) : [];

        // Pick 3 random distractors
        const picked = shuffle(distractors).slice(0, 3);
        const options = shuffle([...picked, { id: currentCard.id, text: correctAnswer, isCorrect: true }]);
        setChoiceOptions(options);
      }

      if (computedMode === "reorder") {
        const text = getCardBackText(currentCard);

        // Smart Chunking (3-6 words per chunk)
        const words = text.split(/\s+/);
        const chunks = [];
        let index = 0;
        while (index < words.length) {
          const size = Math.floor(Math.random() * 4) + 3; // Random 3 to 6
          const slice = words.slice(index, index + size).join(" ");
          chunks.push({
            id: `chunk-${index}-${Date.now()}`,
            text: slice
          });
          index += size;
        }

        setReorderChunks(shuffle(chunks));
        setReorderUserOrder([]);
        setReorderAnswer(chunks); // Correct order reference not strictly used by equality check but useful
        setReorderChecked(false);
      }

    }

    setShowHint(false);
  }, [currentCard, mode, activeDeck]);



  const handleGrade = useCallback((quality) => {
    handleGradeSession(quality);


    // Update session stats
    setSessionStats(prev => {
      const isCorrect = quality >= 4;
      const isPartial = quality === 3;
      const isIncorrect = quality <= 2;
      return {
        seen: prev.seen + 1,
        correct: prev.correct + (isCorrect ? 1 : 0),
        partial: prev.partial + (isPartial ? 1 : 0),
        incorrect: prev.incorrect + (isIncorrect ? 1 : 0)
      };
    });

    // Track detailed grade for round logic
    if (currentCard) {
      setSessionGrades(prev => ({ ...prev, [currentCard.id]: quality }));
    }

    if (quality === 5) {
      const celebrableModes = ["written", "cloze", "initials", "mental"];
      if (celebrableModes.includes(mode)) {
        setShowSuccessGRP(true);
        setLastSuccessMode(mode);
      }
    }
    if (quality >= 4) setAnswerFeedback("correct");
    else if (quality <= 2) setAnswerFeedback("wrong");
    else setAnswerFeedback(null);
  }, [handleGradeSession, mode]);

  // Custom Navigation Logic
  const goToNextCard = useCallback(() => {
    // Note: currentIndex comes from hook. We need to check if we are at end of current sessionCards.
    if (currentIndex < sessionCards.length - 1) {
      // Just advance
      hookGoToNextCard(); // This does +1 % length. key is filtering earlier.
      // Wait, hook logic is sequential. If we are at index N, we go to N+1.
    } else {
      // End of Round Detected
      const nextRound = sessionCards.filter(c => {
        const q = sessionGrades[c.id];
        // If quality missing, assume keep it (unseen?)
        // Keep if quality < 4 ("bien" is 4 or 5)
        const isBad = q === undefined || q < 4;
        // Exclude Data Cards from forcing a retry
        return isBad && c.type !== "cartadato";
      });

      if (nextRound.length > 0) {
        // Start Retries
        setSessionCards(shuffle(nextRound));
        setCurrentIndex(0); // Hook exposes this? Yes.
        // Reset seen for new round so the counter makes sense (Seen 0 of N retries)
        setSessionStats(prev => ({ ...prev, seen: 0 }));
        // Optional: Toast "Ronda de Repaso: X cartas"
        setAnswerFeedback(null);
        setHasGradedCurrent(false);
      } else {
        // Victory
        setIsSessionComplete(true);
        setSessionCards([]); // Clear view
      }
    }
  }, [currentIndex, sessionCards, sessionGrades, hookGoToNextCard, setCurrentIndex, setHasGradedCurrent]);

  const handleCardViewedOrSkipped = useCallback(() => {
    if (!hasGradedCurrent) {
      setSessionStats(prev => ({ ...prev, seen: prev.seen + 1 }));
    }
    goToNextCard();
  }, [goToNextCard, hasGradedCurrent]);

  const handleAddComment = useCallback((text) => {
    if (!currentCard) return;
    const newComment = { id: Date.now(), date: new Date().toISOString(), text: text };
    updateCardInDeck(activeDeckId, currentCard.id, (card) => ({
      ...card,
      comments: [...(card.comments || []), newComment]
    }));
  }, [currentCard, activeDeckId, updateCardInDeck]);

  const handleCreateDeckFromBinderWrapper = useCallback(() => {
    const name = (binderDeckName || "").trim();
    const isList = !!binderDeckIsList;
    const error = handleCreateDeckFromBinder(name, isList, () => {
      setBinderDeckError("");
      setBinderDeckMessage("Mazo creado correctamente.");
      setBinderDeckName("");
      setBinderDeckIsList(false);
      setShowBinderCreateDeck(false);
    });
    if (error) {
      setBinderDeckError(error);
      setBinderDeckMessage("");
    }
  }, [binderDeckName, binderDeckIsList, handleCreateDeckFromBinder]);

  // --- LOGIC: Defective Mode & Helpers ---

  const cards = activeDeck ? activeDeck.cards : [];

  const defectiveCards = useMemo(() => {
    return cards.filter(card => {
      const quality = studiedToday[card.id];
      return quality !== undefined && quality < 5;
    });
  }, [cards, studiedToday]);

  const hasDefectiveCards = defectiveCards.length > 0;
  const inDefectiveRound = isDefectiveRound && defectiveQueue.length > 0;

  const reshuffleDeck = useCallback((deckId) => {
    if (!deckId) return;
    setDecks((prev) => {
      const deck = prev.find((item) => item.id === deckId);
      if (!deck) return prev;
      const cardsToShuffle = Array.isArray(deck.cards) ? deck.cards : [];
      const shuffledCards = shuffle(cardsToShuffle);
      return prev.map((item) =>
        item.id === deckId ? { ...item, cards: shuffledCards } : item
      );
    });
    if (deckId === activeDeckId) {
      setCurrentIndex(0);
    }
  }, [activeDeckId, setDecks, setCurrentIndex]);

  useEffect(() => {
    if (!inDefectiveRound) return;
    const remaining = defectiveQueue.filter((card) => {
      const quality = studiedToday[card.id];
      return quality !== 5;
    });

    if (remaining.length === 0 && defectiveQueue.length > 0) {
      setIsDefectiveRound(false);
      setDefectiveQueue([]);
      setCurrentIndex(0);
      setDefectiveMessage("Has terminado la ronda de defectuosas de este mazo.");
      return;
    }

    if (remaining.length !== defectiveQueue.length) {
      setDefectiveQueue(remaining);
      setCurrentIndex((prev) =>
        remaining.length === 0 ? 0 : Math.min(prev, remaining.length - 1)
      );
    }
  }, [studiedToday, defectiveQueue, inDefectiveRound, setIsDefectiveRound, setDefectiveQueue, setCurrentIndex, setDefectiveMessage]);

  const handleRepeatDefective = () => {
    if (!hasDefectiveCards) {
      setDefectiveMessage("No hay cartas defectuosas que repetir. ¡Todas están \"La clavé\"!");
      setIsDefectiveRound(false);
      setDefectiveQueue([]);
      return;
    }
    setDefectiveQueue(defectiveCards);
    setIsDefectiveRound(true);
    setCurrentIndex(0);
    setDefectiveMessage("");
  };

  const handleNachoTimeout = useCallback(() => {
    setNachoTimeoutFired(true);
    if (currentCard) {
      const correctAnswer = getCardBackText(currentCard);
      openCorrection({
        correctAnswer,
        userAnswer: "(Tiempo agotado)",
        note: currentCard.note || "",
        keywords: [],
        feedbackDetails: { score: 0, recommendation: { label: "Tiempo agotado", color: "#ef4444" } }
      });
    }
  }, [currentCard, openCorrection]);

  const handlePopupGrade = (grade) => {
    setPopupSelectedGrade(grade);
    if (!currentCard) return;

    let quality = 0;
    if (grade === "success") quality = 5;
    else if (grade === "partial") quality = 3;
    else quality = 1;

    handleGrade(quality);

    // Check defective logic
    if (quality < 5) {
      if (!defectiveQueue.some(c => c.id === currentCard.id)) {
        setDefectiveQueue(prev => [...prev, currentCard]);
      }
    } else if (isDefectiveRound) {
      // Remove from queue if successful in defective round
      setDefectiveQueue(prev => prev.filter(c => c.id !== currentCard.id));
    }
  };

  const handlePopupNext = () => {
    setPopupUserAnswer("");
    setPopupKeywords([]);
    setPopupFeedbackDetails(null);
    setPopupKeywords([]);
    setPopupFeedbackDetails(null);
    goToNextCard(); // Uses our custom logic
  };

  // --- Process Mode Helpers ---
  const [studyingNode, setStudyingNode] = useState(null);
  const [showProcessStudyModal, setShowProcessStudyModal] = useState(false);
  const [processStudyRevealed, setProcessStudyRevealed] = useState(false);

  const handleProcessNodeClick = useCallback((node) => {
    setStudyingNode(node);
    setProcessStudyRevealed(false);
    setShowProcessStudyModal(true);
  }, []);

  const handleProcessGrade = useCallback((quality) => {
    if (!studyingNode) return;
    if (quality >= 3 && handleProcessComplete) {
      handleProcessComplete(activeDeckId, studyingNode.id);
    }
    setShowProcessStudyModal(false);
    setStudyingNode(null);
  }, [studyingNode, activeDeckId, handleProcessComplete]);

  // --- REORDER LOGIC ---
  const handleToggleReorderChunk = useCallback((chunk) => {
    if (reorderChecked) return; // Freeze if already checked

    // Check if it's in userOrder
    const isInUserOrder = reorderUserOrder.some(c => c.id === chunk.id);

    if (isInUserOrder) {
      // Remove from User Order -> Back to Pool (implicitly, since we only track User Order)
      setReorderUserOrder(prev => prev.filter(c => c.id !== chunk.id));
      // Add back to chunks options? Use state filtering in render or move real objects?
      // Better approach: Maintain two lists distinct to avoid complex filtering.
      setReorderChunks(prev => [...prev, chunk]);
    } else {
      // Move from Pool -> User Order
      setReorderChunks(prev => prev.filter(c => c.id !== chunk.id));
      setReorderUserOrder(prev => [...prev, chunk]);
    }
  }, [reorderUserOrder, reorderChecked]);


  const handleChoiceClick = (option) => {


    if (!option || choiceAnswered) return;


    setChoiceSelectedId(option.id);


    setChoiceAnswered(true);
    const gradeId = option.isCorrect ? "success" : "failure";
    openCorrection({
      correctAnswer: getCardBackText(currentCard),
      userAnswer: option.text || "",
      note: currentCard?.note || "",
      keywords: currentCard?.keywords || [],
      feedbackDetails: null,
    });
    setPopupSelectedGrade(gradeId);


    if (!hasGradedCurrent) {


      handleGrade(option.isCorrect ? 5 : 1);


    }


  };









  // Helper helper per save comment
  const handleSaveCommentClick = () => {
    if (!commentText.trim()) return;
    handleAddComment(commentText);
    setCommentText("");
  };

  const renderCommentsSection = () => {
    const comments = currentCard?.comments || [];
    return (
      <div style={{ marginTop: "1.5rem", paddingTop: "1rem", borderTop: `1px solid ${colors.border}` }}>
        <h5 style={{ margin: "0 0 0.5rem 0", color: colors.text, fontSize: "0.95rem" }}>
          Bitácora / Comentarios
        </h5>

        {/* List existing comments */}
        {comments.length > 0 && (
          <div style={{ marginBottom: "1rem", maxHeight: "150px", overflowY: "auto" }}>
            {comments.map((c) => (
              <div key={c.id} style={{
                background: "rgba(241, 245, 249, 0.5)",
                padding: "0.5rem",
                borderRadius: "6px",
                marginBottom: "0.5rem",
                fontSize: "0.85rem"
              }}>
                <div style={{ fontSize: "0.75rem", color: colors.textLight, marginBottom: "0.2rem" }}>
                  {new Date(c.date).toLocaleString()}
                </div>
                <div style={{ whiteSpace: "pre-wrap" }}>{c.text}</div>
              </div>
            ))}
          </div>
        )}

        {/* Add new comment */}
        <textarea
          value={commentText}
          onChange={(e) => setCommentText(e.target.value)}
          placeholder="Escribe una nota o reflexión..."
          rows={2}
          style={{
            ...textAreaStyle,
            width: "100%",
            fontSize: "0.9rem",
            marginBottom: "0.5rem"
          }}
        />
        <button
          onClick={handleSaveCommentClick}
          style={{
            ...buttonStyles.base,
            ...buttonStyles.secondary,
            padding: "0.4rem 0.8rem",
            fontSize: "0.85rem"
          }}
        >
          Guardar nota
        </button>
      </div>
    );
  };

  const renderEvaluationButtonsStandard = () => (
    <div style={{ marginTop: "1rem" }}>
      <div
        style={{
          marginBottom: "0.5rem",
          fontWeight: 600,
          color: colors.text,
        }}
      >
        ¿Cómo te fue?
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
        <button
          className="study-btn secondary"
          style={getButtonStyle("secondary", hasGradedCurrent)}
          onClick={() => handleGrade(5)}
          disabled={hasGradedCurrent}
        >
          <CheckCircle2 size={16} />
          La clavé
        </button>
        <button
          className="study-btn secondary"
          style={getButtonStyle("secondary", hasGradedCurrent)}
          onClick={() => handleGrade(3)}
          disabled={hasGradedCurrent}
        >
          <CircleHelp size={16} />
          A medias
        </button>
        <button
          className="study-btn secondary"
          style={getButtonStyle("secondary", hasGradedCurrent)}
          onClick={() => handleGrade(1)}
          disabled={hasGradedCurrent}
        >
          <XCircle size={16} />
          Nada que ver
        </button>
      </div>
      {hasGradedCurrent && (
        <div
          style={{
            marginTop: "0.35rem",
            fontSize: "0.85rem",
            color: colors.muted,
          }}
        >
          Autoevaluación registrada para esta tarjeta.
        </div>
      )}

      {/* Comments Section */}
      {renderCommentsSection()}
    </div>
  );




  const handleDeleteNetwork = useCallback((networkId) => {
    setNetworks(prev => {
      const next = prev.filter(n => n.id !== networkId);
      // Persist logic usually handled by effect, but let's be safe
      // saveStateToStorage({ ...savedState, networks: next }); // simplistic
      return next;
    });
  }, []);

  const handleSaveNetwork = useCallback((network) => {
    setNetworks(prev => {
      const index = prev.findIndex(n => n.id === network.id);
      if (index >= 0) {
        const next = [...prev];
        next[index] = network;
        return next;
      }
      return [...prev, network];
    });
  }, []);

  const handleSelectBinderDeck = useCallback((deckId) => {
    setActiveDeckId(deckId);
    setBinderPage(0);
  }, [setActiveDeckId]);

  const registerNachoControls = useCallback((controls) => {
    nachoControlsRef.current = controls;
  }, []);


  const handleCreateSubdeck = useCallback((deckId, name, color) => {
    setDecks(prev => prev.map(deck => {
      if (deck.id !== deckId) return deck;
      const subdecks = deck.subdecks || [];
      const newSub = {
        id: `sub-${Date.now()}`,
        name: name || "Nuevo Submazo",
        color: color || "#60a5fa"
      };
      return { ...deck, subdecks: [...subdecks, newSub] };
    }));
  }, [setDecks]);

  const handleToggleCardSubdeck = useCallback((cardId, subdeckId) => {
    setDecks(prev => {
      let cardToMove = null;
      let sourceDeckIndex = -1;

      // Find and remove card from its current location
      for (let i = 0; i < prev.length; i++) {
        const cards = prev[i].cards || [];
        const idx = cards.findIndex(c => c.id === cardId);
        if (idx !== -1) {
          cardToMove = cards[idx];
          sourceDeckIndex = i;
          break;
        }
      }

      if (!cardToMove || sourceDeckIndex === -1) return prev; // Not found

      const next = [...prev];
      const sourceDeck = { ...next[sourceDeckIndex] };
      const sourceCards = [...sourceDeck.cards];

      // Update the card's subdeckId
      const cardIndex = sourceCards.findIndex(c => c.id === cardId);
      if (cardIndex !== -1) {
        // Toggle logic: if already in subdeck, remove it (set to undefined/null). If different, set it.
        const currentSub = sourceCards[cardIndex].subdeckId;
        const newSubId = currentSub === subdeckId ? undefined : subdeckId;

        sourceCards[cardIndex] = { ...sourceCards[cardIndex], subdeckId: newSubId };
        sourceDeck.cards = sourceCards;
        next[sourceDeckIndex] = sourceDeck;
      }

      return next;
    });
  }, [setDecks]);

  const handleBulkLabelCards = useCallback((deckId, cardIds, labelType) => {
    setDecks((prev) =>
      prev.map((deck) => {
        if (deck.id !== deckId) return deck;
        return {
          ...deck,
          cards: deck.cards.map((card) => {
            if (cardIds.includes(card.id)) {
              return { ...card, labelType };
            }
            return card;
          }),
        };
      })
    );
  }, [setDecks]);


  const handleDeleteSubdeck = useCallback((deckId, subdeckId) => {
    setDecks(prev => prev.map(deck => {
      if (deck.id !== deckId) return deck;
      const subdecks = (deck.subdecks || []).filter(sd => sd.id !== subdeckId);
      // Also remove subdeck assignment from cards
      const cards = (deck.cards || []).map(card =>
        card.subdeckId === subdeckId ? { ...card, subdeckId: undefined } : card
      );
      return { ...deck, subdecks, cards };
    }));
  }, [setDecks]);

  const handleMoveCardToDeck = useCallback((cardId, fromDeckId, toDeckId) => {
    setDecks(prev => {
      const fromDeckIdx = prev.findIndex(d => d.id === fromDeckId);
      const toDeckIdx = prev.findIndex(d => d.id === toDeckId);
      if (fromDeckIdx === -1 || toDeckIdx === -1) return prev;

      const next = [...prev];
      const fromDeck = { ...next[fromDeckIdx] };
      const fromCards = [...fromDeck.cards];

      const cardIdx = fromCards.findIndex(c => c.id === cardId);
      if (cardIdx === -1) return prev;

      const [card] = fromCards.splice(cardIdx, 1);
      fromDeck.cards = fromCards;
      next[fromDeckIdx] = fromDeck;

      const toDeck = { ...next[toDeckIdx] };
      // Remove subdeck association when moving decks likely
      const movedCard = { ...card, subdeckId: undefined };
      toDeck.cards = [...(toDeck.cards || []), movedCard];
      next[toDeckIdx] = toDeck;

      return next;
    });
  }, [setDecks]);

  const handleMergeDecks = useCallback((sourceDeckId, targetDeckId) => {
    setDecks(prev => {
      const sourceIdx = prev.findIndex(d => d.id === sourceDeckId);
      const targetIdx = prev.findIndex(d => d.id === targetDeckId);
      if (sourceIdx === -1 || targetIdx === -1) return prev;

      const next = [...prev];
      const sourceDeck = next[sourceIdx];
      const targetDeck = { ...next[targetIdx] }; // Clone target

      // Transfer cards
      // Option: keep subdeck IDs? Might collide if subdecks don't exist in target.
      // Safer to stripping subdeck IDs for now or migrated subdecks too.
      // Simplest: correct move cards, strip subdeck.
      const movedCards = (sourceDeck.cards || []).map(c => ({ ...c, subdeckId: undefined }));

      targetDeck.cards = [...(targetDeck.cards || []), ...movedCards];
      next[targetIdx] = targetDeck;

      // Remove source deck
      next.splice(sourceIdx, 1);

      return next;
    });
  }, [setDecks]);


  const handleDeleteCardFromDeck = useCallback((cardId, deckId) => {
    setDecks(prev => prev.map(deck => {
      if (deck.id !== deckId) return deck;
      return {
        ...deck,
        cards: deck.cards.filter(c => c.id !== cardId)
      };
    }));
  }, [setDecks]);

  const handleCreateCardFromBinder = async () => {
    const targetDeckId = binderCardDeckId || activeDeckId;
    console.log("Create Card Debug:", { targetDeckId, binderCardDeckId, activeDeckId, decksCount: decks.length });
    const targetDeck = decks.find(d => d.id === targetDeckId);

    if (!targetDeck) {
      setBinderCardError("Selecciona un mazo válido.");
      return;
    }

    const front = (binderCardFront || "").trim();
    const back = (binderCardBack || "").trim();

    // Validation:
    // If we have images or audio (pendingAudioFile OR pendingAudioBlob),
    // AND type is 'data', we can allow empty back (dataContent).
    const hasMedia = pendingImages.length > 0 || pendingAudioFile || pendingAudioBlob;
    const isData = binderCardType === "data";

    if (!front) {
      setBinderCardError("La pregunta es requerida.");
      return;
    }

    // If NOT data, OR if data but NO media, then back is required.
    if (!back && (!isData || !hasMedia)) {
      setBinderCardError(isData ? "Añade texto o multimedia." : "La respuesta es requerida.");
      return;
    }

    const newCard = createEmptyCard();
    newCard.front = front;
    if (binderCardType === "list") {
      const items = back.split("/").map(s => s.trim()).filter(Boolean);
      newCard.listItems = items;
      newCard.back = items.join(" / ");
    } else if (binderCardType === "data") {
      newCard.type = "cartadato";
      newCard.dataContent = back;
      newCard.back = back; // Fallback
    } else {
      newCard.back = back;
    }

    newCard.note = (binderCardNote || "").trim();
    newCard.coverImage = binderCardCover || "";

    // -- GUARDAR IMÁGENES (Data URI + File fallback) --
    // We save Data URIs to the card JSON for reliability (Client request)
    // We also attempt to save via IPC for backward compat if needed, but supportImages will take precedence.
    if (pendingSupportImages.length > 0) {
      newCard.supportImages = pendingSupportImages;
    }

    if (pendingImages.length > 0 && window.cartadatoMedia?.saveImageForCard) {
      // Keep legacy save attempt but don't block
      for (const file of pendingImages) {
        try {
          const buf = await file.arrayBuffer();
          await window.cartadatoMedia.saveImageForCard(newCard.id, file.name, buf);
        } catch (err) {
          console.error("Error guardando imagen (Legacy IPC):", err);
        }
      }
    }

    // -- GUARDAR AUDIO (FILE) --
    if (pendingAudioFile && window.cartadatoAudio?.saveAudio) {
      try {
        await window.cartadatoAudio.saveAudio(newCard.id, pendingAudioFile);
        newCard.audio = true;
      } catch (err) {
        console.error("Error guardando audio (file):", err);
      }
    }

    // -- GUARDAR AUDIO (RECORDED) --
    if (pendingAudioBlob && window.cartadatoAudio?.saveAudio) {
      try {
        const filename = `recording-${Date.now()}.webm`;
        const buf = await pendingAudioBlob.arrayBuffer();
        await window.cartadatoAudio.saveAudio(newCard.id, filename, buf);
        newCard.audio = true;
      } catch (err) {
        console.error("Error guardando audio (grabado):", err);
      }
    }


    setDecks(prev => prev.map(d => {
      if (d.id === targetDeckId) {
        return { ...d, cards: [...d.cards, newCard] };
      }
      return d;
    }));

    setBinderCardFront("");
    setBinderCardBack("");
    setBinderCardNote("");
    setBinderCardCover("");
    setBinderCardType("written");
    setBinderCardError("");
    setBinderDeckMessage("Carta creada correctamente.");

    // Clear media state
    setPendingImages([]);
    setImagePreviews([]);
    if (resetAudioState) resetAudioState();

    setShowBinderCreateCard(false);
    setTimeout(() => setBinderDeckMessage(""), 3000);
  };



  // Helper for image optimization (reused for cover and support images)
  const optimizeImage = (file) => {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith("image/")) {
        reject("Not an image");
        return;
      }
      const MAX_DIM = 1200;
      const MAX_BYTES = 1.5 * 1024 * 1024;
      const dataUrlSize = (dataUrl) => {
        const commaIndex = dataUrl.indexOf(",");
        const base64 = commaIndex === -1 ? dataUrl : dataUrl.slice(commaIndex + 1);
        return Math.round((base64.length * 3) / 4);
      };
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result;
        if (!dataUrl) {
          reject("Read error");
          return;
        }
        const image = new Image();
        image.onload = () => {
          const maxSide = Math.max(image.width, image.height);
          const scale = maxSide > MAX_DIM ? MAX_DIM / maxSide : 1;
          const targetWidth = Math.max(1, Math.round(image.width * scale));
          const targetHeight = Math.max(1, Math.round(image.height * scale));
          const canvas = document.createElement("canvas");
          canvas.width = targetWidth;
          canvas.height = targetHeight;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            reject("Canvas error");
            return;
          }
          ctx.drawImage(image, 0, 0, targetWidth, targetHeight);
          let quality = 0.9;
          let output = canvas.toDataURL("image/jpeg", quality);
          while (dataUrlSize(output) > MAX_BYTES && quality > 0.55) {
            quality -= 0.1;
            output = canvas.toDataURL("image/jpeg", quality);
          }
          resolve(output);
        };
        image.onerror = () => reject("Image load error");
        image.src = dataUrl;
      };
      reader.onerror = () => reject("File read error");
      reader.readAsDataURL(file);
    });
  };

  const [pendingSupportImages, setPendingSupportImages] = useState([]); // Array of Data URIs (strings)

  const handleSelectImages = async (event) => {
    const files = Array.from(event?.target?.files || []);
    if (files.length === 0) return;

    // Show loading state if needed, or just process
    // Existing previews logic (Blob URLs) is good for immediate feedback
    if (imagePreviews.length > 0) {
      imagePreviews.forEach((url) => URL.revokeObjectURL(url));
    }
    const previews = files.map((file) => URL.createObjectURL(file));
    setImagePreviews(previews);

    // Process for storage
    try {
      const optimized = await Promise.all(files.map(file => optimizeImage(file)));
      setPendingSupportImages(optimized);
    } catch (err) {
      console.error("Error optimizando imágenes:", err);
      setBinderCardError("Error al procesar algunas imágenes.");
    }
  };

  const handleBinderCoverFile = (file) => {
    setBinderCardError("");
    if (!file) {
      setBinderCardCover("");
      return;
    }
    if (!file.type || !file.type.startsWith("image/")) {
      setBinderCardError("Sube un archivo de imagen (jpg, png, webp).");
      return;
    }

    // Local constants for this handler if not global
    const MAX_DIM = 1200;
    const MAX_BYTES = 1.5 * 1024 * 1024;

    const dataUrlSize = (dataUrl) => {
      const commaIndex = dataUrl.indexOf(",");
      const base64 = commaIndex === -1 ? dataUrl : dataUrl.slice(commaIndex + 1);
      return Math.round((base64.length * 3) / 4);
    };

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      if (!dataUrl) {
        setBinderCardError("No se pudo leer la imagen.");
        return;
      }

      const image = new Image();
      image.onload = () => {
        const maxSide = Math.max(image.width, image.height);
        const scale = maxSide > MAX_DIM ? MAX_DIM / maxSide : 1;
        const targetWidth = Math.max(1, Math.round(image.width * scale));
        const targetHeight = Math.max(1, Math.round(image.height * scale));

        const canvas = document.createElement("canvas");
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          setBinderCardError("No se pudo procesar la imagen.");
          return;
        }
        ctx.drawImage(image, 0, 0, targetWidth, targetHeight);

        let quality = 0.9;
        let output = canvas.toDataURL("image/jpeg", quality);
        while (dataUrlSize(output) > MAX_BYTES && quality > 0.55) {
          quality -= 0.1;
          output = canvas.toDataURL("image/jpeg", quality);
        }

        if (dataUrlSize(output) > MAX_BYTES) {
          setBinderCardError("La carátula es muy pesada incluso tras optimizar (límite 1.5MB).");
          return;
        }

        setBinderCardCover(output);
      };
      image.onerror = () => setBinderCardError("No se pudo procesar la imagen.");
      image.src = dataUrl;
    };
    reader.onerror = () => setBinderCardError("No se pudo leer el archivo de imagen.");
    reader.readAsDataURL(file);
  };

  const handleOpenCreateCardForDeck = useCallback((deckId) => {
    console.log("Opening Create Card Modal for deck:", deckId);
    setBinderCardDeckId(deckId || "");
    setBinderCardFront("");
    setBinderCardBack("");
    setBinderCardNote("");
    setBinderCardCover("");
    setBinderCardType("written");
    setBinderCardError("");
    setPendingImages([]);
    setPendingSupportImages([]);
    setImagePreviews([]);
    if (resetAudioState) resetAudioState();
    setShowBinderCreateCard(true);
  }, [resetAudioState]);


  const renderEvaluationButtonsMental = () => (
    <div style={{ marginTop: "1rem" }}>
      <div
        style={{
          marginBottom: "0.5rem",
          fontWeight: 600,
          color: colors.text,
        }}
      >
        ¿Cómo te fue?
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
        <button
          className="study-btn secondary"
          style={getButtonStyle("secondary", hasGradedCurrent)}
          onClick={() => handleGrade(1)}
          disabled={hasGradedCurrent}
        >
          <XCircle size={16} />
          No la sabía
        </button>
        <button
          className="study-btn secondary"
          style={getButtonStyle("secondary", hasGradedCurrent)}
          onClick={() => handleGrade(3)}
          disabled={hasGradedCurrent}
        >
          <CircleHelp size={16} />
          La sabía a medias
        </button>
        <button
          className="study-btn secondary"
          style={getButtonStyle("secondary", hasGradedCurrent)}
          onClick={() => handleGrade(5)}
          disabled={hasGradedCurrent}
        >
          <CheckCircle2 size={16} />
          La sabía perfecto
        </button>
      </div>
    </div>
  );

  /* ========= Renderizado específico por modo ========= */

  const reactionGifSrc = REACTION_GIFS[answerMood] ?? REACTION_GIFS.neutral;

  const reactionMessage =
    answerMood === "success"
      ? "¡Respuesta correcta!"
      : answerMood === "failure"
        ? "¡Sigue intentando!"
        : answerMood === "partial"
          ? "Buen intento, repásala una vez más"
          : "Concentra tu energía";

  let modeContent = null; // Legacy support
  let questionNode = null;
  let interactionNode = null;
  let checkHandlerForCard = null;

  if (currentCard) {
    const rawListItems = Array.isArray(currentCard.listItems) ? currentCard.listItems : [];
    const listItems = shuffledListItems.length > 0 ? shuffledListItems : rawListItems;



    // --- LOGICA DE RENDERIZADO POR TIPO ---

    if (currentCard.type === "cartadato") {
      // Data Cards: No grading, just content viewing.
      checkHandlerForCard = handleCardViewedOrSkipped; // Changed from goToNextCard

      questionNode = (
        <div style={questionBoxStyle}>
          <div style={layoutStyles.questionText}>{currentCard.front}</div>
          <p style={layoutStyles.helperText}>Ficha de Datos</p>
        </div>
      );

      interactionNode = (
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div style={{ fontSize: "0.9rem", color: colors.muted, textAlign: "center" }}>
            Esta carta contiene información para tu estudio.
          </div>
          <button
            className="study-btn primary"
            style={getButtonStyle("primary")}
            onClick={() => {
              if (!hasGradedCurrent) handleGrade(5);
              setShowDataCardPopup(true);
            }}
          >
            <BookOpen size={18} />
            Ver Contenido
          </button>
          <button
            className="study-btn secondary"
            style={getButtonStyle("secondary")}
            onClick={handleCardViewedOrSkipped}
          >
            Siguiente
          </button>
        </div>
      );

    } else if (currentIsListCard) {
      if (listItems.length === 0) {
        questionNode = (
          <div style={questionBoxStyle}>
            <div style={layoutStyles.questionText}>{currentCard.front}</div>
          </div>
        );
        interactionNode = null;
      } else if (effectiveMode === "list-written") {
        const expectedItems = listItems;
        const handleCheckListWritten = (answerText) => {
          // If argument is event or undefined, fallback to state
          const raw = (typeof answerText === "string") ? answerText : listWrittenAnswer;

          if (typeof answerText !== "string" && !listWrittenAnswer.trim()) return;

          const parts = raw.split(/\n|\/+/).map((s) => s.trim()).filter(Boolean);
          rememberUserAnswerForStats(currentCard, parts.join(" | "));
          const result = compareListAnswers(expectedItems, parts);
          setListFeedback(result);
          const feedbackDetails = {
            score: result.scorePercent,
            keywordStats: null,
            recommendation: mapScoreToRecommendation(result.scorePercent),
          };
          openCorrection({
            correctAnswer: expectedItems.join(" / "),
            userAnswer: parts.join(" / "),
            note: currentCard?.note || "",
            keywords: [],
            feedbackDetails,
          });
        };
        checkHandlerForCard = handleCheckListWritten;

        questionNode = (
          <div style={questionBoxStyle}>
            <div style={layoutStyles.questionText}>{currentCard.front}</div>
            <p style={layoutStyles.helperText}>
              Escribe todos los elementos de la lista. Puedes separarlos por saltos de línea o con "/".
            </p>
          </div>
        );

        interactionNode = (
          <div>
            <ListInput
              value={listWrittenAnswer}
              onChange={setListWrittenAnswer}
              onCheck={handleCheckListWritten}
              countItems={expectedItems.length}
            />
            <div style={{ marginTop: "0.75rem", display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              <button
                className="study-btn secondary"
                style={getButtonStyle("secondary")}
                onClick={() => setShowOfficialBack(true)}
              >
                Ver lista oficial
              </button>
            </div>
            {showOfficialBack && (
              <div style={feedbackCardStyle}>
                <h4 style={{ marginTop: 0 }}>Lista oficial</h4>
                <ul style={{ paddingLeft: "1.1rem", margin: 0 }}>
                  {expectedItems.map((item, idx) => (
                    <li key={idx}>
                      {highlightMatches(item, listSlotsInputs[idx] || "")}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {listFeedback && !showCorrectionPopup && (
              <div style={feedbackCardStyle}>
                <h4 style={{ marginTop: 0 }}>Resultados</h4>
                <p>
                  Aciertos: <strong>{listFeedback.correctCount}</strong> de{" "}
                  <strong>{listFeedback.totalExpected}</strong> (
                  <strong>{listFeedback.scorePercent}%</strong>)
                </p>
                {renderEvaluationButtonsStandard()}
              </div>
            )}
          </div>
        );

      } else if (effectiveMode === "list-slots") {
        const expectedItems = listItems;
        const handleChangeSlot = (index, value) => {
          setListSlotsInputs((prev) => {
            const copy = [...prev];
            copy[index] = value;
            return copy;
          });
        };
        const handleCheckSlots = () => {
          const userEntries = listSlotsInputs.map((text) => text || "").filter((text) => text.trim().length > 0);
          rememberUserAnswerForStats(currentCard, userEntries.join(", "));
          const result = compareListAnswers(expectedItems, userEntries);
          setListFeedback(result);
          setListSlotsChecked(true);
          const feedbackDetails = {
            score: result.scorePercent,
            keywordStats: null,
            recommendation: mapScoreToRecommendation(result.scorePercent),
          };
          openCorrection({
            correctAnswer: expectedItems.join(" / "),
            userAnswer: userEntries.join(" / "),
            note: currentCard?.note || "",
            keywords: [],
            feedbackDetails,
          });
        };
        checkHandlerForCard = handleCheckSlots;

        questionNode = (
          <div style={questionBoxStyle}>
            <div style={layoutStyles.questionText}>{currentCard.front}</div>
            <p style={layoutStyles.helperText}>
              Completa cada casilla con los elementos correctos.
            </p>
          </div>
        );

        interactionNode = (
          <div>
            <div style={{ marginBottom: "0.75rem" }}>
              {expectedItems.map((item, index) => {
                const userValue = listSlotsInputs[index] || "";
                return (
                  <div key={index} style={{ marginBottom: "0.35rem" }}>
                    <label style={{ fontSize: "0.85rem", color: colors.muted }}>Elemento {index + 1}</label>
                    <input
                      type="text"
                      value={userValue}
                      onChange={(e) => handleChangeSlot(index, e.target.value)}
                      style={textInputStyle}
                      placeholder="Escribe aquí..."
                    />
                  </div>
                );
              })}
            </div>
            <div style={{ marginTop: "0.75rem", display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              <button className="study-btn primary" style={getButtonStyle("primary")} onClick={handleCheckSlots}>Corregir</button>
              <button className="study-btn secondary" style={getButtonStyle("secondary")} onClick={() => setShowOfficialBack(true)}>Ver oficial</button>
            </div>
            {showOfficialBack && (
              <div style={feedbackCardStyle}>
                <h4 style={{ marginTop: 0 }}>Lista oficial</h4>
                <ul style={{ paddingLeft: "1.1rem", margin: 0 }}>
                  {expectedItems.map((item, idx) => <li key={idx}>{item}</li>)}
                </ul>
              </div>
            )}
            {listFeedback && (
              <div style={feedbackCardStyle}>
                <h4 style={{ marginTop: 0 }}>Resultados: {listFeedback.scorePercent}%</h4>
                {renderEvaluationButtonsStandard()}
              </div>
            )}
          </div>
        );

      } else if (effectiveMode === "list-mixed") {
        const expectedItems = listItems;
        const optionsToShow = mixedOptions.length > 0 ? mixedOptions : expectedItems;
        const normalizedExpectedSet = new Set(expectedItems.map((item) => normalizeListItem(item)).filter(Boolean));
        const toggleOption = (option) => {
          setMixedSelected((prev) => {
            const next = new Set(prev);
            if (next.has(option)) next.delete(option); else next.add(option);
            return next;
          });
        };
        const handleCheckMixed = () => {
          const selectedArray = Array.from(mixedSelected);
          rememberUserAnswerForStats(currentCard, selectedArray.join(", "));
          const result = compareListAnswers(expectedItems, selectedArray);
          setListFeedback(result);
          setMixedChecked(true);
          const feedbackDetails = {
            score: result.scorePercent,
            keywordStats: null,
            recommendation: mapScoreToRecommendation(result.scorePercent),
          };
          openCorrection({
            correctAnswer: expectedItems.join(" / "),
            userAnswer: selectedArray.join(" / "),
            note: currentCard?.note || "",
            keywords: [],
            feedbackDetails,
          });
        };
        checkHandlerForCard = handleCheckMixed;

        questionNode = (
          <div style={questionBoxStyle}>
            <div style={layoutStyles.questionText}>{currentCard.front}</div>
            <p style={layoutStyles.helperText}>Selecciona los elementos correctos.</p>
          </div>
        );
        interactionNode = (
          <div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.6rem" }}>
              {optionsToShow.map((option, idx) => {
                const isSelected = mixedSelected.has(option);
                const normOption = normalizeListItem(option);
                const isActuallyCorrect = normalizedExpectedSet.has(normOption);
                let borderColor = colors.border;
                let bgColor = "#fff";
                if (mixedChecked) {
                  if (isActuallyCorrect && isSelected) { borderColor = "#16a34a"; bgColor = "#ecfdf3"; }
                  else if (!isActuallyCorrect && isSelected) { borderColor = "#dc2626"; bgColor = "#fef2f2"; }
                  else if (isActuallyCorrect) { borderColor = "#facc15"; bgColor = "#fef9c3"; }
                } else if (isSelected) {
                  borderColor = colors.primary; bgColor = "rgba(37,99,235,0.04)";
                }
                return (
                  <label key={idx} style={{ padding: "0.6rem", borderRadius: "10px", border: `1px solid ${borderColor}`, backgroundColor: bgColor, display: "flex", gap: "0.5rem", cursor: "pointer" }}>
                    <input type="checkbox" checked={isSelected} onChange={() => toggleOption(option)} disabled={mixedChecked} style={{ accentColor: colors.primary }} />
                    <span style={{ fontSize: "0.9rem" }}>{option}</span>
                  </label>
                );
              })}
            </div>
            <div style={{ marginTop: "0.75rem", display: "flex", gap: "0.5rem" }}>
              <button className="study-btn primary" style={getButtonStyle("primary")} onClick={handleCheckMixed} disabled={mixedChecked}>Verificar</button>
            </div>
            {listFeedback && <div style={feedbackCardStyle}>{renderEvaluationButtonsStandard()}</div>}
          </div>
        );

      } else {
        // Fallback list
        questionNode = (
          <div style={questionBoxStyle}>
            <div style={layoutStyles.questionText}>{currentCard.front}</div>
            <p style={layoutStyles.helperText}>Modo lista genérico.</p>
          </div>
        );
        interactionNode = null;
      }
    } else if (effectiveMode === "written") {
      checkHandlerForCard = handleWrittenCheck;

      // Define local styles for this block since main App scope doesn't have them
      const labelStyle = {
        fontSize: "0.85rem",
        color: colors.textLight,
        marginBottom: "0.35rem",
        fontWeight: 600,
        letterSpacing: "0.02em",
      };
      const textBoxStyle = {
        backgroundColor: "#f8fafc",
        border: `1px solid ${colors.border}`,
        borderRadius: "12px",
        padding: "0.85rem 0.95rem",
        color: colors.text,
        lineHeight: 1.5,
      };
      const noteBoxStyle = {
        ...textBoxStyle,
        backgroundColor: "rgba(15, 23, 42, 0.04)",
        maxHeight: "180px",
        overflowY: "auto",
      };

      questionNode = (
        <div style={questionBoxStyle}>
          <div style={layoutStyles.questionText}>{currentCard.front}</div>
          <p style={layoutStyles.helperText}>Escribe la respuesta completa.</p>

          {/* Note Display (Main Study View) */}
          {currentCard.note && currentCard.note.trim() && (
            <div style={{ marginTop: "1rem" }}>
              <div style={labelStyle}>Nota (Contexto)</div>
              <div style={{ ...noteBoxStyle, whiteSpace: "pre-wrap" }}>{currentCard.note}</div>
            </div>
          )}
        </div>
      );
      interactionNode = (
        <div>
          <StudyInput
            value={writtenAnswer}
            onChange={setWrittenAnswer}
            onCheck={(t) => handleWrittenCheck(t)}
            onGiveUp={() => handleWrittenCheck("")}
            placeholder="Respuesta..."
          />
          {showOfficialBack && (
            <div style={feedbackCardStyle}>
              <h4 style={{ marginTop: 0 }}>Oficial</h4>
              <p>{getCardBackText(currentCard)}</p>
              {renderEvaluationButtonsStandard()}
            </div>
          )}
        </div>
      );
    } else if (effectiveMode === "cloze") {
      const clozeTemplate = getClozeTemplateForCard(currentCard);
      questionNode = (
        <div style={questionBoxStyle}>
          <div style={layoutStyles.questionText}>{currentCard.front}</div>
        </div>
      );
      if (!clozeTemplate) {
        interactionNode = <div style={warningCardStyle}>Tarjeta sin cloze.</div>;
      } else {
        interactionNode = (
          <ClozeInput
            clozeParts={clozeStructure}
            value={clozeAnswers}
            onChange={setClozeAnswers}
            onCheck={handleClozeCheck}
          />
        );
      }


    } else if (effectiveMode === "choice") {
      if (choiceOptions.length < 3) {
        questionNode = (
          <div style={questionBoxStyle}><div style={layoutStyles.questionText}>{currentCard.front}</div></div>
        );
        interactionNode = <div style={warningCardStyle}>Opciones insuficientes.</div>;
      } else {
        questionNode = (
          <div style={questionBoxStyle}>
            <div style={layoutStyles.questionText}>{currentCard.front}</div>
            <p style={layoutStyles.helperText}>Elige la opción correcta.</p>
          </div>
        );
        interactionNode = (
          <div style={choiceOptionsGridStyle}>
            {choiceOptions.map((opt, idx) => (
              <div key={idx} style={choiceOptionStyle} onClick={() => !choiceAnswered && handleChoiceClick(opt)}>
                <div>{opt.text}</div>
                {choiceAnswered && choiceSelectedId === opt.id && (opt.isCorrect ? "Correcto" : "Incorrecto")}
              </div>
            ))}
            {choiceAnswered && <div style={feedbackCardStyle}>{renderEvaluationButtonsStandard()}</div>}
          </div>
        );
      }
    } else if (effectiveMode === "initials") {
      const hint = buildInitialsHint(getCardBackText(currentCard));
      const handleInitialsReveal = () => {
        rememberUserAnswerForStats(currentCard, initialsAnswer);
        openCorrection({ correctAnswer: getCardBackText(currentCard), userAnswer: initialsAnswer, note: currentCard?.note || "", keywords: [], feedbackDetails: null });
      };
      checkHandlerForCard = handleInitialsReveal;
      questionNode = (
        <div style={questionBoxStyle}>
          <div style={layoutStyles.questionText}>{currentCard.front}</div>
          <button className="study-btn secondary" onClick={() => setShowHint(true)} disabled={showHint}>Pista</button>
          {showHint && <p style={{ fontFamily: "monospace" }}>{hint}</p>}
        </div>
      );
      interactionNode = (
        <div>
          <textarea value={initialsAnswer} onChange={(e) => setInitialsAnswer(e.target.value)} style={textAreaStyle} />
          <button className="study-btn primary" onClick={handleInitialsReveal} style={{ marginTop: "0.5rem" }}>Revelar</button>
        </div>
      );
    } else if (effectiveMode === "mental") {
      const handleMentalReveal = () => {
        openCorrection({ correctAnswer: getCardBackText(currentCard), userAnswer: "(Mental)", note: currentCard?.note || "", keywords: [], feedbackDetails: null });
      };
      checkHandlerForCard = handleMentalReveal;
      questionNode = (
        <div style={questionBoxStyle}>
          <div style={layoutStyles.questionText}>{currentCard.front}</div>
          <p style={layoutStyles.helperText}>Responde mentalmente.</p>
        </div>
      );
      interactionNode = (
        <div><button className="study-btn primary" onClick={handleMentalReveal}>Mostrar respuesta</button></div>
      );
    } else if (effectiveMode === "reorder") {
      const handleVerifyReorder = () => {
        // Use IDs to track order accuracy purely position-based
        const correctIds = reorderAnswer.map(c => c.id);
        const userIds = reorderUserOrder.map(c => c.id);

        // Calculate Levenshtein distance (number of moves/insertions/deletions needed)
        // Since length is identical (all chunks must be used), this effectively measures "swaps/displacement".
        const dist = levenshtein(correctIds, userIds);
        const maxLen = Math.max(correctIds.length, 1);

        // Normalize to 0-100
        // Distance 0 => Score 100
        // Distance = maxLen => Score 0
        const rawScore = Math.max(0, Math.round((1 - dist / maxLen) * 100));

        const correctText = reorderAnswer.map(c => c.text).join(" | ");
        const userText = reorderUserOrder.map(c => c.text).join(" | ");

        openCorrection({
          correctAnswer: correctText,
          userAnswer: userText,
          note: currentCard?.note || "",
          keywords: [],
          feedbackDetails: {
            score: rawScore,
            recommendation: mapScoreToRecommendation(rawScore),
            keywordStats: null
          }
        });
      };
      checkHandlerForCard = handleVerifyReorder;
      questionNode = (
        <div style={questionBoxStyle}>
          <div style={layoutStyles.questionText}>{currentCard.front}</div>
          <p style={layoutStyles.helperText}>Reordena los fragmentos.</p>
        </div>
      );
      interactionNode = (
        <div>
          {/* TWO CONTAINERS UI */}

          {/* 1. User Order (Drop Zone) */}
          <div style={{
            minHeight: "60px",
            border: `2px dashed ${colors.border}`,
            borderRadius: "12px",
            padding: "0.75rem",
            marginBottom: "1rem",
            display: "flex",
            flexWrap: "wrap",
            gap: "0.5rem",
            backgroundColor: "rgba(255,255,255,0.5)"
          }}>
            {reorderUserOrder.length === 0 && (
              <div style={{ width: "100%", color: colors.muted, textAlign: "center", fontSize: "0.9rem", fontStyle: "italic" }}>
                Toca los fragmentos para ordenar...
              </div>
            )}
            {reorderUserOrder.map(c => (
              <div
                key={c.id}
                onClick={() => handleToggleReorderChunk(c)}
                style={{
                  padding: "0.4rem 0.8rem",
                  background: colors.primary,
                  color: "#fff",
                  borderRadius: "8px",
                  cursor: "pointer",
                  fontSize: "0.95rem",
                  boxShadow: "0 2px 5px rgba(37,99,235,0.2)"
                }}
              >
                {c.text}
              </div>
            ))}
          </div>

          {/* 2. Available Chunks (Pool) */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.6rem", marginBottom: "1rem" }}>
            {reorderChunks.map(c => (
              <div
                key={c.id}
                onClick={() => handleToggleReorderChunk(c)}
                style={{
                  padding: "0.4rem 0.8rem",
                  background: "#fff",
                  border: `1px solid ${colors.border}`,
                  borderRadius: "8px",
                  cursor: "pointer",
                  fontSize: "0.95rem",
                  boxShadow: "0 2px 4px rgba(0,0,0,0.03)"
                }}
              >
                {c.text}
              </div>
            ))}
          </div>

          <button
            className="study-btn primary"
            onClick={handleVerifyReorder}
            disabled={reorderChunks.length > 0} // Only enable if all chunks used
            style={getButtonStyle("primary", reorderChunks.length > 0)}
          >
            Verificar
          </button>

          {reorderChecked && <div style={feedbackCardStyle}>{renderEvaluationButtonsStandard()}</div>}
        </div>
      );
    } else {
      // Fallback standard
      questionNode = <div style={questionBoxStyle}>{currentCard.front}</div>;
      interactionNode = null;
    }
  } else {
    questionNode = (
      <div style={questionBoxStyle}>
        <div style={layoutStyles.questionText}>No hay tarjetas en este mazo.</div>
        <p style={layoutStyles.helperText}>Importa nuevas tarjetas.</p>
      </div>
    );
    interactionNode = null;
  }

  return (


    <div style={layoutStyles.appShell}>


      <style>{buttonClassStyles}</style>


      <div style={layoutStyles.board}>


        {(!isMobile || (view !== "study" && !(view === "play" && playMode !== null))) && (
          <header
            style={{
              marginBottom: "2rem",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "1rem",
              flexWrap: "wrap",
            }}
          >
            <div>
              <p
                style={{
                  fontSize: "0.75rem",
                  letterSpacing: "0.12em",
                  textTransform: "uppercase",
                  color: colors.muted,
                  marginBottom: "0.2rem",
                }}
              >
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.35rem",
                  }}
                >
                  <BookOpen size={16} />
                  Tablero de estudio
                </span>
              </p>

              <h1
                style={{
                  fontSize: "1.5rem",
                  color: colors.text,
                  margin: 0,
                  lineHeight: 1.2,
                }}
              >
                GLEPMORY
              </h1>
            </div>

            <div
              style={{
                display: "flex",
                gap: "0.6rem",
                alignItems: "center",
                flexWrap: "wrap",
                marginLeft: "auto",
              }}
            >
              <button
                type="button"
                className="study-btn"
                style={getButtonStyle(view === "play" ? "primary" : "secondary")}
                onClick={() => {
                  setView("play");
                  setPlayMode(null);
                }}
              >
                <Gamepad2 size={18} />
                Play
              </button>
              <button
                type="button"
                className="study-btn"
                style={getButtonStyle(view === "bank" ? "primary" : "secondary")}
                onClick={() => setView("bank")}
              >
                <Database size={18} />
                Base de preguntas
              </button>
              <button
                type="button"
                className="study-btn"
                style={getButtonStyle(view === "binder" ? "primary" : "secondary")}
                onClick={() => setView("binder")}
              >
                <Layers3 size={18} />
                Card Binder
              </button>
              <button
                type="button"
                className="study-btn"
                style={getButtonStyle(view === "repository" ? "primary" : "secondary")}
                onClick={() => {
                  setView("repository");
                  setPlayMode(null);
                }}
              >
                <Newspaper size={18} />
                Repositorio
              </button>
            </div>
          </header>
        )}

        <React.Suspense fallback={<div className="app-loading">Cargando...</div>}>
          {view === "play" && playMode === null && (
            <PlayHub
              setPlayMode={setPlayMode}
              isMobile={isMobile}
              activeDeckType={activeDeck?.kind}
            />
          )}

          {(view === "study" || (view === "play" && playMode === "classic")) && (
            <div style={{ position: "relative" }}>
              {/* Back button for play mode */}
              {view === "play" && (
                <button
                  onClick={() => setPlayMode(null)}
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    zIndex: 20,
                    background: "transparent",
                    border: "none",
                    color: colors.textLight,
                    cursor: "pointer",
                    display: "flex", alignItems: "center", gap: "0.5rem",
                    fontWeight: 600
                  }}
                >
                  <ArrowLeft size={16} /> Volver al menú
                </button>
              )}
              <StudyView
                isMobile={isMobile}
                currentCard={isSessionComplete ? null : currentCard}
                currentIndex={currentIndex}
                studyCardsLength={studyCardsLength}
                reactionGifSrc={reactionGifSrc}
                assetBase={assetBase}
                reactionState={answerMood}
                reactionMessage={reactionMessage}
                questionNode={isSessionComplete ? (
                  <div style={{ textAlign: "center", padding: "3rem" }}>
                    <Trophy size={64} color="#f59e0b" />
                    <h2>¡Sesión Completada!</h2>
                    <p>Has dominado todas las cartas de esta sesión.</p>
                    <button
                      className="study-btn primary"
                      style={getButtonStyle("primary")}
                      onClick={() => setView("play")}
                    >
                      Volver al Menú
                    </button>
                  </div>
                ) : questionNode}
                interactionNode={isSessionComplete ? null : interactionNode}
                answerFeedback={answerFeedback}
                nachoModeEnabled={nachoModeEnabled}
                onToggleNachoMode={() => setNachoModeEnabled((prev) => !prev)}
                onNachoTimeout={handleNachoTimeout}
                registerNachoControls={registerNachoControls}
                nachoAutoGradeResult={nachoAutoGradeResult}
                controlsOpen={controlsOpen}
                setControlsOpen={setControlsOpen}
                activeDeckId={activeDeckId}
                setActiveDeckId={setActiveDeckId}
                decks={decks}
                onCheckAnswer={checkHandlerForCard}
                autoCloseCorrectionPopup={autoCloseCorrectionPopup}
                labelFilters={labelFilters}
                setLabelFilters={setLabelFilters}
                dataCardsViewed={dataCardsViewed}
                setDataCardsViewed={setDataCardsViewed}
                dataCardIdsViewedThisSession={dataCardIdsViewedThisSession}
                activeTagFilter={activeTagFilter}
                setActiveTagFilter={setActiveTagFilter}
                availableTags={availableTags}
                goToNextCard={handleCardViewedOrSkipped}
                mode={mode}
                setMode={setMode}
                modeOptions={STUDY_MODES}
                showHint={showHint}
                setShowHint={setShowHint}
                sessionStats={sessionStats}
              />
            </div>
          )}



          {view === "repository" && (
            <RepositoryView
              decks={decks}
              onBack={() => setView("play")}
              studyJournal={studyJournal}
            />
          )}

          {/* Global Data Card Popup for Study Mode */}
          <DataCardPopup
            isOpen={showDataCardPopup}
            card={currentCard}
            onClose={() => setShowDataCardPopup(false)}
          />

          {view === "bank" && (
            <div style={{ position: "relative", width: "100%", height: "100%" }}>
              {activeDeck && (
                <button
                  onClick={async () => {
                    const text = exportDeckToText(activeDeck);
                    try {
                      await navigator.clipboard.writeText(text);
                      setCopiedBankDeck(true);
                      setTimeout(() => setCopiedBankDeck(false), 2000);
                    } catch (err) {
                      console.error("Failed to copy", err);
                    }
                  }}
                  style={{
                    position: "absolute",
                    top: "1rem",
                    right: "1rem", // Adjust if needed to not overlap
                    zIndex: 50,
                    backgroundColor: copiedBankDeck ? "#22c55e" : (colors.primary || "#6366f1"),
                    color: "white",
                    border: "none",
                    borderRadius: "12px",
                    padding: "0.6rem 1rem",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "0.5rem",
                    fontWeight: 700,
                    boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
                    fontSize: "0.9rem",
                    transition: "all 0.2s ease"
                  }}
                  title="Copiar todas las cartas como texto enriquecido"
                >
                  {copiedBankDeck ? <Check size={18} /> : <Copy size={18} />}
                  {copiedBankDeck ? "¡Copiado!" : "Copiar Mazo (Texto)"}
                </button>
              )}
              <QuestionBank
                decks={decks}
                setDecks={setDecks}
                activeDeckId={activeDeckId}
                setActiveDeckId={setActiveDeckId}
                setCurrentIndex={setCurrentIndex}
                onOpenCreateCard={handleOpenCreateCardForDeck}
              />
            </div>
          )}

          {view === "play" && playMode === "networks" && (
            <div style={{ position: "relative" }}>
              {!playingNetwork && (
                <button
                  onClick={() => setPlayMode(null)}
                  style={{
                    position: "absolute",
                    top: "1rem",
                    right: "1rem",
                    zIndex: 20,
                    background: "transparent",
                    border: "none",
                    color: colors.textLight,
                    cursor: "pointer",
                    display: "flex", alignItems: "center", gap: "0.5rem",
                    fontWeight: 600
                  }}
                >
                  <ArrowLeft size={16} /> Volver al menú
                </button>
              )}

              {playingNetwork ? (
                /* THE FIRMAMENT (GAME) */
                <NetworkPlayView
                  network={playingNetwork}
                  allCards={allCardsGlobal}
                  assetBase={assetBase}
                  onBack={() => {
                    setPlayingNetwork(null);
                    setPlayMode(null);
                  }}
                />
              ) : (
                /* NETWORK MANAGER */
                <NetworksView
                  networks={networks}
                  decks={decks}
                  onSaveNetwork={handleSaveNetwork}
                  onDeleteNetwork={handleDeleteNetwork}
                  onStudyNetwork={(net) => {
                    setPlayingNetwork(net);
                  }}
                />
              )}
            </div>
          )}

          {/* PROCESS MANAGER */}
          {view === "play" && playMode === "processes" && (
            <div style={{ position: "relative" }}>
              <button
                onClick={() => setPlayMode(null)}
                style={{
                  position: "absolute",
                  top: "1rem",
                  left: "1rem",
                  zIndex: 20,
                  background: "transparent",
                  border: "none",
                  color: colors.textLight,
                  cursor: "pointer",
                  display: "flex", alignItems: "center", gap: "0.5rem",
                  fontWeight: 600
                }}
              >
                <ArrowLeft size={16} /> Volver
              </button>
              <ProcessManager
                processes={processes}
                onSaveProcess={handleSaveProcess}
                onDeleteProcess={handleDeleteProcess}
                onResetProcess={handleProcessReset}
                onStudyProcess={(proc) => {
                  setPlayingProcess(proc);
                  setPlayMode("process_game");
                }}
              />
            </div>
          )}

          {/* PROCESS GAME BOARD */}
          {view === "play" && playMode === "process_game" && (
            <div>

              <div style={{ marginTop: "0" }}>
                <ProcessBoard
                  nodes={processNodes}
                  completedIds={processProgress[playingProcess?.id] || []}
                  onNodeComplete={(nodeId, rating) => handleProcessComplete(playingProcess?.id, nodeId, rating)}
                  onBack={() => setPlayMode("processes")}
                />
              </div>
            </div>
          )}

          {/* CHALLENGE: Placeholder */}
          {/* CHALLENGE: Real Mode */}
          {view === "play" && playMode === "challenge" && (
            <div style={{ position: "relative" }}>
              {/* Back button for play mode */}
              <button
                onClick={() => setPlayMode(null)}
                style={{
                  position: "absolute",
                  top: "1rem",
                  left: "1rem",
                  zIndex: 20,
                  background: "transparent",
                  border: "none",
                  color: colors.textLight,
                  cursor: "pointer",
                  display: "flex", alignItems: "center", gap: "0.5rem",
                  fontWeight: 600
                }}
              >
                <ArrowLeft size={16} /> Volver al menú
              </button>
              <ChallengeModeView
                decks={decks}
                assetBase={assetBase}
                onRegisterAnswer={rememberUserAnswerForStats}
              />
            </div>
          )}

          {view === "binder" && (
            <BinderView
              activeDeck={activeDeck}
              decks={decks}
              activeDeckId={activeDeckId}
              handleSelectBinderDeck={handleSelectBinderDeck}
              handleCreateSubdeck={handleCreateSubdeck}
              handleOpenCreateCardForDeck={handleOpenCreateCardForDeck}
              handleToggleCardSubdeck={handleToggleCardSubdeck}
              handleDeleteDeck={handleDeleteDeck}
              handleDeleteSubdeck={handleDeleteSubdeck}
              handleMoveCardToDeck={handleMoveCardToDeck}
              handleMergeDecks={handleMergeDecks}
              handleDeleteCardFromDeck={handleDeleteCardFromDeck}
              cardQualities={{}} // Placeholder or derived from stats
              goToNextCard={goToNextCard}
              setBinderDeckError={setBinderDeckError}
              setBinderDeckMessage={setBinderDeckMessage}
              setShowBinderCreateDeck={setShowBinderCreateDeck}
              onBulkLabelCards={handleBulkLabelCards}
              binderPage={binderPage}
              onPageChange={setBinderPage}
              draggedCardId={draggedCardId}
              draggedFromDeckId={draggedFromDeckId}
              setDraggedCardId={setDraggedCardId}
              setDraggedFromDeckId={setDraggedFromDeckId}
              openBinderPreview={openBinderPreview}
            />
          )}

        </React.Suspense>
      </div>

      <AnimatePresence>
        {showBinderCreateCard && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              position: "fixed",
              inset: 0,
              backgroundColor: "rgba(6, 12, 34, 0.7)",
              zIndex: 1200,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "1.25rem",
              willChange: "opacity",
            }}
            onClick={closeBinderCreateCardModal}
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0, y: 16 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0, y: 16 }}
              transition={{ type: "spring", stiffness: 280, damping: 24 }}
              style={{
                background: "linear-gradient(145deg, rgba(255,255,255,0.97), rgba(226,232,240,0.96))",
                borderRadius: "22px",
                width: "100%",
                maxWidth: "720px",
                maxHeight: "90vh",
                overflowY: "auto",
                padding: "1.35rem 1.5rem",
                boxShadow: "0 30px 70px rgba(15, 23, 42, 0.25)",
                border: `1px solid ${colors.border}`,
                willChange: "transform, opacity",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "0.75rem",
                  marginBottom: "0.75rem",
                }}
              >
                <div>
                  <div
                    style={{
                      fontSize: "0.8rem",
                      letterSpacing: "0.08em",
                      textTransform: "uppercase",
                      color: colors.textLight,
                    }}
                  >
                    Card Binder
                  </div>
                  <div style={{ fontSize: "1.2rem", fontWeight: 800, color: colors.text }}>
                    Crear nueva carta
                  </div>
                </div>
                <button
                  type="button"
                  style={{ ...buttonStyles.base, ...buttonStyles.secondary, padding: "0.6rem 0.9rem" }}
                  onClick={closeBinderCreateCardModal}
                >
                  Cerrar
                </button>
              </div>

              <div style={{ display: "grid", gap: "0.8rem" }}>
                <div>
                  <div style={{ fontSize: "0.85rem", color: colors.textLight, fontWeight: 600, marginBottom: "0.35rem" }}>
                    Carátula (opcional)
                  </div>
                  <div
                    style={{
                      display: "flex",
                      gap: "0.75rem",
                      alignItems: "center",
                      flexWrap: "wrap",
                    }}
                  >
                    <div
                      style={{
                        width: "140px",
                        height: "96px",
                        borderRadius: "10px",
                        border: `1px dashed ${colors.border}`,
                        backgroundColor: "rgba(15,23,42,0.04)",
                        overflow: "hidden",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        position: "relative",
                      }}
                    >
                      {binderCardCover ? (
                        <img
                          src={binderCardCover}
                          alt="Carátula seleccionada"
                          style={{ width: "100%", height: "100%", objectFit: "cover" }}
                        />
                      ) : (
                        <span style={{ color: colors.textLight, fontSize: "0.85rem" }}>
                          Sin carátula
                        </span>
                      )}
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleBinderCoverFile(e.target.files?.[0] || null)}
                      />
                      <div style={{ fontSize: "0.8rem", color: colors.textLight }}>
                        Se optimiza hasta 1200px y 1.5MB para un render fluido.
                      </div>
                      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                        <button
                          type="button"
                          style={{ ...buttonStyles.base, ...buttonStyles.secondary }}
                          onClick={() => setBinderCardCover("")}
                        >
                          Quitar carátula
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: "0.85rem", color: colors.textLight, fontWeight: 600, marginBottom: "0.35rem" }}>
                    Mazo de destino
                  </div>
                  <select
                    id="binder-card-deck"
                    name="binder-card-deck"
                    value={binderCardDeckId || activeDeckId}
                    onChange={(e) => setBinderCardDeckId(e.target.value)}
                    style={{ ...selectStyle, width: "100%" }}
                  >
                    {decks.map((deck) => (
                      <option key={deck.id} value={deck.id}>
                        {deck.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div style={{ fontSize: "0.85rem", color: colors.textLight, fontWeight: 600, marginBottom: "0.35rem" }}>
                    Tipo de carta
                  </div>
                  <select
                    id="binder-card-type"
                    name="binder-card-type"
                    value={binderCardType}
                    onChange={(e) => setBinderCardType(e.target.value)}
                    style={{ ...selectStyle, width: "100%" }}
                  >
                    <option value="written">Escrita</option>
                    <option value="list">Lista</option>
                    <option value="data">CartaDato</option>
                  </select>
                </div>

                <div>
                  <div style={{ fontSize: "0.85rem", color: colors.textLight, fontWeight: 600, marginBottom: "0.35rem" }}>
                    Pregunta
                  </div>
                  <input
                    id="binder-card-question"
                    name="binder-card-question"
                    value={binderCardFront}
                    onChange={(e) => setBinderCardFront(e.target.value)}
                    style={{ ...textInputStyle, width: "100%" }}
                    placeholder="Escribe la pregunta"
                  />
                </div>

                <div>
                  <div style={{ fontSize: "0.85rem", color: colors.textLight, fontWeight: 600, marginBottom: "0.35rem" }}>
                    Respuesta
                  </div>
                  <textarea
                    id="binder-card-answer"
                    name="binder-card-answer"
                    value={binderCardBack}
                    onChange={(e) => setBinderCardBack(e.target.value)}
                    rows={4}
                    style={{ ...textAreaStyle, width: "100%" }}
                    placeholder={
                      binderCardType === "list"
                        ? "Usa / para separar ítems si eliges tipo lista."
                        : binderCardType === "data"
                          ? "Escribe el contenido del dato que veras en el popup."
                          : "Marca [palabras clave] para mazos escritos."
                    }
                  />
                </div>

                <div>
                  <div style={{ fontSize: "0.85rem", color: colors.textLight, fontWeight: 600, marginBottom: "0.35rem" }}>
                    Nota (opcional)
                  </div>
                  <textarea
                    id="binder-card-note"
                    name="binder-card-note"
                    value={binderCardNote}
                    onChange={(e) => setBinderCardNote(e.target.value)}
                    rows={2}
                    style={{ ...textAreaStyle, width: "100%" }}
                    placeholder="Contexto extra o aclaraciones"
                  />
                </div>

                {binderCardType === "data" && (
                  <div
                    style={{
                      marginTop: "0.75rem",
                      paddingTop: "0.75rem",
                      borderTop: "1px solid rgba(148,163,184,0.4)",
                    }}
                  >
                    <div
                      style={{
                        fontSize: "0.8rem",
                        marginBottom: "0.4rem",
                        color: "rgba(148,163,184,1)",
                        fontWeight: 600,
                      }}
                    >
                      Audio opcional para esta CartaDato (se guardara localmente en este equipo)
                    </div>

                    {previewAudioUrl && (
                      <audio
                        controls
                        src={previewAudioUrl}
                        style={{ width: "100%", marginBottom: "0.4rem" }}
                      />
                    )}

                    <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                      <button
                        type="button"
                        onClick={toggleRecording}
                        style={{
                          ...buttonStyles.base,
                          padding: "0.35rem 0.8rem",
                          borderRadius: "999px",
                          background: isRecording ? "#ef4444" : "#22c55e",
                          color: "white",
                          fontSize: "0.8rem",
                        }}
                      >
                        {isRecording ? "Detener grabacion" : "Grabar audio"}
                      </button>

                      {previewAudioUrl && (
                        <button
                          type="button"
                          onClick={resetAudioState}
                          style={{
                            ...buttonStyles.base,
                            padding: "0.35rem 0.8rem",
                            borderRadius: "999px",
                            background: "transparent",
                            border: "1px solid rgba(148,163,184,0.6)",
                            color: "rgba(148,163,184,1)",
                            fontSize: "0.8rem",
                          }}
                        >
                          Quitar audio
                        </button>
                      )}
                    </div>

                    <div
                      style={{
                        marginTop: "0.75rem",
                        fontSize: "0.8rem",
                        marginBottom: "0.25rem",
                        color: "rgba(148,163,184,1)",
                      }}
                    >
                      O subir un archivo de audio desde tu equipo
                    </div>
                    <input type="file" accept="audio/*" onChange={handleSelectAudioFile} style={{ fontSize: "0.8rem" }} />
                    {pendingAudioFile && (
                      <div style={{ fontSize: "0.75rem", marginTop: "0.25rem", color: "rgba(148,163,184,0.9)" }}>
                        Audio seleccionado: {pendingAudioFile.name}
                      </div>
                    )}

                    <div
                      style={{
                        marginTop: "0.75rem",
                        paddingTop: "0.75rem",
                        borderTop: "1px solid rgba(148,163,184,0.4)",
                      }}
                    >
                      <div
                        style={{
                          fontSize: "0.8rem",
                          marginBottom: "0.25rem",
                          color: "rgba(148,163,184,1)",
                        }}
                      >
                        Imágenes de apoyo (se guardarán en esta CartaDato)
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleSelectImages}
                        style={{ fontSize: "0.8rem" }}
                      />
                      {imagePreviews.length > 0 && (
                        <div
                          style={{
                            marginTop: "0.5rem",
                            display: "flex",
                            flexWrap: "wrap",
                            gap: "0.4rem",
                          }}
                        >
                          {imagePreviews.map((src, idx) => (
                            <div
                              key={src}
                              style={{
                                width: 64,
                                height: 64,
                                borderRadius: "8px",
                                overflow: "hidden",
                                border: "1px solid rgba(148,163,184,0.5)",
                              }}
                            >
                              <img
                                src={src}
                                alt={`Imagen ${idx + 1}`}
                                style={{ width: "100%", height: "100%", objectFit: "cover" }}
                              />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {binderCardError && (
                <div style={{ color: "#b91c1c", fontWeight: 700, marginTop: "0.65rem" }}>
                  {binderCardError}
                </div>
              )}

              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginTop: "0.9rem" }}>
                <button
                  type="button"
                  style={{ ...buttonStyles.base, ...buttonStyles.primary, padding: "0.65rem 0.95rem" }}
                  onClick={handleCreateCardFromBinder}
                >
                  Crear carta
                </button>
                <button
                  type="button"
                  style={{ ...buttonStyles.base, ...buttonStyles.secondary, padding: "0.65rem 0.95rem" }}
                  onClick={closeBinderCreateCardModal}
                >
                  Cancelar
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {
        binderPreviewCard && (
          <BinderCardModal
            card={binderPreviewCard}
            averageScore={binderAverageScore}
            wordSummary={binderWordSummary}
            onClose={closeBinderPreview}
            onSave={handleBinderEditSave}
          />
        )
      }


      {showHint && currentCard?.hint && <HintModal hint={currentCard.hint} onClose={() => setShowHint(false)} />}

      <CorrectionPopup
        isOpen={showCorrectionPopup}
        correctAnswer={popupCorrectAnswer}
        userAnswer={popupUserAnswer}
        note={popupNote}
        onGrade={handlePopupGrade}
        onNext={handlePopupNext}
        onClose={() => {
          setShowCorrectionPopup(false);
          setPopupSelectedGrade(null);
          setPopupCorrectAnswer("");
          setPopupUserAnswer("");
          setPopupKeywords([]);
          setPopupFeedbackDetails(null);
          setPopupNote("");
          setNachoAutoGradeResult(null);
          setNachoTimeoutFired(false);
        }}
        selectedGrade={popupSelectedGrade}
        keywords={popupKeywords}
        feedbackDetails={popupFeedbackDetails}
        reactionGifSrc={`${assetBase}${reactionGifSrc}`}
        autoCloseEnabled={autoCloseCorrectionPopup}
        nachoModeEnabled={nachoModeEnabled}
        autoGradeResult={nachoAutoGradeResult}
        nachoTimeout={nachoTimeoutFired}
        onToggleAutoClose={() =>
          setAutoCloseCorrectionPopup((prev) => !prev)
        }
        comments={currentCard?.comments}
        onAddComment={handleAddComment}
      />
    </div >
  );
}

export default App;























