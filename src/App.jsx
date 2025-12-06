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


} from "./ui/theme";


import { STUDY_MODES, getModeLabel } from "./config/studyModes";
import shuffle from "./utils/shuffle";
import { compareListResponses } from "./utils/similarity";
import CorrectionPopup from "./ui/CorrectionPopup";
import baseDeckText from "./config/baseDeck.txt?raw";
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
} from "./utils/cardUtils";


const StudyView = React.lazy(() => import("./ui/StudyView"));
const BankView = React.lazy(() => import("./ui/BankView"));
const BinderView = React.lazy(() => import("./ui/BinderView"));
const ChallengeModeView = React.lazy(() => import("./ui/ChallengeModeView"));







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





function parseBulkQuestions(text) {


  const lines = text.split("\n");


  const newCards = [];


  let ignoredCount = 0;





  for (const rawLine of lines) {


    const line = rawLine.trim();


    if (!line) continue;



    const { main: lineWithoutNote, note } = splitNoteFromText(line);


    if (!lineWithoutNote) continue;




    const slashIndex = lineWithoutNote.indexOf("/");


    if (slashIndex === -1) {


      ignoredCount++;


      continue;


    }





    const left = lineWithoutNote.slice(0, slashIndex).trim();


    const right = lineWithoutNote.slice(slashIndex + 1).trim();





    if (!left || !right) {


      ignoredCount++;


      continue;


    }





    const question = left.replace(/^\d+\s*\.?-?\s*/, "").trim();


    const { main: answer, note: inlineNote } = splitNoteFromText(right);





    if (!question || !answer) {


      ignoredCount++;


      continue;


    }





    let cleanDefinition = answer;


    let keywords = [];



    if (answer.includes("[") && answer.includes("]")) {


      const extracted = extractKeywordsFromDefinition(answer);


      cleanDefinition = extracted.cleanDefinition;


      keywords = extracted.keywords;


    }




    newCards.push({


      id: `bulk-${Date.now()}-${newCards.length}`,


      front: question,


      back: cleanDefinition,


      note: note || inlineNote || "",


      clozeBack: null,


      tags: [],


      coverImage: "",


      keywords,


      nextReview: new Date().toISOString(),


      easeFactor: 2.5,


      intervalDays: 0,


      repetitions: 0,


      totalAttempts: 0,


      totalScoreAccum: 0,


      bestScore: 0,


      perfectDays: [],


      animalId: getRandomAnimalId(),


      colorProgress: 0,


      colorProgressToday: 0,


      colorProgressDate: null,


      wordStats: {},


    });


  }





  return { newCards, ignoredCount };


}





function parseBulkListQuestions(text) {


  const lines = text.split("\n");


  const newCards = [];


  let ignoredCount = 0;





  for (const rawLine of lines) {


    const line = rawLine.trim();


    if (!line) continue;



    const { main: lineWithoutNote, note } = splitNoteFromText(line);


    if (!lineWithoutNote) continue;




    const colonIndex = lineWithoutNote.indexOf(":");


    if (colonIndex === -1) {


      ignoredCount++;


      continue;


    }





    const left = lineWithoutNote.slice(0, colonIndex).trim();


    const right = lineWithoutNote.slice(colonIndex + 1).trim();





    if (!left || !right) {


      ignoredCount++;


      continue;


    }





    const concept = left.replace(/^\d+\s*\.?-?\s*/, "").trim();


    const { main: itemsText, note: inlineNote } = splitNoteFromText(right);


    const rawItems = itemsText


      .split("/")


      .map((s) => s.trim())


      .filter(Boolean);





    if (!concept || rawItems.length === 0) {


      ignoredCount++;


      continue;


    }





    const listText = rawItems.join(" / ");





    newCards.push({


      id: `list-${Date.now()}-${newCards.length}`,


      front: concept,


      back: listText,


      note: note || inlineNote || "",


      listItems: rawItems,


      clozeBack: null,


      tags: [],


      coverImage: "",


      keywords: [],


      nextReview: new Date().toISOString(),


      easeFactor: 2.5,


      intervalDays: 0,


      repetitions: 0,


      totalAttempts: 0,


      totalScoreAccum: 0,


      bestScore: 0,


      perfectDays: [],


      animalId: getRandomAnimalId(),


      colorProgress: 0,


      colorProgressToday: 0,


      colorProgressDate: null,


      wordStats: {},


    });


  }





  return { newCards, ignoredCount };


}


// FASE 2: Parser mixto de importación (listas + escritas)
function parseBulkMixedQuestions(text) {
  const lines = text.split("\n");
  const cards = [];
  let ignoredCount = 0;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // CartaDato: &Titulo& contenido
    if (line.startsWith("&")) {
      const parts = line.split("&");
      if (parts.length >= 3) {
        const title = parts[1]?.trim();
        const content = parts.slice(2).join("&").trim();
        if (title && content) {
          cards.push({
            id: `mixed-data-${Date.now()}-${cards.length}`,
            type: "cartadato",
            front: title,
            dataContent: content,
            back: "",
            note: "",
            clozeBack: null,
            tags: [],
            coverImage: "",
            keywords: [],
            nextReview: new Date().toISOString(),
            easeFactor: 2.5,
            intervalDays: 0,
            repetitions: 0,
            totalAttempts: 0,
            totalScoreAccum: 0,
            bestScore: 0,
            perfectDays: [],
            animalId: getRandomAnimalId(),
            colorProgress: 0,
            colorProgressToday: 0,
            colorProgressDate: null,
            wordStats: {},
          });
          continue;
        }
      }
    }

    const { main: lineWithoutNote, note } = splitNoteFromText(line);
    if (!lineWithoutNote) continue;

    const firstSlash = lineWithoutNote.indexOf("/");
    const colonIndex = lineWithoutNote.indexOf(":");
    const slashCount = (lineWithoutNote.match(/\//g) || []).length;
    const isListLine =
      colonIndex !== -1 &&
      (firstSlash === -1 || colonIndex < firstSlash) &&
      slashCount >= 2;

    if (isListLine) {
      const left = lineWithoutNote.slice(0, colonIndex).trim();
      const right = lineWithoutNote.slice(colonIndex + 1).trim();
      if (!left || !right) {
        ignoredCount++;
        continue;
      }
      const concept = left.replace(/^\d+\s*\.?-?\s*/, "").trim();
      const { main: itemsText, note: inlineNote } = splitNoteFromText(right);
      const rawItems = (itemsText || "")
        .split("/")
        .map((s) => s.trim())
        .filter(Boolean);
      if (!concept || rawItems.length === 0) {
        ignoredCount++;
        continue;
      }
      const listText = rawItems.join(" / ");
      cards.push({
        id: `mixed-list-${Date.now()}-${cards.length}`,
        front: concept,
        back: listText,
        note: note || inlineNote || "",
        listItems: rawItems,
        clozeBack: null,
        tags: [],
        coverImage: "",
        keywords: [],
        nextReview: new Date().toISOString(),
        easeFactor: 2.5,
        intervalDays: 0,
        repetitions: 0,
        totalAttempts: 0,
        totalScoreAccum: 0,
        bestScore: 0,
        perfectDays: [],
        animalId: getRandomAnimalId(),
        colorProgress: 0,
        colorProgressToday: 0,
        colorProgressDate: null,
        wordStats: {},
      });
      continue;
    }

    if (firstSlash === -1) {
      ignoredCount++;
      continue;
    }

    const left = lineWithoutNote.slice(0, firstSlash).trim();
    const right = lineWithoutNote.slice(firstSlash + 1).trim();
    if (!left || !right) {
      ignoredCount++;
      continue;
    }
    const question = left.replace(/^\d+\s*\.?-?\s*/, "").trim();
    const { main: answer, note: inlineNote } = splitNoteFromText(right);
    if (!question || !answer) {
      ignoredCount++;
      continue;
    }

    let cleanDefinition = answer;
    let keywords = [];
    if (answer.includes("[") && answer.includes("]")) {
      const extracted = extractKeywordsFromDefinition(answer);
      cleanDefinition = extracted.cleanDefinition;
      keywords = extracted.keywords;
    }

    cards.push({
      id: `mixed-${Date.now()}-${cards.length}`,
      front: question,
      back: cleanDefinition,
      note: note || inlineNote || "",
      clozeBack: null,
      tags: [],
      coverImage: "",
      keywords,
      nextReview: new Date().toISOString(),
      easeFactor: 2.5,
      intervalDays: 0,
      repetitions: 0,
      totalAttempts: 0,
      totalScoreAccum: 0,
      bestScore: 0,
      perfectDays: [],
      animalId: getRandomAnimalId(),
      colorProgress: 0,
      colorProgressToday: 0,
      colorProgressDate: null,
      wordStats: {},
    });
  }

  return { cards, ignoredCount };
}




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


    </motion.div>


  );


}





function createInitialDecks() {

  const safeText =

    typeof baseDeckText === "string" && baseDeckText.trim().length > 0

      ? baseDeckText

      : "";

  const { cards: mixedCards } = parseBulkMixedQuestions(safeText);

  const cards =

    Array.isArray(mixedCards) && mixedCards.length > 0

      ? mixedCards

      : Array.isArray(initialCards)

        ? initialCards

        : [];

  const normalizedCards = (Array.isArray(cards) ? cards : []).map((card) => ({
    ...card,
    coverImage: card.coverImage || "",
  }));

  return [

    {

      id: "civil-arrendamiento",

      name: "Mazo Civil Base",

      kind: "normal",

      cards: normalizedCards,

    },

  ];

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
  };

  const handleSelectEditAudioFile = (event) => {
    const file = event?.target?.files?.[0];
    setEditPendingAudioFile(file || null);
  };

  const handleSelectEditImages = (event) => {
    const files = Array.from(event?.target?.files || []);
    if (editImagePreviews.length > 0) {
      editImagePreviews.forEach((url) => URL.revokeObjectURL(url));
    }
    setEditPendingImages(files);
    const previews = files.map((file) => URL.createObjectURL(file));
    setEditImagePreviews(previews);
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
    onSave?.(card.id, {
      front: frontText,
      backText,
      note: (editNote || "").trim(),
      coverImage: editCover || "",
      type: editType,
    });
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
                {card.coverImage ? (
                  <img
                    src={card.coverImage}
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
                    {editCover ? (
                      <img
                        src={editCover}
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
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}



/* ========= Componente principal ========= */





// Helper para cargar estado inicial síncronamente (lazy init)
function getInitialStateFromStorage() {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};

    const parsed = JSON.parse(raw);
    const result = {};

    // 1. Decks
    if (parsed.decks && Array.isArray(parsed.decks) && parsed.decks.length > 0) {
      const normalizedDecks = parsed.decks
        .filter(Boolean)
        .map((deck) => {
          const kind = deck.kind === "list" ? "list" : "normal";
          const cardsArray = Array.isArray(deck.cards) ? deck.cards : [];

          const normalizedCards = cardsArray.map((card) => {
            if (!card) return card;

            const fixedBack = fixMojibakeString(card.back);
            const splitBack = splitNoteFromText(fixedBack || "");
            const normalizedNote =
              typeof card.note === "string"
                ? fixMojibakeString(card.note)
                : splitBack.note;
            const cleanedBack = splitBack.main || fixedBack || "";
            const normalizedListItems = Array.isArray(card.listItems)
              ? card.listItems
              : typeof card.listItems === "string"
                ? card.listItems
                  .split("/")
                  .map((item) => item.trim())
                  .filter(Boolean)
                : [];

            return {
              ...card,
              front: fixMojibakeString(card.front),
              back: cleanedBack,
              note: normalizedNote || "",
              clozeBack: fixMojibakeString(card.clozeBack),
              tags: Array.isArray(card.tags)
                ? card.tags.map((tag) => fixMojibakeString(tag))
                : card.tags,
              wordStats:
                card && typeof card.wordStats === "object" && card.wordStats
                  ? card.wordStats
                  : {},
              listItems: normalizedListItems.map((item) =>
                fixMojibakeString(item)
              ),
            };
          });

          return {
            ...deck,
            kind,
            name: fixMojibakeString(deck.name),
            cards: normalizedCards,
          };
        });
      result.decks = normalizedDecks;
    }

    // 2. Primitives
    if (typeof parsed.activeDeckId === "string") result.activeDeckId = parsed.activeDeckId;
    if (typeof parsed.currentIndex === "number") result.currentIndex = parsed.currentIndex;
    if (typeof parsed.studiedToday === "number") result.studiedToday = parsed.studiedToday;
    if (typeof parsed.view === "string") result.view = parsed.view;
    if (typeof parsed.autoCloseCorrectionPopup === "boolean") result.autoCloseCorrectionPopup = parsed.autoCloseCorrectionPopup;

    return result;
  } catch (error) {
    console.error("Error loading saved progress in lazy init:", error);
    return {};
  }
}

export default function App() {


  const [savedState] = useState(() => getInitialStateFromStorage());

  const [decks, setDecks] = useState(() => savedState.decks || createInitialDecks());


  const [activeDeckId, setActiveDeckId] = useState(() => savedState.activeDeckId || "civil-arrendamiento");


  const [currentIndex, setCurrentIndex] = useState(() => savedState.currentIndex ?? 0);





  // "written" | "cloze" | "initials" | "mental" | "choice" | "random" | "reorder"


  /** @type {[StudyModeId, React.Dispatch<React.SetStateAction<StudyModeId>>]} */


  const [mode, setMode] = useState("written");


  const [currentRandomMode, setCurrentRandomMode] = useState(null);





  const [studiedToday, setStudiedToday] = useState(() => savedState.studiedToday ?? 0);


  const [view, setView] = useState(() => savedState.view || "study");
  const prevViewRef = useRef("study");
  const [isMobile, setIsMobile] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(true);
  const [tabsOpen, setTabsOpen] = useState(true);
  const [nachoModeEnabled, setNachoModeEnabled] = useState(false);
  const [nachoAutoGradeResult, setNachoAutoGradeResult] = useState(null);
  const [nachoTimeoutFired, setNachoTimeoutFired] = useState(false);
  const nachoControlsRef = useRef(null);



  // Estado de interacción por modo


  const [writtenAnswer, setWrittenAnswer] = useState("");


  const [showOfficialBack, setShowOfficialBack] = useState(false);





  const [showCloze, setShowCloze] = useState(false);


  const [clozeInputs, setClozeInputs] = useState([]);


  const [clozeChecked, setClozeChecked] = useState(false);





  const [showHint, setShowHint] = useState(false);


  const [initialsAnswer, setInitialsAnswer] = useState("");


  const [choiceOptions, setChoiceOptions] = useState([]);


  const [choiceSelectedId, setChoiceSelectedId] = useState(null);


  const [choiceAnswered, setChoiceAnswered] = useState(false);


  const [reorderChunks, setReorderChunks] = useState([]);


  const [reorderAnswer, setReorderAnswer] = useState([]);


  const [reorderUserOrder, setReorderUserOrder] = useState([]);


  const [reorderChecked, setReorderChecked] = useState(false);


  const [answerMood, setAnswerMood] = useState("neutral");
  const [answerFeedback, setAnswerFeedback] = useState(null);
  const [showCorrectionPopup, setShowCorrectionPopup] = useState(false);
  const [popupSelectedGrade, setPopupSelectedGrade] = useState(null);
  const [popupCorrectAnswer, setPopupCorrectAnswer] = useState("");
  const [popupUserAnswer, setPopupUserAnswer] = useState("");
  const [popupKeywords, setPopupKeywords] = useState([]);
  const [popupFeedbackDetails, setPopupFeedbackDetails] = useState(null);
  const [popupNote, setPopupNote] = useState("");
  const [autoCloseCorrectionPopup, setAutoCloseCorrectionPopup] = useState(() => savedState.autoCloseCorrectionPopup ?? true);
  const lastAnswerRef = useRef({ cardId: null, text: "" });
  const openCorrection = useCallback(
    ({ correctAnswer, userAnswer, note, keywords, feedbackDetails }) => {
      setPopupCorrectAnswer(correctAnswer || "");
      setPopupUserAnswer(userAnswer || "");
      setPopupNote(note || "");
      setPopupKeywords(Array.isArray(keywords) ? keywords : []);
      setPopupFeedbackDetails(feedbackDetails || null);
      setPopupSelectedGrade(null);
      setShowCorrectionPopup(true);
    },
    []
  );

  const rememberUserAnswerForStats = useCallback((card, answerText) => {
    lastAnswerRef.current = {
      cardId: card?.id || null,
      text: typeof answerText === "string" ? answerText.trim() : "",
    };
  }, []);

  const registerNachoControls = useCallback((controls) => {
    nachoControlsRef.current = controls;
  }, []);

  const handleNachoTimeout = useCallback(() => {
    setNachoTimeoutFired(true);
  }, []);





  const [hasGradedCurrent, setHasGradedCurrent] = useState(false);


  const [autoScore, setAutoScore] = useState(null);


  const [autoScoreDetail, setAutoScoreDetail] = useState(null);


  const [autoRecommendation, setAutoRecommendation] = useState(null);

  // Estados para MAZO LISTA


  const [listWrittenAnswer, setListWrittenAnswer] = useState("");

  const [shuffledListItems, setShuffledListItems] = useState([]);

  const [listSlotsInputs, setListSlotsInputs] = useState([]);


  const [listSlotsChecked, setListSlotsChecked] = useState(false);


  const [mixedOptions, setMixedOptions] = useState([]);


  const [mixedSelected, setMixedSelected] = useState(new Set());


  const [mixedChecked, setMixedChecked] = useState(false);


  const [listFeedback, setListFeedback] = useState(null);





  // Estado del formulario de base de preguntas


  const [bulkQuestionsText, setBulkQuestionsText] = useState("");


  const [bulkTargetDeckId, setBulkTargetDeckId] = useState("civil-arrendamiento");


  const [bulkMessage, setBulkMessage] = useState("");


  const [bulkError, setBulkError] = useState("");


  const [bulkMergeMode, setBulkMergeMode] = useState("append");


  const [newDeckIsList, setNewDeckIsList] = useState(false);


  const [newDeckName, setNewDeckName] = useState("");


  const [deckMessage, setDeckMessage] = useState("");


  const [deckError, setDeckError] = useState("");


  const [cardQualities, setCardQualities] = useState({});


  const [seenCardIds, setSeenCardIds] = useState(() => new Set());


  const [binderPage, setBinderPage] = useState(0);
  const [binderPreviewCard, setBinderPreviewCard] = useState(null);

  const [defectiveQueue, setDefectiveQueue] = useState([]);


  const [isDefectiveRound, setIsDefectiveRound] = useState(false);


  const [defectiveMessage, setDefectiveMessage] = useState("");


  const [showSuccessGRP, setShowSuccessGRP] = useState(false);


  /** @type {[StudyModeId | null, React.Dispatch<React.SetStateAction<StudyModeId | null>>]} */


  const [lastSuccessMode, setLastSuccessMode] = useState(null);

  const [showBinderCreateDeck, setShowBinderCreateDeck] = useState(false);
  const [binderDeckName, setBinderDeckName] = useState("");
  const [binderDeckIsList, setBinderDeckIsList] = useState(false);
  const [binderDeckError, setBinderDeckError] = useState("");
  const [binderDeckMessage, setBinderDeckMessage] = useState("");
  // DRAG: estado de arrastre para CardBinder
  const [draggedCardId, setDraggedCardId] = useState(null);
  const [draggedFromDeckId, setDraggedFromDeckId] = useState(null);

  const [showBinderCreateCard, setShowBinderCreateCard] = useState(false);
  const [binderCardDeckId, setBinderCardDeckId] = useState("");
  const [binderCardFront, setBinderCardFront] = useState("");
  const [binderCardBack, setBinderCardBack] = useState("");
  const [binderCardNote, setBinderCardNote] = useState("");
  const [binderCardType, setBinderCardType] = useState("written");
  const [binderCardError, setBinderCardError] = useState("");
  const [pendingAudioBlob, setPendingAudioBlob] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState(null);
  const [previewAudioUrl, setPreviewAudioUrl] = useState(null);
  const recorderChunksRef = useRef([]);
  const [pendingAudioFile, setPendingAudioFile] = useState(null);
  const [pendingImages, setPendingImages] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  // Filtros de etiqueta para estudio/reto
  const [labelFilters, setLabelFilters] = useState([]);
  const [dataCardsViewed, setDataCardsViewed] = useState(0);
  const dataCardIdsViewedThisSession = useRef(new Set());




  const activeDeck = useMemo(
    () => decks.find((deck) => deck.id === activeDeckId) || decks[0],
    [activeDeckId, decks]
  );


  const cards = useMemo(() => activeDeck ? activeDeck.cards : [], [activeDeck]);


  const studyCards = useMemo(() => {
    const applyLabelFilter = (arr) => {
      if (!Array.isArray(arr)) return [];
      if (!labelFilters || labelFilters.length === 0) return arr;
      return arr.filter((card) => labelFilters.includes(card?.labelType));
    };
    if (
      isDefectiveRound &&
      Array.isArray(defectiveQueue) &&
      defectiveQueue.length > 0
    ) {
      return applyLabelFilter(defectiveQueue);
    }
    return applyLabelFilter(cards);
  }, [cards, defectiveQueue, isDefectiveRound, labelFilters]);

  const studyCardsLength = studyCards.length;


  const currentCard = useMemo(
    () => studyCards[currentIndex],
    [currentIndex, studyCards]
  );

  const currentCardId = currentCard?.id;

  const currentListItems = useMemo(
    () => currentCard?.listItems,
    [currentCard]
  );

  const currentIsListCard = isListCard(currentCard);

  useEffect(() => {
    setNachoTimeoutFired(false);
    setNachoAutoGradeResult(null);
  }, [currentCardId, nachoModeEnabled]);

  const hasKeywordDetail =
    autoScoreDetail &&
    typeof autoScoreDetail.keywordScoreRatio === "number" &&
    Array.isArray(currentCard?.keywords) &&
    currentCard.keywords.length > 0;

  const keywordTotal = hasKeywordDetail ? currentCard.keywords.length : 0;

  const keywordMatched = hasKeywordDetail
    ? Math.round((autoScoreDetail.keywordScoreRatio ?? 0) * keywordTotal)
    : 0;

  const keywordDisplayMatched = hasKeywordDetail
    ? keywordMatched
    : autoScoreDetail?.matchedCount ?? 0;

  const keywordDisplayTotal = hasKeywordDetail
    ? keywordTotal
    : autoScoreDetail?.totalRefWords ?? 0;

  const keywordPercent = autoScoreDetail
    ? hasKeywordDetail
      ? Math.round((autoScoreDetail.keywordScoreRatio ?? 0) * 100)
      : Math.round((autoScoreDetail.presenceRatio ?? 0) * 100)
    : 0;

  const orderPercent = autoScoreDetail
    ? Math.round((autoScoreDetail.orderRatio ?? 0) * 100)
    : 0;


  const effectiveMode =
    getEffectiveModeForCard(mode, currentCard, {
      randomResolvedMode: currentRandomMode,
    });


  const targetDeck = decks.find((deck) => deck.id === bulkTargetDeckId);


  const isListTarget = targetDeck?.kind === "list";


  const listModeOptions = useMemo(
    () => [
      ...LIST_STUDY_MODES,
      { id: "mental", label: getModeLabel("mental") },
      { id: "reorder", label: getModeLabel("reorder") },
      { id: "random", label: getModeLabel("random") },
    ],
    []
  );

  const standardModeOptions = useMemo(
    () => STUDY_MODES.filter((mode) => mode.id !== "challenge"),
    []
  );

  const modeOptions = useMemo(
    () => (currentIsListCard ? listModeOptions : standardModeOptions),
    [currentIsListCard, listModeOptions, standardModeOptions]
  );


  useEffect(() => {


    const updateIsMobile = () => {


      if (typeof window === "undefined") return;


      const mobile = window.innerWidth <= 768;


      setIsMobile(mobile);


      setControlsOpen(!mobile);


      setTabsOpen(!mobile);


    };


    updateIsMobile();


    if (typeof window !== "undefined") {


      window.addEventListener("resize", updateIsMobile);


    }


    return () => {


      if (typeof window !== "undefined") {


        window.removeEventListener("resize", updateIsMobile);


      }


    };


  }, []);


  const hasCompletedRound =
    view === "study" && cards.length > 0 && seenCardIds.size >= cards.length;


  const defectiveCards = cards.filter(


    (card) => (cardQualities[card.id] ?? null) !== 5


  );


  const hasDefectiveCards = defectiveCards.length > 0;


  const inDefectiveRound = isDefectiveRound && defectiveQueue.length > 0;


  const reshuffleDeck = useCallback(
    (deckId) => {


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


    },


    [activeDeckId]


  );



  useEffect(() => {


    if (!activeDeckId) return;


    reshuffleDeck(activeDeckId);


  }, [activeDeckId, reshuffleDeck]);




  useEffect(() => {


    const previousView = prevViewRef.current;


    if (previousView !== "study" && view === "study" && activeDeckId) {


      reshuffleDeck(activeDeckId);


    }


    prevViewRef.current = view;


  }, [view, activeDeckId, reshuffleDeck]);


  useEffect(() => {


    if (
      !currentIsListCard ||
      !currentCardId ||
      !Array.isArray(currentListItems)
    ) {


      setShuffledListItems([]);


      return;


    }


    setShuffledListItems(shuffle(currentListItems));


  }, [
    currentIsListCard,
    currentCardId,
    currentListItems,
    activeDeckId,
    view,
    currentIndex,
  ]);




  useEffect(() => {
    const availableIds = new Set(modeOptions.map((m) => m.id));
    if (!availableIds.has(mode) && modeOptions.length > 0) {
      setMode(modeOptions[0].id);
    }
  }, [modeOptions, mode]);
  const getAverageScore = (card) => {


    const attempts = card.totalAttempts ?? 0;


    const accum = card.totalScoreAccum ?? 0;


    if (attempts === 0) return 0;


    return accum / attempts;


  };























  useEffect(() => {


    setCurrentIndex((prev) => {


      if (studyCardsLength === 0) {


        return 0;


      }


      return Math.min(prev, studyCardsLength - 1);


    });


  }, [activeDeckId, studyCardsLength, isDefectiveRound]);





  // Elegir modo aleatorio adecuado para la tarjeta actual


  useEffect(() => {


    if (mode !== "random") {


      setCurrentRandomMode(null);


      return;


    }


    const card = currentCard;


    if (!card) return;




    const candidateIds = modeOptions
      .map((opt) => opt.id)
      .filter((id) => id !== "random")
      .filter((id) =>
        id === "choice" || id === "list-mixed" ? studyCardsLength >= 3 : true
      );

    const available =
      candidateIds.length > 0
        ? candidateIds
        : [currentIsListCard ? "list-written" : "mental"];

    const randomIndex = Math.floor(Math.random() * available.length);


    setCurrentRandomMode(available[randomIndex]);


  }, [mode, currentCard, modeOptions, studyCardsLength, currentIsListCard]);
  useEffect(() => {


    if (
      !currentIsListCard ||
      !currentCard ||
      !Array.isArray(currentCard.listItems) ||
      shuffledListItems.length === 0
    ) {


      setListSlotsInputs((prev) => (prev.length === 0 ? prev : []));


      return;


    }


    setListSlotsInputs(new Array(shuffledListItems.length).fill(""));


  }, [currentIsListCard, currentCard, shuffledListItems]);





  // Reset de estados cuando cambia tarjeta o modo efectivo


  useEffect(() => {


    const card = currentCard;





    setWrittenAnswer("");


    setShowOfficialBack(false);





    setShowCloze(false);


    setClozeChecked(false);


    setShowHint(false);


    setInitialsAnswer("");


    setChoiceOptions([]);


    setChoiceSelectedId(null);


    setChoiceAnswered(false);


    setHasGradedCurrent(false);


    lastAnswerRef.current = { cardId: null, text: "" };


    setAutoScore(null);


    setAutoScoreDetail(null);


    setAutoRecommendation(null);


    setReorderChunks([]);


    setReorderAnswer([]);


    setReorderUserOrder([]);


    setReorderChecked(false);


    setAnswerMood("neutral");

    setAnswerFeedback(null);





    setListWrittenAnswer("");


    setListSlotsInputs([]);


    setListSlotsChecked(false);


    setMixedOptions([]);


    setMixedSelected(new Set());


    setMixedChecked(false);


    setListFeedback(null);





    if (!card) {


      setClozeInputs([]);


      return;


    }





    const clozeTemplate = getClozeTemplateForCard(card);


    if (clozeTemplate) {


      const details = parseCloze(clozeTemplate);


      setClozeInputs(new Array(details.gaps.length).fill(""));


    } else {


      setClozeInputs([]);


    }





    if (effectiveMode === "choice" && view === "study") {


      if (studyCardsLength >= 3 && card) {


        const correctText = getCardBackText(card);


        if (!correctText) {


          setChoiceOptions([]);


        } else {


          const distractorPool = studyCards


            .filter((c) => c && c.id !== card.id)


            .map((c) => ({


              card: c,


              text: getCardBackText(c),


            }))


            .filter((entry) => !!entry.text);


          if (distractorPool.length >= 2) {


            const selectedDistractors = shuffle(distractorPool).slice(0, 2);


            const options = [


              { id: card.id, text: correctText, isCorrect: true },


              ...selectedDistractors.map((entry) => ({


                id: entry.card.id,


                text: entry.text,


                isCorrect: false,


              })),


            ];


            setChoiceOptions(shuffle(options));


          } else {


            setChoiceOptions([]);


          }


        }


      } else {


        setChoiceOptions([]);


      }


    }





    if (card && effectiveMode === "reorder") {


      const words = getCardBackText(card).split(/\s+/).filter(Boolean);


      const chunkSize = Math.max(3, Math.floor(words.length / 6) || 1);


      const chunks = [];


      for (let i = 0; i < words.length; i += chunkSize) {


        chunks.push(words.slice(i, i + chunkSize).join(" "));


      }


      const chunkObjects = chunks.map((text, index) => ({


        id: `reorder-${card.id}-${index}`,


        text,


      }));


      const shuffled = shuffle(chunkObjects);


      setReorderChunks(shuffled);


      setReorderAnswer(chunkObjects);


      setReorderUserOrder([]);


      setReorderChecked(false);


    }





    if (card && currentIsListCard && effectiveMode === "list-mixed") {


      setMixedOptions(buildMixedOptionsForCard(card, decks, shuffledListItems));


    }





    if (card && view === "study") {


      setSeenCardIds((prev) => {


        if (prev.has(card.id)) return prev;


        const next = new Set(prev);


        next.add(card.id);


        return next;


      });


    }


  }, [
    currentCardId,
    effectiveMode,
    view,
    currentIsListCard,
    shuffledListItems,
    isDefectiveRound,
  ]);





  useEffect(() => {


    if (view !== "study") {


      setSeenCardIds(new Set());


      setCardQualities({});


      setIsDefectiveRound(false);


      setDefectiveQueue([]);


      setDefectiveMessage("");


    }


  }, [view]);





  useEffect(() => {


    setSeenCardIds(new Set());


    setCardQualities({});


    setIsDefectiveRound(false);


    setDefectiveQueue([]);


    setDefectiveMessage("");


    setCurrentIndex(0);


  }, [activeDeckId]);





  useEffect(() => {


    setBinderPage(0);
    setBinderPreviewCard(null);


  }, [activeDeckId, view]);





  useEffect(() => {


    if (!showSuccessGRP) return;


    const timeout = setTimeout(() => {


      setShowSuccessGRP(false);


    }, 2000);


    return () => clearTimeout(timeout);


  }, [showSuccessGRP]);





  // Efecto para guardar estado en localStorage debounced
  useEffect(() => {
    if (typeof window === "undefined") return;

    const saveState = () => {
      try {
        const payload = {
          decks,
          activeDeckId,
          currentIndex,
          studiedToday,
          view,
          autoCloseCorrectionPopup,
        };
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      } catch (error) {
        console.error("Error saving progress:", error);
      }
    };

    const timeoutId = setTimeout(saveState, 1000);
    return () => clearTimeout(timeoutId);
  }, [decks, activeDeckId, currentIndex, studiedToday, view, autoCloseCorrectionPopup]);





  const dueCount = useMemo(() => {
    if (!Array.isArray(cards)) return 0;
    const today = new Date();
    return cards.filter((c) => new Date(c.nextReview) <= today).length;
  }, [cards]);





  const progressRatio = useMemo(() => {
    if (dueCount === 0) {
      return studiedToday > 0 ? 1 : 0;
    }
    return Math.min(studiedToday / dueCount, 1);
  }, [dueCount, studiedToday]);

  const binderWordSummary = useMemo(
    () =>
      binderPreviewCard
        ? summarizeWordStats(binderPreviewCard.wordStats)
        : { best: [], worst: [] },
    [binderPreviewCard]
  );

  const binderAverageScore = useMemo(
    () => (binderPreviewCard ? getAverageScore(binderPreviewCard) : 0),
    [binderPreviewCard]
  );





  const buttonClassStyles = `


    .study-btn:not(:disabled):hover {


      transform: translateY(-1px);


      box-shadow: 0 18px 32px rgba(37, 99, 235, 0.28);


      filter: brightness(1.02);


    }


    .study-btn:not(:disabled):active {


      transform: translateY(0);


      filter: brightness(0.97);


    }


    .study-btn:disabled {


      cursor: not-allowed;


      filter: grayscale(0.2);


    }


  `;





  const primaryButtonStyle = {


    ...buttonStyles.base,


    ...buttonStyles.primary,


  };





  const secondaryButtonStyle = {


    ...buttonStyles.base,


    ...buttonStyles.secondary,


  };





  const getButtonStyle = (variant = "secondary", disabled = false) => {


    const baseStyle =


      variant === "primary" ? primaryButtonStyle : secondaryButtonStyle;


    return disabled ? { ...baseStyle, ...disabledButtonStyle } : baseStyle;


  };





  const triggerSuccessGRP = (mode = null) => {


    setShowSuccessGRP(true);


    setLastSuccessMode(mode);


  };





  const handleGrade = (quality) => {


    if (!currentCard || hasGradedCurrent) return;


    setCardQualities((prev) => ({


      ...prev,


      [currentCard.id]: quality,


    }));


    if (quality === 5) {


      const celebrableModes = ["written", "cloze", "initials", "mental"];


      triggerSuccessGRP(


        celebrableModes.includes(effectiveMode) ? effectiveMode : null


      );


    }


    if (quality >= 4) {


      setAnswerMood("success");

      setAnswerFeedback("correct");


    } else if (quality <= 2) {


      setAnswerMood("failure");

      setAnswerFeedback("wrong");


    } else {


      setAnswerMood("partial");

      setAnswerFeedback(null);


    }





    const todayKey = new Date().toISOString().slice(0, 10);


    setDecks((prev) =>


      prev.map((deck) => {


        if (deck.id !== activeDeckId) return deck;


        const updatedCards = deck.cards.map((card, index) =>


          index === currentIndex


            ? (() => {


              const spacedCard = updateCardWithQuality(card, quality);

              const lastAnswer = lastAnswerRef.current;
              const shouldTrackWords =
                lastAnswer.cardId &&
                lastAnswer.cardId === card.id &&
                lastAnswer.text;
              const cardWithWordStats = shouldTrackWords
                ? updateWordStatsForCard(spacedCard, lastAnswer.text)
                : spacedCard;


              const autoScoreForCard =


                autoScore != null &&


                  currentCard &&


                  card.id === currentCard.id


                  ? autoScore


                  : null;


              const scoreNum =


                autoScoreForCard != null


                  ? autoScoreForCard


                  : quality === 5


                    ? 100


                    : quality === 3


                      ? 60


                      : 20;


              const attempts = card.totalAttempts ?? 0;


              const accum = card.totalScoreAccum ?? 0;


              const best = card.bestScore ?? 0;


              const perfectDays = card.perfectDays ?? [];


              const newAttempts = attempts + 1;


              const newAccum = accum + scoreNum;


              const newBest = Math.max(best, scoreNum);


              let updatedPerfectDays = perfectDays;


              if (scoreNum >= 95 && !perfectDays.includes(todayKey)) {


                updatedPerfectDays = [...perfectDays, todayKey];


              }


              let colorProgress = card.colorProgress ?? 0;


              let colorProgressToday = card.colorProgressToday ?? 0;


              let colorProgressDate = card.colorProgressDate ?? null;


              if (colorProgressDate !== todayKey) {


                colorProgressToday = 0;


                colorProgressDate = todayKey;


              }


              const contribution = getColorContributionForMode(effectiveMode);


              const remainingToday = Math.max(


                0,


                COLOR_PROGRESS_DAILY_MAX - colorProgressToday


              );


              const appliedContribution = Math.min(


                remainingToday,


                contribution


              );


              colorProgress = Math.min(


                100,


                colorProgress + appliedContribution


              );


              colorProgressToday += appliedContribution;





              return {


                ...cardWithWordStats,


                totalAttempts: newAttempts,


                totalScoreAccum: newAccum,


                bestScore: newBest,


                perfectDays: updatedPerfectDays,


                colorProgress,


                colorProgressToday,


                colorProgressDate,


              };


            })()


            : card


        );


        return { ...deck, cards: updatedCards };


      })


    );


    setStudiedToday((prev) => prev + 1);


    setHasGradedCurrent(true);


  };





  const goToNextCard = () => {

    console.log("[CARD DEBUG] goToNextCard called", {
      currentIndex,
      studyCardsLength,
    });

    if (studyCardsLength === 0) return;


    setCurrentIndex((prev) => {


      if (studyCardsLength === 1) return 0;


      let next = prev;


      while (next === prev) {


        next = Math.floor(Math.random() * studyCardsLength);


      }


      return next;


    });


  };


  useEffect(() => {


    if (!inDefectiveRound) return;


    const remaining = defectiveQueue.filter(


      (card) => (cardQualities[card.id] ?? null) !== 5


    );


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


  }, [cardQualities, defectiveQueue, inDefectiveRound]);





  const handleRepeatDefective = () => {


    if (!hasDefectiveCards) {


      setDefectiveMessage(


        "No hay cartas defectuosas que repetir. ¡Todas están \"La clavé\"!"


      );


      setIsDefectiveRound(false);


      setDefectiveQueue([]);


      return;


    }


    setDefectiveQueue(defectiveCards);


    setIsDefectiveRound(true);


    setCurrentIndex(0);


    setDefectiveMessage("");


  };



  const openBinderPreview = (card) => {
    setBinderPreviewCard(card || null);
  };

  const closeBinderPreview = () => {
    setBinderPreviewCard(null);
  };

  const handleSelectBinderDeck = (deckId) => {
    if (!deckId || deckId === activeDeckId) return;
    setActiveDeckId(deckId);
    setBinderPage(0);
    setBinderPreviewCard(null);
  };

  const handleCreateDeckFromBinder = () => {
    const name = (binderDeckName || "").trim();
    const isList = !!binderDeckIsList;
    if (!name) {
      setBinderDeckError("El nombre del mazo es obligatorio.");
      setBinderDeckMessage("");
      return;
    }
    const newDeckId = `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now()}`;
    const newDeck = {
      id: newDeckId,
      name,
      kind: isList ? "list" : "normal",
      cards: [],
    };
    setDecks((prev) => [...prev, newDeck]);
    setActiveDeckId(newDeckId);
    setBinderDeckError("");
    setBinderDeckMessage("Mazo creado correctamente.");
    setBinderDeckName("");
    setBinderDeckIsList(false);
    setShowBinderCreateDeck(false);
  };

  const stopBinderRecording = () => {
    try {
      if (mediaRecorder) {
        mediaRecorder.stop();
        mediaRecorder.stream?.getTracks?.().forEach((t) => t.stop());
      }
    } catch (err) {
      console.error("Error deteniendo grabacion de CartaDato:", err);
    }
    setMediaRecorder(null);
    setIsRecording(false);
  };

  const resetBinderAudioState = () => {
    stopBinderRecording();
    if (previewAudioUrl) {
      URL.revokeObjectURL(previewAudioUrl);
    }
    setPreviewAudioUrl(null);
    setPendingAudioBlob(null);
    setPendingAudioFile(null);
    recorderChunksRef.current = [];
  };

  const resetBinderImagesState = () => {
    if (imagePreviews.length > 0) {
      imagePreviews.forEach((url) => URL.revokeObjectURL(url));
    }
    setImagePreviews([]);
    setPendingImages([]);
  };

  const handleOpenCreateCardForDeck = (deckId) => {
    const deck = decks.find((d) => d.id === deckId) || activeDeck;
    setBinderCardDeckId(deckId);
    setBinderCardFront("");
    setBinderCardBack("");
    setBinderCardNote("");
    setBinderCardType(deck?.kind === "list" ? "list" : "written");
    setBinderCardError("");
    resetBinderAudioState();
    resetBinderImagesState();
    setShowBinderCreateCard(true);
  };

  const closeBinderCreateCardModal = () => {
    resetBinderAudioState();
    resetBinderImagesState();
    setShowBinderCreateCard(false);
  };

  const handleToggleNewCardRecording = async () => {
    if (isRecording) {
      stopBinderRecording();
      return;
    }

    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      console.error("MediaDevices no disponible para grabar audio.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      recorderChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e?.data && e.data.size > 0) {
          recorderChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(recorderChunksRef.current, { type: "audio/webm" });
        setPendingAudioBlob(blob);
        const url = URL.createObjectURL(blob);
        setPreviewAudioUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
      };

      recorder.start();
      setMediaRecorder(recorder);
      setIsRecording(true);
    } catch (err) {
      console.error("Error al iniciar grabacion de CartaDato:", err);
      setIsRecording(false);
      setMediaRecorder(null);
    }
  };

  const handleClearNewCardAudio = () => {
    stopBinderRecording();
    if (previewAudioUrl) {
      URL.revokeObjectURL(previewAudioUrl);
    }
    setPreviewAudioUrl(null);
    setPendingAudioBlob(null);
    setPendingAudioFile(null);
    recorderChunksRef.current = [];
  };

  const handleSelectAudioFile = (event) => {
    const file = event?.target?.files?.[0];
    if (!file) {
      setPendingAudioFile(null);
      return;
    }
    setPendingAudioFile(file);
    setPendingAudioBlob(null);
  };

  const handleSelectImages = (event) => {
    const files = Array.from(event?.target?.files || []);
    if (imagePreviews.length > 0) {
      imagePreviews.forEach((url) => URL.revokeObjectURL(url));
    }
    setPendingImages(files);
    const previews = files.map((file) => URL.createObjectURL(file));
    setImagePreviews(previews);
  };

  const handleCreateCardFromBinder = async () => {
    const selectedDeckId = binderCardDeckId || activeDeckId;
    const targetDeck = decks.find((d) => d.id === selectedDeckId);
    if (!targetDeck) {
      setBinderCardError("Debes elegir un mazo válido.");
      return;
    }
    const front = (binderCardFront || "").trim();
    const rawBack = (binderCardBack || "").trim();
    const providedNote = (binderCardNote || "").trim();
    if (!front || !rawBack) {
      setBinderCardError("Pregunta y respuesta son obligatorias.");
      return;
    }

    const { main: backWithoutNote, note: inlineNote } = splitNoteFromText(rawBack);
    const finalNote = providedNote || inlineNote || "";
    const isListType = binderCardType === "list";
    const isDataType = binderCardType === "data";

    let backText = backWithoutNote;
    let keywords = [];
    let listItems = [];

    if (isListType) {
      listItems = backWithoutNote
        .split("/")
        .map((s) => s.trim())
        .filter(Boolean);
      backText = listItems.join(" / ");
      if (listItems.length === 0) {
        setBinderCardError("Ingresa al menos un ítem separado por / para un mazo de listas.");
        return;
      }
    } else if (isDataType) {
      backText = backWithoutNote;
      keywords = [];
    } else {
      const { cleanDefinition, keywords: extracted } = extractKeywordsFromDefinition(backWithoutNote);
      backText = cleanDefinition;
      keywords = extracted;
    }

    const newCard = isDataType
      ? {
        ...createEmptyCard({
          front,
          backText: "",
          note: finalNote,
          isList: false,
          listItems: [],
          keywords: [],
        }),
        type: "cartadato",
        dataContent: backText,
        back: "",
        listItems: [],
        keywords: [],
      }
      : createEmptyCard({
        front,
        backText,
        note: finalNote,
        isList: isListType,
        listItems,
        keywords,
      });

    setDecks((prev) =>
      prev.map((deck) =>
        deck.id === targetDeck.id ? { ...deck, cards: [newCard, ...(deck.cards || [])] } : deck
      )
    );
    setBinderCardError("");
    setShowBinderCreateCard(false);
    setBinderPreviewCard(newCard);

    if (newCard.type === "cartadato" && window.cartadatoAudio?.saveAudioForCard) {
      try {
        let audioSource = null;
        if (pendingAudioFile) {
          audioSource = await pendingAudioFile.arrayBuffer();
        } else if (pendingAudioBlob) {
          audioSource = await pendingAudioBlob.arrayBuffer();
        }
        if (audioSource) {
          await window.cartadatoAudio.saveAudioForCard(newCard.id, audioSource);
        }
      } catch (err) {
        console.error("Error guardando audio de CartaDato:", err);
      }
    }

    if (
      newCard.type === "cartadato" &&
      pendingImages.length > 0 &&
      window.cartadatoMedia?.saveImageForCard
    ) {
      for (const file of pendingImages) {
        try {
          const buf = await file.arrayBuffer();
          await window.cartadatoMedia.saveImageForCard(newCard.id, file.name, buf);
        } catch (err) {
          console.error("Error guardando imagen de CartaDato:", err);
        }
      }
    }

    resetBinderAudioState();
    resetBinderImagesState();
  };

  const handleBinderEditSave = (cardId, payload) => {
    if (!cardId) return;

    const deckWithCard = decks.find(
      (deck) => Array.isArray(deck.cards) && deck.cards.some((item) => item.id === cardId)
    );

    if (!deckWithCard) return;
    const cardToUpdate = deckWithCard.cards.find((item) => item && item.id === cardId) || null;

    const trimmedFront = (payload?.front || "").trim();
    const rawBackInput = (payload?.backText || "").trim();
    const providedNote = (payload?.note || "").trim();
    const updatedCoverImage = payload?.coverImage || "";

    if (!trimmedFront || !rawBackInput) {
      return;
    }

    const { main: backWithoutNote, note: inlineNote } = splitNoteFromText(rawBackInput);
    const finalNote = providedNote || inlineNote || "";

    const requestedType =
      payload?.type === "list"
        ? "list"
        : payload?.type === "data"
          ? "data"
          : payload?.type === "written"
            ? "written"
            : isListCard(cardToUpdate)
              ? "list"
              : "written";
    const willBeList = requestedType === "list";
    const willBeData = requestedType === "data";
    let updatedBack = backWithoutNote;
    let updatedKeywords = [];
    let updatedListItems = [];

    if (willBeList) {
      updatedListItems = backWithoutNote
        .split("/")
        .map((item) => item.trim())
        .filter(Boolean);
      updatedBack = updatedListItems.join(" / ");
    } else if (willBeData) {
      updatedBack = "";
      updatedKeywords = [];
      updatedListItems = [];
    } else {
      const { cleanDefinition, keywords } = extractKeywordsFromDefinition(backWithoutNote);
      updatedBack = cleanDefinition;
      updatedKeywords = keywords;
    }

    setDecks((prevDecks) =>
      prevDecks.map((deck) => {
        if (deck.id !== deckWithCard.id) return deck;

        const updatedCards = deck.cards.map((card) =>
          card.id === cardId
            ? willBeData
              ? {
                ...card,
                type: "cartadato",
                front: trimmedFront || card.front,
                dataContent: backWithoutNote,
                back: "",
                note: finalNote,
                coverImage: updatedCoverImage,
                keywords: [],
                listItems: [],
              }
              : {
                ...card,
                front: trimmedFront || card.front,
                back: updatedBack,
                note: finalNote,
                coverImage: updatedCoverImage,
                keywords: willBeList ? [] : updatedKeywords,
                listItems: willBeList ? updatedListItems : [],
              }
            : card
        );

        return { ...deck, cards: updatedCards };
      })
    );

    setBinderPreviewCard((prev) => {
      if (!prev || prev.id !== cardId) return prev;
      const nextPreview = {
        ...prev,
        front: trimmedFront || prev.front,
        back: updatedBack,
        note: finalNote,
        coverImage: updatedCoverImage,
        keywords: willBeList ? [] : updatedKeywords,
        listItems: willBeList ? updatedListItems : [],
      };

      return nextPreview;
    });
  };



  const handleBulkImport = () => {


    const activeBulkDeck = decks.find((deck) => deck.id === bulkTargetDeckId);


    if (!activeBulkDeck) {


      setBulkError("Debes seleccionar un mazo de destino válido.");


      setBulkMessage("");


      return;


    }





    const trimmed = bulkQuestionsText.trim();


    if (!trimmed) {


      setBulkError(


        "Debes pegar al menos una linea con el formato Pregunta / Respuesta o Concepto: item1 / item2 / item3."


      );


      setBulkMessage("");


      return;


    }




    const { cards: newCards, ignoredCount } = parseBulkMixedQuestions(trimmed);




    if (!newCards || newCards.length === 0) {


      setBulkError(


        "No se pudo importar ninguna tarjeta. Revisa el formato (usa '/' para separar pregunta y respuesta o ':' + '/' para listas)."


      );


      setBulkMessage("");


      return;


    }





    setDecks((prev) =>


      prev.map((deck) => {


        if (deck.id !== bulkTargetDeckId) return deck;


        const existingCards = Array.isArray(deck.cards) ? deck.cards : [];


        const updatedCards =


          bulkMergeMode === "replace"


            ? newCards


            : [...existingCards, ...newCards];


        const shuffledCards = shuffle(updatedCards);


        return {


          ...deck,


          cards: shuffledCards,


        };


      })


    );





    if (bulkTargetDeckId === activeDeckId) {


      setCurrentIndex(0);


    }





    setBulkQuestionsText("");


    setBulkError("");


    setBulkMessage(


      `Se importaron ${newCards.length} tarjetas correctamente.` +


      (ignoredCount > 0


        ? ` Se ignoraron ${ignoredCount} línea(s) por no cumplir el formato.`


        : "")


    );


    if (bulkMergeMode === "replace") {


      setBulkMessage((prevMsg) =>


        prevMsg + " El mazo seleccionado fue sobrescrito con estas tarjetas."


      );


    }


  };





  const handleCreateDeck = () => {


    const trimmedName = newDeckName.trim();





    if (!trimmedName) {


      setDeckError("Debes ingresar un nombre para el mazo.");


      setDeckMessage("");


      return;


    }





    const exists = decks.some(


      (deck) => deck.name.toLowerCase() === trimmedName.toLowerCase()


    );


    if (exists) {


      setDeckError("Ya existe un mazo con ese nombre.");


      setDeckMessage("");


      return;


    }





    const slug = trimmedName


      .toLowerCase()


      .normalize("NFD")


      .replace(/[\u0300-\u036f]/g, "")


      .replace(/[^a-z0-9]+/g, "-")


      .replace(/^-+|-+$/g, "");


    const newId = `deck-${slug || "sin-nombre"}-${Date.now()}`;





    const newDeck = {


      id: newId,


      name: trimmedName,


      kind: newDeckIsList ? "list" : "normal",


      cards: [],


    };





    setDecks((prev) => [...prev, newDeck]);


    setActiveDeckId(newId);


    setBulkTargetDeckId(newId);


    setCurrentIndex(0);





    setNewDeckName("");


    setNewDeckIsList(false);


    setDeckError("");


    setDeckMessage(`Mazo "${trimmedName}" creado correctamente.`);


  };

  const handleCreateSubdeck = useCallback(
    (deckId, name, color) => {
      const targetId = deckId || activeDeckId;
      const cleanName = (name || "").trim();
      if (!targetId || !cleanName) return;
      const pickColor = (subdecks = []) =>
        color ||
        SUBDECK_COLORS[(subdecks.length || 0) % SUBDECK_COLORS.length] ||
        SUBDECK_COLORS[0];

      const newId =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `subdeck-${Date.now()}`;

      setDecks((prev) =>
        prev.map((deck) => {
          if (deck.id !== targetId) return deck;
          const subdecks = Array.isArray(deck.subdecks) ? deck.subdecks : [];
          return {
            ...deck,
            subdecks: [...subdecks, { id: newId, name: cleanName, color: pickColor(subdecks) }],
          };
        })
      );
    },
    [activeDeckId]
  );

  const handleToggleCardSubdeck = useCallback(
    (cardId, subdeckId) => {
      if (!activeDeckId || !cardId || !subdeckId) return;
      setDecks((prev) =>
        prev.map((deck) => {
          if (deck.id !== activeDeckId) return deck;
          const cards = Array.isArray(deck.cards) ? deck.cards : [];
          const updatedCards = cards.map((card) =>
            card && card.id === cardId
              ? { ...card, subdeckId: card.subdeckId === subdeckId ? null : subdeckId }
              : card
          );
          return { ...deck, cards: updatedCards };
        })
      );
    },
    [activeDeckId]
  );

  // Etiquetado masivo desde el binder
  const handleBulkLabelCards = useCallback(
    (deckId, cardIds, labelType) => {
      const targetDeckId = deckId || activeDeckId;
      if (!targetDeckId || !labelType || !Array.isArray(cardIds) || cardIds.length === 0) return;
      setDecks((prev) =>
        prev.map((deck) => {
          if (deck.id !== targetDeckId) return deck;
          const cards = Array.isArray(deck.cards) ? deck.cards : [];
          const updatedCards = cards.map((card) =>
            cardIds.includes(card?.id) ? { ...card, labelType } : card
          );
          return { ...deck, cards: updatedCards };
        })
      );
    },
    [activeDeckId]
  );





  const handleDeleteDeck = useCallback(() => {
    const targetId = bulkTargetDeckId || activeDeckId;
    const deckToDelete = decks.find((deck) => deck.id === targetId);


    if (!deckToDelete) {


      setDeckError("Selecciona un mazo válido para eliminar.");


      setDeckMessage("");


      return;


    }


    if (decks.length <= 1) {


      setDeckError(


        "Debe existir al menos un mazo. Crea otro antes de borrar este."


      );


      setDeckMessage("");


      return;


    }


    const confirmed =


      typeof window === "undefined"


        ? true


        : window.confirm(


          `¿Seguro que deseas eliminar el mazo "${deckToDelete.name}" y todas sus tarjetas?`


        );


    if (!confirmed) return;





    const remainingDecks = decks.filter((deck) => deck.id !== deckToDelete.id);


    const fallbackDeckId = remainingDecks[0]?.id || "";





    setDecks(remainingDecks);


    setActiveDeckId((prev) =>


      prev === deckToDelete.id ? fallbackDeckId : prev


    );


    setBulkTargetDeckId((prev) =>


      prev === deckToDelete.id ? fallbackDeckId : prev


    );


    if (activeDeckId === deckToDelete.id) {


      setCurrentIndex(0);


    }





    setDeckError("");


    setDeckMessage(`Mazo "${deckToDelete.name}" eliminado correctamente.`);


  }, [activeDeckId, bulkTargetDeckId, decks]);

  const handleDeleteSubdeck = useCallback(
    (deckId, subdeckId) => {
      if (!deckId || !subdeckId) return;
      setDecks((prev) =>
        prev.map((deck) => {
          if (deck.id !== deckId) return deck;
          const subdecks = Array.isArray(deck.subdecks) ? deck.subdecks : [];
          const filteredSubdecks = subdecks.filter((sd) => sd.id !== subdeckId);
          const cards = Array.isArray(deck.cards) ? deck.cards : [];
          const cleanedCards = cards.map((card) =>
            card && card.subdeckId === subdeckId ? { ...card, subdeckId: null } : card
          );
          return { ...deck, subdecks: filteredSubdecks, cards: cleanedCards };
        })
      );
    },
    []
  );

  // DRAG: mover carta entre mazos sin alterar datos de la carta
  const handleMoveCardToDeck = useCallback(
    (cardId, sourceDeckId, targetDeckId) => {
      if (!cardId || !sourceDeckId || !targetDeckId || sourceDeckId === targetDeckId) return;
      setDecks((prev) => {
        const sourceDeck = prev.find((d) => d.id === sourceDeckId);
        const targetDeck = prev.find((d) => d.id === targetDeckId);
        if (!sourceDeck || !targetDeck) return prev;
        const card = (sourceDeck.cards || []).find((c) => c && c.id === cardId);
        if (!card) return prev;
        return prev.map((deck) => {
          if (deck.id === sourceDeckId) {
            return { ...deck, cards: (deck.cards || []).filter((c) => c && c.id !== cardId) };
          }
          if (deck.id === targetDeckId) {
            return { ...deck, cards: [...(deck.cards || []), card] };
          }
          return deck;
        });
      });
      setDraggedCardId(null);
      setDraggedFromDeckId(null);
    },
    []
  );

  // DRAG: fusionar dos mazos al soltar un fuelle sobre otro
  const handleMergeDecks = useCallback(
    (sourceDeckId, targetDeckId) => {
      if (!sourceDeckId || !targetDeckId || sourceDeckId === targetDeckId) return;
      setDecks((prev) => {
        const sourceDeck = prev.find((d) => d.id === sourceDeckId);
        const targetDeck = prev.find((d) => d.id === targetDeckId);
        if (!sourceDeck || !targetDeck) return prev;
        const mergedCards = [...(targetDeck.cards || []), ...(sourceDeck.cards || [])];
        // Nota: si en el futuro se quisieran fusionar estadísticas/metadata del mazo,
        // este es el lugar para sumarlas o combinar estructuras similares.
        const mergedSubdecks = Array.from(
          new Map(
            ([...(targetDeck.subdecks || []), ...(sourceDeck.subdecks || [])] || []).map((sd) => [
              sd?.id,
              sd,
            ])
          ).values()
        );
        const nextDecks = prev
          .filter((d) => d.id !== sourceDeckId)
          .map((d) => (d.id === targetDeckId ? { ...d, cards: mergedCards, subdecks: mergedSubdecks } : d));
        return nextDecks;
      });
      // Ajustar mazo activo si se fusionó sobre otro
      setActiveDeckId((prev) => (prev === sourceDeckId ? targetDeckId : prev));
    },
    []
  );

  // TRASH: eliminar carta desde binder (arrastre al basurero)
  const handleDeleteCardFromDeck = useCallback((cardId, deckId) => {
    if (!cardId || !deckId) return;
    setDecks((prev) =>
      prev.map((deck) =>
        deck.id === deckId
          ? { ...deck, cards: (deck.cards || []).filter((c) => c && c.id !== cardId) }
          : deck
      )
    );
    setDraggedCardId(null);
    setDraggedFromDeckId(null);
  }, []);





  const handleWrittenCheck = () => {


    if (!currentCard) return;

    const trimmedAnswer = (writtenAnswer || "").trim();
    rememberUserAnswerForStats(currentCard, trimmedAnswer);


    if (!trimmedAnswer) {


      setAnswerMood("neutral");


      setAutoScore(null);


      setAutoScoreDetail(null);


      setAutoRecommendation(null);


      return;


    }


    const result = computeAnswerSimilarity(


      getCardBackText(currentCard),


      trimmedAnswer.length > 0 ? trimmedAnswer : ""


    );


    const BASE_WEIGHT = 0.3;


    const KEYWORD_WEIGHT = 0.7;


    let finalScore = result.score;


    let finalDetail = { ...result };


    if (


      !currentIsListCard &&


      Array.isArray(currentCard.keywords) &&


      currentCard.keywords.length > 0


    ) {


      const keywordScoreRatio = computeKeywordScore(


        trimmedAnswer,


        currentCard.keywords


      );


      if (keywordScoreRatio != null) {


        const keywordScore = Math.round(keywordScoreRatio * 100);


        const combinedScore = Math.round(


          KEYWORD_WEIGHT * keywordScore + BASE_WEIGHT * result.score


        );


        finalScore = combinedScore;


        finalDetail = {


          ...result,


          baseScore: result.score,


          keywordScore,


          keywordScoreRatio,


          combinedScore,


        };


      }


    }


    const recommendation = mapScoreToRecommendation(finalScore);


    const feedback = {
      score: finalScore,
      keywordStats:
        finalDetail && currentCard?.keywords?.length > 0
          ? {
            found: Math.round(
              (finalDetail.keywordScoreRatio || 0) *
              currentCard.keywords.length
            ),
            total: currentCard.keywords.length,
          }
          : null,
      recommendation,
    };


    setAutoScore(finalScore);


    setAutoScoreDetail(finalDetail);


    setAutoRecommendation(recommendation);
    openCorrection({
      correctAnswer: getCardBackText(currentCard),
      userAnswer: trimmedAnswer,
      note: currentCard?.note || "",
      keywords: currentCard?.keywords || [],
      feedbackDetails: feedback,
    });


  };

  const handlePopupGrade = (qualityId) => {
    let quality = 1;
    if (qualityId === "success") quality = 5;
    else if (qualityId === "partial") quality = 3;

    handleGrade(quality);
    setPopupSelectedGrade(qualityId);
  };

  const handlePopupNext = () => {
    setShowCorrectionPopup(false);
    setPopupSelectedGrade(null);
    setWrittenAnswer("");
    setPopupNote("");
    setPopupCorrectAnswer("");
    setPopupUserAnswer("");
    setPopupKeywords([]);
    setPopupFeedbackDetails(null);
    goToNextCard();
  };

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


    </div>


  );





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





  let modeContent = null;
  let checkHandlerForCard = null;





  if (currentCard) {


    const rawListItems = Array.isArray(currentCard.listItems)


      ? currentCard.listItems


      : [];


    const listItems =


      shuffledListItems.length > 0 ? shuffledListItems : rawListItems;





    if (currentIsListCard) {


      if (listItems.length === 0) {


        modeContent = (


          <div>


            <div style={questionBoxStyle}>


              <div style={layoutStyles.questionText}>{currentCard.front}</div>


              <p
                style={{
                  marginTop: "0.3rem",
                  color: colors.muted,
                  fontSize: "0.9rem",
                  lineHeight: 1.3,
                  textAlign: "center",
                }}
              ></p>


            </div>


          </div>


        );


      } else if (effectiveMode === "list-written") {


        const expectedItems = listItems;


        const handleCheckListWritten = () => {


          const raw = listWrittenAnswer || "";


          const parts = raw


            .split(/\n|\/+/)


            .map((s) => s.trim())


            .filter(Boolean);


          rememberUserAnswerForStats(currentCard, parts.join(" | "));

          const result = compareListResponses(parts, expectedItems);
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


        modeContent = (


          <div>


            <div style={questionBoxStyle}>


              <div style={layoutStyles.questionText}>{currentCard.front}</div>


              <p style={layoutStyles.helperText}>


                Escribe todos los elementos de la lista. Puedes separarlos por saltos de línea o con "/".


              </p>


            </div>


            <textarea


              value={listWrittenAnswer}


              onChange={(e) => setListWrittenAnswer(e.target.value)}


              rows={5}


              style={{ ...textAreaStyle, minHeight: "160px" }}


              placeholder={"Ejemplo:\nOcupación\nTradición\nPrescripción\nAccesión\nLey"}


            />


            <div


              style={{


                marginTop: "0.75rem",


                display: "flex",


                gap: "0.5rem",


                flexWrap: "wrap",


              }}


            >


              <button


                className="study-btn primary"


                style={getButtonStyle("primary")}


                onClick={handleCheckListWritten}


              >


                Corregir lista


              </button>


              <button


                className="study-btn secondary"


                style={getButtonStyle("secondary")}


                onClick={() => setShowOfficialBack(true)}


              >


                Ver lista oficial


              </button>


            </div>





            {showOfficialBack && (


              <div style={{ ...feedbackCardStyle, marginTop: "1rem" }}>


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


              <div style={{ ...feedbackCardStyle, marginTop: "1rem" }}>


                <h4 style={{ marginTop: 0 }}>Resultados</h4>


                <p>


                  Aciertos: <strong>{listFeedback.correctCount}</strong> de{" "}


                  <strong>{listFeedback.totalExpected}</strong> (


                  <strong>{listFeedback.scorePercent}%</strong>)


                  {typeof listFeedback.globalScore === "number" && (


                    <>


                      {" · "}Similitud global:{" "}


                      <strong>{listFeedback.globalScore}%</strong>


                    </>


                  )}


                </p>


                {listFeedback.missing.length > 0 && (


                  <p>


                    <strong>Te faltó mencionar:</strong>{" "}


                    {listFeedback.missing.join(" · ")}


                  </p>


                )}


                {listFeedback.extra.length > 0 && (


                  <p>


                    <strong>Elementos que no corresponden:</strong>{" "}


                    {listFeedback.extra.join(" · ")}


                  </p>


                )}


                {Array.isArray(listFeedback.matches) &&
                  listFeedback.matches.length > 0 && (
                    <div style={{ marginTop: "0.5rem" }}>
                      <h5 style={{ margin: "0 0 0.35rem 0" }}>
                        Detalle de similitud
                      </h5>
                      <ul style={{ paddingLeft: "1.1rem", margin: 0, lineHeight: 1.5 }}>
                        {listFeedback.matches.map((match, idx) => (
                          <li key={idx}>
                            <strong>{match.user || "(vacío)"}</strong>
                            {" → "}
                            {match.official || "Sin coincidencia"}{" "}
                            <span style={{ color: colors.muted }}>
                              (Similitud: {Math.round(match.score)}%
                              {match.correct ? " · aceptable" : " · bajo"})
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}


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


          const userEntries = listSlotsInputs
            .map((text) => text || "")
            .filter((text) => text.trim().length > 0);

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


        modeContent = (


          <div>


            <div style={questionBoxStyle}>


              <div style={layoutStyles.questionText}>{currentCard.front}</div>


              <p style={layoutStyles.helperText}>


                Completa cada casilla con los elementos correctos. El orden no importa; la aplicación se encarga de emparejar tus respuestas con la lista oficial.


              </p>


            </div>


            <div style={{ marginBottom: "0.75rem" }}>


              {expectedItems.map((item, index) => {


                const userValue = listSlotsInputs[index] || "";


                let slotStyle = { ...textInputStyle, marginBottom: "0.4rem" };


                if (listSlotsChecked) {


                  const matchInfo = listFeedback?.matches?.find(
                    (m) => m.userIndex === index
                  );
                  const score = matchInfo?.score ?? 0;
                  const isAcceptable = matchInfo?.correct;
                  const isAlmost = !isAcceptable && score >= 40;
                  const hasUser = userValue.trim().length > 0;


                  if (hasUser) {
                    slotStyle = {
                      ...slotStyle,
                      borderColor: isAcceptable
                        ? "#16a34a"
                        : isAlmost
                          ? "#f59e0b"
                          : "#dc2626",
                      backgroundColor: isAcceptable
                        ? "#ecfdf3"
                        : isAlmost
                          ? "#fffbeb"
                          : "#fef2f2",
                    };
                  }


                }


                return (


                  <div key={index} style={{ marginBottom: "0.35rem" }}>


                    <label


                      style={{


                        fontSize: "0.85rem",


                        color: colors.muted,


                        display: "block",


                        marginBottom: "0.15rem",


                      }}


                    >


                      Elemento {index + 1}


                    </label>


                    <input


                      type="text"


                      value={userValue}


                      onChange={(e) => handleChangeSlot(index, e.target.value)}


                      style={slotStyle}


                      placeholder="Escribe aquí..."


                    />


                  </div>


                );


              })}


            </div>


            <div


              style={{


                marginTop: "0.75rem",


                display: "flex",


                gap: "0.5rem",


                flexWrap: "wrap",


              }}


            >


              <button


                className="study-btn primary"


                style={getButtonStyle("primary")}


                onClick={handleCheckSlots}


              >


                Corregir casillas


              </button>


              <button


                className="study-btn secondary"


                style={getButtonStyle("secondary")}


                onClick={() => setShowOfficialBack(true)}


              >


                Ver lista oficial


              </button>


            </div>





            {showOfficialBack && (


              <div style={{ ...feedbackCardStyle, marginTop: "1rem" }}>


                <h4 style={{ marginTop: 0 }}>Lista oficial</h4>


                <ul style={{ paddingLeft: "1.1rem", margin: 0 }}>


                  {expectedItems.map((item, officialIndex) => {
                    const match = listFeedback?.matches?.find(
                      (m) => m.officialIndex === officialIndex
                    );
                    const userText = match?.user || "";
                    return (
                      <li key={officialIndex}>
                        {highlightMatches(item, userText)}
                      </li>
                    );
                  })}


                </ul>


              </div>


            )}





            {listFeedback && (


              <div style={{ ...feedbackCardStyle, marginTop: "1rem" }}>


                <h4 style={{ marginTop: 0 }}>Resultados</h4>


                <p>


                  Aciertos: <strong>{listFeedback.correctCount}</strong> de{" "}


                  <strong>{listFeedback.totalExpected}</strong> (


                  <strong>{listFeedback.scorePercent}%</strong>)


                  {typeof listFeedback.globalScore === "number" && (


                    <>


                      {" · "}Similitud global:{" "}


                      <strong>{listFeedback.globalScore}%</strong>


                    </>


                  )}


                </p>


                {listFeedback.missing.length > 0 && (


                  <p>


                    <strong>Elementos correctos no ingresados o mal escritos:</strong>{" "}


                    {listFeedback.missing.join(" · ")}


                  </p>


                )}


                {listFeedback.extra.length > 0 && (


                  <p>


                    <strong>Respuestas incorrectas o sobrantes:</strong>{" "}


                    {listFeedback.extra.join(" · ")}


                  </p>


                )}


                {Array.isArray(listFeedback.matches) &&
                  listFeedback.matches.length > 0 && (
                    <div style={{ marginTop: "0.5rem" }}>
                      <h5 style={{ margin: "0 0 0.35rem 0" }}>
                        Detalle de similitud
                      </h5>
                      <ul style={{ paddingLeft: "1.1rem", margin: 0, lineHeight: 1.5 }}>
                        {listFeedback.matches.map((match, idx) => (
                          <li key={idx}>
                            <strong>{match.user || "(vacío)"}</strong>
                            {" → "}
                            {match.official || "Sin coincidencia"}{" "}
                            <span style={{ color: colors.muted }}>
                              (Similitud: {Math.round(match.score ?? 0)}%
                              {match.correct
                                ? " · aceptable"
                                : match.score >= 40
                                  ? " · casi"
                                  : " · bajo"})
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}


                {renderEvaluationButtonsStandard()}


              </div>


            )}


          </div>


        );


      } else if (effectiveMode === "list-mixed") {


        const expectedItems = listItems;


        const optionsToShow =


          mixedOptions.length > 0 ? mixedOptions : expectedItems;


        const normalizedExpectedSet = new Set(


          expectedItems.map((item) => normalizeListItem(item)).filter(Boolean)


        );


        const toggleOption = (option) => {


          setMixedSelected((prev) => {


            const next = new Set(prev);


            if (next.has(option)) {


              next.delete(option);


            } else {


              next.add(option);


            }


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


        modeContent = (


          <div>


            <div style={questionBoxStyle}>


              <div style={layoutStyles.questionText}>{currentCard.front}</div>


              <p style={layoutStyles.helperText}>


                Selecciona todos los elementos que realmente pertenecen a esta lista y luego presiona "Verificar selección".


              </p>


            </div>


            <div
              style={{
                marginBottom: "0.75rem",
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))",
                gap: "0.6rem",
              }}
            >


              {optionsToShow.length === 0 ? (


                <p style={{ color: colors.muted }}>


                  No hay opciones disponibles para esta lista.


                </p>


              ) : (


                optionsToShow.map((option, idx) => {


                  const isSelected = mixedSelected.has(option);


                  const normOption = normalizeListItem(option);


                  const isActuallyCorrect = normalizedExpectedSet.has(normOption);


                  let rowStyle = {


                    padding: "0.6rem 0.7rem",


                    borderRadius: "10px",


                    border: `1px solid ${colors.border}`,


                    backgroundColor: "#fff",


                    display: "flex",


                    alignItems: "center",


                    gap: "0.5rem",


                  };


                  if (mixedChecked) {


                    if (isActuallyCorrect && isSelected) {


                      rowStyle = {


                        ...rowStyle,


                        borderColor: "#16a34a",


                        backgroundColor: "#ecfdf3",


                      };


                    } else if (!isActuallyCorrect && isSelected) {


                      rowStyle = {


                        ...rowStyle,


                        borderColor: "#dc2626",


                        backgroundColor: "#fef2f2",


                      };


                    } else if (isActuallyCorrect && !isSelected) {


                      rowStyle = {


                        ...rowStyle,


                        borderColor: "#facc15",


                        backgroundColor: "#fef9c3",


                      };


                    }


                  }


                  return (


                    <label key={`${option}-${idx}`} style={rowStyle}>


                      <input


                        type="checkbox"


                        checked={isSelected}


                        onChange={() => toggleOption(option)}


                      />


                      <span>{option}</span>


                    </label>


                  );


                })


              )}


            </div>


            <div


              style={{


                marginTop: "0.75rem",


                display: "flex",


                gap: "0.5rem",


                flexWrap: "wrap",


              }}


            >


              <button


                className="study-btn primary"


                style={getButtonStyle("primary")}


                onClick={handleCheckMixed}


              >


                Verificar selección


              </button>


              <button


                className="study-btn secondary"


                style={getButtonStyle("secondary")}


                onClick={() => setShowOfficialBack(true)}


              >


                Ver lista oficial


              </button>


            </div>





            {showOfficialBack && (


              <div style={{ ...feedbackCardStyle, marginTop: "1rem" }}>


                <h4 style={{ marginTop: 0 }}>Lista oficial</h4>


                <ul style={{ paddingLeft: "1.1rem", margin: 0 }}>


                  {expectedItems.map((item, idx) => (


                    <li key={idx}>{item}</li>


                  ))}


                </ul>


              </div>


            )}





            {listFeedback && (


              <div style={{ ...feedbackCardStyle, marginTop: "1rem" }}>


                <h4 style={{ marginTop: 0 }}>Resultados</h4>


                <p>


                  Aciertos: <strong>{listFeedback.correctCount}</strong> de{" "}


                  <strong>{listFeedback.totalExpected}</strong> (


                  <strong>{listFeedback.scorePercent}%</strong>)


                </p>


                {listFeedback.missing.length > 0 && (


                  <p>


                    <strong>Correctos que no seleccionaste:</strong>{" "}


                    {listFeedback.missing.join(" · ")}


                  </p>


                )}


                {listFeedback.extra.length > 0 && (


                  <p>


                    <strong>Seleccionaste elementos que no pertenecen:</strong>{" "}


                    {listFeedback.extra.join(" · ")}


                  </p>


                )}


                {renderEvaluationButtonsStandard()}


              </div>


            )}


          </div>


        );


      } else {


        modeContent = (


          <div>


            <div style={questionBoxStyle}>


              <div style={layoutStyles.questionText}>{currentCard.front}</div>


              <p style={layoutStyles.helperText}>


                Este mazo es de tipo lista. Selecciona uno de los modos especializados para continuar.


              </p>


            </div>


          </div>


        );


      }


    } else if (effectiveMode === "written") {

      checkHandlerForCard = handleWrittenCheck;


      modeContent = (


        <div>


          <div style={questionBoxStyle}>


            <div style={layoutStyles.questionText}>{currentCard.front}</div>


            <p style={layoutStyles.helperText}>


              Escribe la respuesta completa y luego compárala con la oficial.


            </p>


          </div>


          <textarea


            value={writtenAnswer}


            onChange={(e) => setWrittenAnswer(e.target.value)}


            rows={5}


            style={textAreaStyle}


            placeholder="Escribe aquí tu respuesta completa..."


          />


          {showOfficialBack && (


            <div style={feedbackCardStyle}>


              <h4 style={{ marginTop: 0 }}>Tu respuesta</h4>


              <p>


                {writtenAnswer && writtenAnswer.trim().length > 0 ? (


                  writtenAnswer


                ) : (


                  <em>(No escribiste ninguna respuesta.)</em>


                )}


              </p>


              <h4>Respuesta oficial (palabras coincidentes marcadas)</h4>


              <p>{highlightMatches(getCardBackText(currentCard), writtenAnswer)}</p>


              {autoScore != null && autoScoreDetail && (


                <div


                  style={{


                    marginTop: "0.75rem",


                    padding: "0.75rem 0.9rem",


                    borderRadius: "14px",


                    border: `1px solid ${colors.border}`,


                    backgroundColor: "#eef2ff",


                    fontSize: "0.9rem",


                  }}


                >


                  <div style={{ fontWeight: 600, marginBottom: "0.25rem" }}>


                    Evaluación automática de tu respuesta


                  </div>


                  <div>


                    Coincidencia global: <strong>{autoScore}%</strong>


                    {autoRecommendation && (


                      <>


                        {" "}


                        · <em>{autoRecommendation.label}</em>


                      </>


                    )}


                  </div>


                  <div style={{ marginTop: "0.25rem", color: colors.muted }}>

                    {hasKeywordDetail
                      ? "Palabras clave recuperadas:"
                      : "Palabras coincidentes:"}{" "}
                    <strong>
                      {keywordDisplayMatched} / {keywordDisplayTotal}
                    </strong>{" "}
                    ({keywordPercent}%) - Orden aproximado:{" "}
                    <strong>{orderPercent}%</strong>
                  </div>

                  {autoRecommendation && (


                    <div style={{ marginTop: "0.4rem" }}>


                      <button


                        type="button"


                        className="study-btn secondary"


                        style={getButtonStyle("secondary", hasGradedCurrent)}


                        onClick={() => {


                          if (!hasGradedCurrent) {


                            handleGrade(autoRecommendation.quality);


                          }


                        }}


                        disabled={hasGradedCurrent}


                      >


                        Aplicar recomendación automática


                      </button>


                    </div>


                  )}


                </div>


              )}


              {renderEvaluationButtonsStandard()}


            </div>


          )}


        </div>


      );


    } else if (effectiveMode === "cloze") {


      const clozeTemplate = getClozeTemplateForCard(currentCard);


      if (!clozeTemplate) {


        modeContent = (


          <div>


            <div style={questionBoxStyle}>


              <div style={layoutStyles.questionText}>{currentCard.front}</div>


            </div>


            <div style={warningCardStyle}>


              Esta tarjeta no tiene versión cloze configurada. Elige otra tarjeta


              o usa otro modo.


            </div>


          </div>


        );


      } else {


        const { segments, gaps } = parseCloze(clozeTemplate);


        const handleClozeCorrection = () => {


          setClozeChecked(true);
          const userCombined = (clozeInputs || []).join(" | ");
          rememberUserAnswerForStats(currentCard, userCombined);
          const correctCount = gaps.reduce((acc, gap, index) => {
            const user = clozeInputs[index] || "";
            return (
              acc +
              (normalizeForCompare(user) === normalizeForCompare(gap) ? 1 : 0)
            );
          }, 0);
          const scorePercent =
            gaps.length === 0 ? 0 : Math.round((correctCount / gaps.length) * 100);
          const feedbackDetails = {
            score: scorePercent,
            keywordStats: null,
            recommendation: mapScoreToRecommendation(scorePercent),
          };
          openCorrection({
            correctAnswer: getCardBackText(currentCard),
            userAnswer: userCombined,
            note: currentCard?.note || "",
            keywords: currentCard?.keywords || [],
            feedbackDetails,
          });


          if (correctCount === gaps.length && gaps.length > 0) {


            triggerSuccessGRP("cloze");


          }


        };

        checkHandlerForCard = handleClozeCorrection;


        modeContent = (


          <div>


            <div style={questionBoxStyle}>


              <div style={layoutStyles.questionText}>{currentCard.front}</div>


              <p style={layoutStyles.helperText}>


                Rellena cada espacio y pulsa en "Corregir" para autoevaluarte.


              </p>


            </div>


            <button


              className="study-btn secondary"


              style={getButtonStyle("secondary", showCloze)}


              onClick={() => setShowCloze(true)}


              disabled={showCloze}


            >


              Mostrar cloze


            </button>


            {showCloze && (


              <div style={{ marginTop: "1rem" }}>


                <p style={{ fontWeight: 600, marginBottom: "0.75rem" }}>


                  Completa los espacios:


                </p>


                <p style={{ lineHeight: 2, color: colors.text }}>


                  {segments.map((segment, index) => {


                    const hasGap = index < gaps.length;


                    let inputStyle = { ...clozeInputStyle };


                    if (clozeChecked && hasGap) {


                      const user = clozeInputs[index] || "";


                      const solution = gaps[index];


                      const correct =


                        normalizeForCompare(user) ===


                        normalizeForCompare(solution);


                      inputStyle = {


                        ...inputStyle,


                        borderColor: correct ? "#16a34a" : "#dc2626",


                        backgroundColor: correct ? "#ecfdf3" : "#fef2f2",


                      };


                    }





                    return (


                      <React.Fragment key={index}>


                        {segment}


                        {hasGap && (


                          <input


                            type="text"


                            value={clozeInputs[index] || ""}


                            onChange={(e) => {


                              const value = e.target.value;


                              setClozeInputs((prev) => {


                                const copy = [...prev];


                                copy[index] = value;


                                return copy;


                              });


                            }}


                            style={inputStyle}


                            placeholder="[...]"


                          />


                        )}


                      </React.Fragment>


                    );


                  })}


                </p>


                <button


                  className="study-btn primary"


                  style={getButtonStyle("primary")}


                  onClick={handleClozeCorrection}


                >


                  Corregir espacios


                </button>


                {clozeChecked && (


                  <div style={feedbackCardStyle}>


                    <h4 style={{ marginTop: 0 }}>Soluciones</h4>


                    <ul style={{ paddingLeft: "1.1rem", margin: 0 }}>


                      {gaps.map((gap, index) => {


                        const user = clozeInputs[index] || "";


                        const correct =


                          normalizeForCompare(user) ===


                          normalizeForCompare(gap);


                        return (


                          <li key={index}>


                            <strong>Espacio {index + 1}:</strong>{" "}


                            <span


                              style={{


                                color: correct ? "#0f9d58" : "#dc2626",


                                fontWeight: 600,


                              }}


                            >


                              {correct ? "Correcto" : "Incorrecto"}


                            </span>{" "}


                            {user && (


                              <>


                                | Tu respuesta: <code>{user}</code>{" "}


                              </>


                            )}


                            | Solución: <code>{gap}</code>


                          </li>


                        );


                      })}


                    </ul>


                    {renderEvaluationButtonsStandard()}


                  </div>


                )}


              </div>


            )}


          </div>


        );


      }


    } else if (effectiveMode === "choice") {


      if (cards.length < 3) {


        modeContent = (


          <div>


            <div style={questionBoxStyle}>


              <div style={layoutStyles.questionText}>{currentCard.front}</div>


            </div>


            <div style={warningCardStyle}>


              Necesitas al menos 3 tarjetas en el mazo para usar el modo de selección múltiple.


            </div>


          </div>


        );


      } else if (choiceOptions.length < 3) {


        modeContent = (


          <div>


            <div style={questionBoxStyle}>


              <div style={layoutStyles.questionText}>{currentCard.front}</div>


            </div>


            <div style={warningCardStyle}>


              No se pudieron generar opciones por ahora. Revisa tu mazo e inténtalo nuevamente.


            </div>


          </div>


        );


      } else {


        modeContent = (


          <div>


            <div style={questionBoxStyle}>


              <div style={layoutStyles.questionText}>{currentCard.front}</div>


              <p style={layoutStyles.helperText}>


                Elige la respuesta correcta entre las 3 opciones.


              </p>


            </div>


            <div style={choiceOptionsGridStyle}>


              {choiceOptions.map((opt, index) => {


                const isSelected = choiceSelectedId === opt.id;


                const isCorrect = opt.isCorrect;


                const hasAnswered = choiceAnswered;


                let borderColor = colors.border;


                let background =


                  "linear-gradient(145deg, rgba(255,255,255,0.94), rgba(237,242,255,0.92))";


                let boxShadow = "0 14px 26px rgba(15, 23, 42, 0.08)";





                if (isSelected && !hasAnswered) {


                  borderColor = colors.primary;


                  boxShadow = "0 16px 26px rgba(37, 99, 235, 0.28)";


                  background =


                    "linear-gradient(145deg, rgba(37,99,235,0.08), rgba(34,211,238,0.08))";


                }





                if (hasAnswered) {


                  if (isCorrect && isSelected) {


                    borderColor = "#16a34a";


                    background = "#ecfdf3";


                    boxShadow = "0 12px 20px rgba(22, 163, 74, 0.35)";


                  } else if (!isCorrect && isSelected) {


                    borderColor = "#dc2626";


                    background = "#fef2f2";


                    boxShadow = "0 12px 20px rgba(220, 38, 38, 0.25)";


                  } else if (isCorrect) {


                    borderColor = "#16a34a";


                    background = "#f0fdf4";


                  }


                }





                return (


                  <div


                    key={`${opt.id}-${index}`}


                    style={{


                      ...choiceOptionStyle,


                      border: `1px solid ${borderColor}`,


                      background,


                      boxShadow,


                      cursor: hasAnswered ? "default" : "pointer",


                      transform:


                        isSelected && !hasAnswered ? "translateY(-2px)" : "translateY(0)",


                      pointerEvents: hasAnswered ? "none" : "auto",


                    }}


                    onClick={() => {


                      if (!hasAnswered) {


                        handleChoiceClick(opt);


                      }


                    }}


                  >


                    <div


                      style={{


                        fontSize: "0.8rem",


                        color: colors.muted,


                        marginBottom: "0.35rem",


                      }}


                    >


                      Opción {index + 1}


                    </div>


                    <div style={{ fontSize: "0.95rem", color: colors.text }}>


                      {opt.text}


                    </div>


                    {choiceAnswered && isSelected && isCorrect && (


                      <div


                        style={{


                          marginTop: "0.4rem",


                          fontSize: "0.8rem",


                          color: "#16a34a",


                          fontWeight: 600,


                          display: "flex",


                          alignItems: "center",


                          gap: "0.35rem",


                        }}


                      >


                        <span


                          style={{


                            width: "18px",


                            height: "18px",


                            borderRadius: "50%",


                            backgroundColor: "#16a34a",


                            color: "#fff",


                            display: "inline-flex",


                            alignItems: "center",


                            justifyContent: "center",


                            fontSize: "0.7rem",


                          }}


                        >


                          ?


                        </span>


                        ¡Correcto!


                      </div>


                    )}


                  </div>


                );


              })}


            </div>


            {choiceAnswered && (


              <div style={feedbackCardStyle}>


                {choiceOptions.find((opt) => opt.id === choiceSelectedId)?.isCorrect ? (


                  <>


                    <h4 style={{ marginTop: 0 }}>?¡Correcto!</h4>


                    <p>Esta es la definición oficial:</p>


                  </>


                ) : (


                  <>


                    <h4 style={{ marginTop: 0 }}>?No es la correcta.</h4>


                    <p>Revisa la definición oficial:</p>


                  </>


                )}


                <p>{getCardBackText(currentCard) || "Sin respuesta disponible."}</p>


              </div>


            )}


          </div>


        );


      }


    } else if (effectiveMode === "initials") {


      const hint = buildInitialsHint(getCardBackText(currentCard));
      const handleInitialsReveal = () => {
        rememberUserAnswerForStats(currentCard, initialsAnswer);
        openCorrection({
          correctAnswer: getCardBackText(currentCard),
          userAnswer: initialsAnswer,
          note: currentCard?.note || "",
          keywords: currentCard?.keywords || [],
          feedbackDetails: null,
        });
      };
      checkHandlerForCard = handleInitialsReveal;


      modeContent = (


        <div>


          <div style={questionBoxStyle}>


            <div style={layoutStyles.questionText}>{currentCard.front}</div>


            <p style={layoutStyles.helperText}>


              Reconstruye la respuesta apoyándote en las iniciales si lo necesitas.


            </p>


            <button


              className="study-btn secondary"


              style={getButtonStyle("secondary", showHint)}


              onClick={() => setShowHint(true)}


              disabled={showHint}


            >


              Mostrar pista de iniciales


            </button>


            {showHint && (


              <p


                style={{


                  marginTop: "0.75rem",


                  fontFamily: "monospace",


                  color: colors.primaryDark,


                }}


              >
              </p>


            )}


          </div>


          <textarea


            value={initialsAnswer}


            onChange={(e) => setInitialsAnswer(e.target.value)}


            rows={4}


            style={textAreaStyle}


            placeholder="Intenta reconstruir la frase completa..."


          />


          <div


            style={{


              marginTop: "0.75rem",


              display: "flex",


              gap: "0.5rem",


              flexWrap: "wrap",


            }}


          >


            <button


              className="study-btn primary"


              style={getButtonStyle("primary")}


              onClick={handleInitialsReveal}


            >


              Mostrar respuesta completa


            </button>


          </div>


        </div>


      );


    } else if (effectiveMode === "mental") {


      const handleMentalReveal = () => {
        openCorrection({
          correctAnswer: getCardBackText(currentCard),
          userAnswer: "(Respuesta mental)",
          note: currentCard?.note || "",
          keywords: currentCard?.keywords || [],
          feedbackDetails: null,
        });
      };
      checkHandlerForCard = handleMentalReveal;

      modeContent = (


        <div>


          <div style={questionBoxStyle}>


            <div style={layoutStyles.questionText}>{currentCard.front}</div>


            <p style={layoutStyles.helperText}>


              Reproduce la respuesta mentalmente antes de revelar la solución.


            </p>


          </div>


          <button


            className="study-btn primary"


            style={getButtonStyle("primary")}


            onClick={handleMentalReveal}


          >


            Mostrar respuesta


          </button>


        </div>


      );


    } else if (effectiveMode === "reorder") {


      const handleSelectChunk = (chunk) => {


        setReorderChunks((prev) => prev.filter((item) => item.id !== chunk.id));


        setReorderUserOrder((prev) => [...prev, chunk]);


        setReorderChecked(false);


      };





      const handleRemoveChunk = (chunk) => {


        setReorderUserOrder((prev) =>


          prev.filter((item) => item.id !== chunk.id)


        );


        setReorderChunks((prev) => [...prev, chunk]);


        setReorderChecked(false);


      };





      const handleResetChunks = () => {


        setReorderChunks((prev) =>


          shuffle([...prev, ...reorderUserOrder])


        );


        setReorderUserOrder([]);


        setReorderChecked(false);


      };





      const handleVerifyReorder = () => {


        if (!reorderAnswer.length) return;


        setReorderChecked(true);


        const success =


          reorderUserOrder.length === reorderAnswer.length &&


          reorderUserOrder.every(


            (chunk, index) => chunk.id === reorderAnswer[index]?.id


          );


        if (success) {


          triggerSuccessGRP("reorder");


        }

        const correctText = reorderAnswer.map((chunk) => chunk.text).join(" | ");
        const userText = reorderUserOrder.map((chunk) => chunk.text).join(" | ");
        const alignedCount = reorderUserOrder.reduce(
          (acc, chunk, index) =>
            acc + (chunk.id === reorderAnswer[index]?.id ? 1 : 0),
          0
        );
        const scorePercent =
          reorderAnswer.length === 0
            ? 0
            : Math.round((alignedCount / reorderAnswer.length) * 100);
        const feedbackDetails = {
          score: scorePercent,
          keywordStats: null,
          recommendation: mapScoreToRecommendation(scorePercent),
        };
        openCorrection({
          correctAnswer: correctText,
          userAnswer: userText,
          note: currentCard?.note || "",
          keywords: currentCard?.keywords || [],
          feedbackDetails,
        });


      };





      const isComplete =


        reorderAnswer.length > 0 &&


        reorderUserOrder.length === reorderAnswer.length;


      const isSuccess =


        reorderChecked &&


        isComplete &&


        reorderUserOrder.every(


          (chunk, index) => chunk.id === reorderAnswer[index]?.id


        );





      modeContent = (


        <div>


          <div style={questionBoxStyle}>


            <div style={layoutStyles.questionText}>{currentCard.front}</div>


            <p style={layoutStyles.helperText}>


              Reordena los fragmentos clave para reconstruir la definición en el


              orden correcto.


            </p>


          </div>





          <div


            style={{


              display: "flex",


              flexDirection: "column",


              gap: "1rem",


            }}


          >


            <div>


              <div style={{ fontWeight: 600, color: colors.text }}>


                Fragmentos disponibles


              </div>


              <div


                style={{


                  display: "flex",


                  flexWrap: "wrap",


                  gap: "0.65rem",


                  marginTop: "0.5rem",


                }}


              >


                {reorderChunks.length === 0 && (


                  <span style={{ color: colors.muted, fontSize: "0.9rem" }}>


                    (No quedan fragmentos. Usa "Reiniciar" para volver a


                    distribuirlos.)


                  </span>


                )}


                {reorderChunks.map((chunk) => (


                  <motion.div


                    key={chunk.id}


                    whileHover={{ scale: 1.02, y: -2 }}


                    style={{


                      padding: "0.45rem 0.65rem",


                      borderRadius: "10px",


                      border: `1px dashed ${colors.border}`,


                      backgroundColor: "#fff",


                      boxShadow: "0 6px 14px rgba(15,23,42,0.08)",


                      cursor: "pointer",


                      fontSize: "0.9rem",


                      color: colors.text,


                    }}


                    onClick={() => handleSelectChunk(chunk)}


                  >


                    {chunk.text}


                  </motion.div>


                ))}


              </div>


            </div>





            <div>


              <div style={{ fontWeight: 600, color: colors.text }}>


                Tu orden


              </div>


              <div


                style={{


                  display: "flex",


                  flexDirection: "column",


                  gap: "0.45rem",


                  marginTop: "0.5rem",


                }}


              >


                {reorderUserOrder.length === 0 && (


                  <span style={{ color: colors.muted, fontSize: "0.9rem" }}>


                    Haz clic en los fragmentos para ir construyendo la


                    definición.


                  </span>


                )}


                {reorderUserOrder.map((chunk, index) => (


                  <motion.div


                    key={chunk.id}


                    whileHover={{ scale: 1.01, y: -1 }}


                    style={{


                      padding: "0.5rem 0.65rem",


                      borderRadius: "10px",


                      border:


                        reorderChecked && chunk.id !== reorderAnswer[index]?.id


                          ? "1px solid #dc2626"


                          : `1px solid ${colors.border}`,


                      backgroundColor:


                        reorderChecked && chunk.id === reorderAnswer[index]?.id


                          ? "#dcfce7"


                          : "#fff",


                      boxShadow: "0 6px 12px rgba(15,23,42,0.06)",


                      cursor: "pointer",


                      display: "flex",


                      justifyContent: "space-between",


                      alignItems: "center",


                      gap: "0.5rem",


                    }}


                    onClick={() => handleRemoveChunk(chunk)}


                  >


                    <span>


                      {index + 1}. {chunk.text}


                    </span>


                    <CircleHelp size={16} color={colors.muted} />


                  </motion.div>


                ))}


              </div>


            </div>


          </div>





          <div


            style={{


              marginTop: "1rem",


              display: "flex",


              flexWrap: "wrap",


              gap: "0.5rem",


            }}


          >


            <button


              className="study-btn secondary"


              style={getButtonStyle("secondary")}


              onClick={handleResetChunks}


              type="button"


            >


              Reiniciar fragmentos


            </button>


            <button


              className="study-btn primary"


              style={getButtonStyle("primary", !isComplete)}


              onClick={handleVerifyReorder}


              disabled={!isComplete}


            >


              Verificar orden


            </button>


          </div>





          {reorderChecked && (


            <div style={{ ...feedbackCardStyle, marginTop: "1rem" }}>


              <h4 style={{ marginTop: 0 }}>


                {isSuccess ? "¡Orden perfecto!" : "Revisa el orden"}


              </h4>


              <p style={{ marginBottom: "0.5rem" }}>


                {isSuccess


                  ? "Los fragmentos coinciden con la secuencia original."


                  : "Puedes comparar con la secuencia correcta y ajustar."}


              </p>


              <div


                style={{


                  display: "flex",


                  flexDirection: "column",


                  gap: "0.35rem",


                  fontSize: "0.9rem",


                }}


              >


                {reorderAnswer.map((chunk, index) => (


                  <div key={chunk.id}>


                    <strong>{index + 1}.</strong> {chunk.text}


                  </div>


                ))}


              </div>


              <div style={{ marginTop: "0.75rem" }}>


                {renderEvaluationButtonsStandard()}


              </div>


            </div>


          )}


        </div>


      );


    }


  } else {


    modeContent = (


      <div>


        <div style={questionBoxStyle}>


          <div style={layoutStyles.questionText}>


            No hay tarjetas en este mazo.


          </div>


          <p style={layoutStyles.helperText}>


            Importa nuevas tarjetas desde "Ingreso de cuestionarios" o elige otro


            mazo.


          </p>


        </div>


      </div>


    );


  }


  return (


    <div style={layoutStyles.appShell}>


      <style>{buttonClassStyles}</style>


      <div style={layoutStyles.board}>


        <header
          style={{
            marginBottom: "0.85rem",
            paddingBottom: "0.35rem",
            borderBottom: `1px solid ${colors.border}`,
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
              style={getButtonStyle(view === "study" ? "primary" : "secondary")}
              onClick={() => setView("study")}
            >
              <BookOpen size={18} />
              Estudio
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
              style={getButtonStyle(view === "challenge" ? "primary" : "secondary")}
              onClick={() => setView("challenge")}
            >
              <Trophy size={18} />
              Reto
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
          </div>
        </header>

        <React.Suspense fallback={<div className="app-loading">Cargando...</div>}>
          {view === "study" && (
            <StudyView
              isMobile={isMobile}
              currentCard={currentCard}
              currentIndex={currentIndex}
              studyCardsLength={studyCardsLength}
              reactionGifSrc={reactionGifSrc}
              assetBase={assetBase}
              reactionState={answerMood}
              reactionMessage={reactionMessage}
              modeContent={modeContent}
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
              mode={mode}
              setMode={setMode}
              modeOptions={modeOptions}
              studiedToday={studiedToday}
              dueCount={dueCount}
              cards={cards}
              effectiveMode={effectiveMode}
              seenCardIds={seenCardIds}
              cardQualities={cardQualities}
              goToNextCard={goToNextCard}
              getButtonStyle={getButtonStyle}
              onCheckAnswer={checkHandlerForCard}
              autoCloseCorrectionPopup={autoCloseCorrectionPopup}
              labelFilters={labelFilters}
              setLabelFilters={setLabelFilters}
              dataCardsViewed={dataCardsViewed}
              setDataCardsViewed={setDataCardsViewed}
              dataCardIdsViewedThisSession={dataCardIdsViewedThisSession}
            />
          )}

          {view === "bank" && (
            <BankView
              isListTarget={isListTarget}
              newDeckName={newDeckName}
              setNewDeckName={setNewDeckName}
              newDeckIsList={newDeckIsList}
              setNewDeckIsList={setNewDeckIsList}
              handleCreateDeck={handleCreateDeck}
              deckError={deckError}
              deckMessage={deckMessage}
              bulkTargetDeckId={bulkTargetDeckId}
              setBulkTargetDeckId={setBulkTargetDeckId}
              decks={decks}
              bulkMergeMode={bulkMergeMode}
              setBulkMergeMode={setBulkMergeMode}
              bulkQuestionsText={bulkQuestionsText}
              setBulkQuestionsText={setBulkQuestionsText}
              handleBulkImport={handleBulkImport}
              bulkError={bulkError}
              bulkMessage={bulkMessage}
              getButtonStyle={getButtonStyle}
            />
          )}

          {view === "challenge" && (
            <ChallengeModeView
              decks={decks}
              assetBase={assetBase}
              onRegisterAnswer={rememberUserAnswerForStats}
            />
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
              draggedCardId={draggedCardId}
              draggedFromDeckId={draggedFromDeckId}
              setDraggedCardId={setDraggedCardId}
              setDraggedFromDeckId={setDraggedFromDeckId}
              binderPage={binderPage}
              studiedToday={studiedToday}
              dueCount={dueCount}
              effectiveMode={effectiveMode}
              isMobile={isMobile}
              currentCard={currentCard}
              openBinderPreview={openBinderPreview}
              seenCardIds={seenCardIds}
              cardQualities={cardQualities}
              goToNextCard={goToNextCard}
              autoCloseCorrectionPopup={autoCloseCorrectionPopup}
              setBinderDeckError={setBinderDeckError}
              setBinderDeckMessage={setBinderDeckMessage}
              setShowBinderCreateDeck={setShowBinderCreateDeck}
              onBulkLabelCards={handleBulkLabelCards}
            />
          )}
        </React.Suspense>

      </div>

      <AnimatePresence>
        {showBinderCreateCard && (
          <motion.div
            style={{
              position: "fixed",
              inset: 0,
              backgroundColor: "rgba(6, 12, 34, 0.7)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 1200,
              padding: "1.25rem",
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeBinderCreateCardModal}
          >
            <motion.div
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
              }}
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
                        onClick={handleToggleNewCardRecording}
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
                          onClick={handleClearNewCardAudio}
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

      {binderPreviewCard && (
        <BinderCardModal
          card={binderPreviewCard}
          averageScore={binderAverageScore}
          wordSummary={binderWordSummary}
          onClose={closeBinderPreview}
          onSave={handleBinderEditSave}
        />
      )}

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
      />
    </div>
  );





}























