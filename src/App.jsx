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

const binderTabColors = [
  "#60a5fa",
  "#34d399",
  "#fbbf24",
  "#f472b6",
  "#a78bfa",
  "#38bdf8",
  "#fb923c",
];





const REACTION_GIFS = {
  neutral: "glep-smiling-friends.gif",
  success: "glep-dance.gif",
  failure: "enojado.gif",
  partial: "glep-coffee.gif",
};

const MOJIBAKE_REPLACEMENTS = [];

const fixMojibakeString = (value) => {
  if (typeof value !== "string" || value.length === 0) return value;
  let result = value;
  for (const [bad, good] of Object.entries(MOJIBAKE_REPLACEMENTS)) {
    if (result.includes(bad)) {
      result = result.split(bad).join(good);
    }
  }
  return result;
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





const animalGallery = [


  {


    id: "arc-de-triomphe",


    name: "Arco del Triunfo",


    image: `${assetBase}icons/arc-de-triomphe-svgrepo-com.svg`,


  },


  { id: "beer", name: "Cerveza", image: `${assetBase}icons/beer-svgrepo-com.svg` },


  { id: "big-ben", name: "Big Ben", image: `${assetBase}icons/big-ben-svgrepo-com.svg` },


  {


    id: "burj-al-arab",


    name: "Burj Al Arab",


    image: `${assetBase}icons/burj-al-arab-svgrepo-com.svg`,


  },


  { id: "cake", name: "Pastel", image: `${assetBase}icons/cake-svgrepo-com.svg` },


  { id: "cheese", name: "Queso", image: `${assetBase}icons/cheese-svgrepo-com.svg` },


  {


    id: "christ-redeemer",


    name: "Cristo Redentor",


    image: `${assetBase}icons/christ-the-redeemer-svgrepo-com.svg`,


  },


  {


    id: "colosseum",


    name: "Coliseo",


    image: `${assetBase}icons/colosseum-svgrepo-com.svg`,


  },


  { id: "donut", name: "Dónut", image: `${assetBase}icons/donut-svgrepo-com.svg` },


  {


    id: "easter-island",


    name: "Isla de Pascua",


    image: `${assetBase}icons/easter-island-svgrepo-com.svg`,


  },


  {


    id: "eiffel",


    name: "Torre Eiffel",


    image: `${assetBase}icons/eiffel-tower-svgrepo-com.svg`,


  },


  {


    id: "great-wall",


    name: "Gran Muralla",


    image: `${assetBase}icons/great-wall-svgrepo-com.svg`,


  },


  {


    id: "hamburger",


    name: "Hamburguesa",


    image: `${assetBase}icons/hamburger-svgrepo-com.svg`,


  },


  {


    id: "hand-pulled-noodle",


    name: "Noodles",


    image: `${assetBase}icons/hand-pulled-noodle-svgrepo-com.svg`,


  },


  {


    id: "japanese-shrine",


    name: "Santuario japonés",


    image: `${assetBase}icons/japanese-shrine-svgrepo-com.svg`,


  },


  {


    id: "london-bridge",


    name: "Puente de Londres",


    image: `${assetBase}icons/london-bridge-svgrepo-com.svg`,


  },


  { id: "mango", name: "Mango", image: `${assetBase}icons/mango-svgrepo-com.svg` },


  {


    id: "mount-fuji",


    name: "Monte Fuji",


    image: `${assetBase}icons/mount-fuji-svgrepo-com.svg`,


  },


  {


    id: "parthenon",


    name: "Partenón",


    image: `${assetBase}icons/parthenon-svgrepo-com.svg`,


  },


  {


    id: "pizza",


    name: "Pizza",


    image: `${assetBase}icons/pizza-svgrepo-com.svg`,


  },


  {


    id: "sushi",


    name: "Sushi",


    image: `${assetBase}icons/sushi-svgrepo-com.svg`,


  },


  {


    id: "taj-mahal",


    name: "Taj Mahal",


    image: `${assetBase}icons/taj-mahal-svgrepo-com.svg`,


  },


  {


    id: "tower-bridge",


    name: "Tower Bridge",


    image: `${assetBase}icons/tower-bridge-svgrepo-com.svg`,


  },


  {


    id: "windmill",


    name: "Molino",


    image: `${assetBase}icons/windmill-svgrepo-com.svg`,


  },


];





const getRandomAnimalId = () => {


  if (animalGallery.length === 0) {


    return "arc-de-triomphe";


  }


  const index = Math.floor(Math.random() * animalGallery.length);


  return animalGallery[index].id;


};





const getCardAnimalImage = (card) => {


  if (!card || !card.animalId) return null;


  const found = animalGallery.find((entry) => entry.id === card.animalId);


  return found ? found.image : null;


};








/* ========= Utilidades de texto y comparación ========= */





function removeDiacritics(str) {


  try {


    return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "");


  } catch {


    return str;


  }


}





function normalizeWord(str) {


  return removeDiacritics(str.toLowerCase()).replace(/[^a-z0-9]/g, "");


}





function normalizeForCompare(str) {


  return removeDiacritics(str)


    .toLowerCase()


    .replace(/\s+/g, "")


    .trim();


}





function normalizeListItem(str) {


  return removeDiacritics(str)


    .toLowerCase()


    .replace(/\s+/g, " ")


    .trim();


}





/**


 * Resalta en la respuesta oficial las palabras que el usuario también escribió.


 */


function highlightMatches(back, userAnswer) {


  if (!userAnswer) {


    return back;


  }





  const userWords = new Set(


    userAnswer


      .split(/\s+/)


      .map(normalizeWord)


      .filter(Boolean)


  );





  return back.split(/\s+/).map((word, index) => {


    const normalized = normalizeWord(word);


    const isMatch = normalized && userWords.has(normalized);





    return (


      <span key={index}>


        {index > 0 ? " " : ""}


        {isMatch ? <mark>{word}</mark> : word}


      </span>


    );


  });


}





function tokenizeForSimilarity(text) {


  if (!text) return [];


  return text


    .toLowerCase()


    .split(/\s+/)


    .map((word) => normalizeWord(word))


    .filter(Boolean);


}





function computeAnswerSimilarity(correctText, userText) {


  const refWords = tokenizeForSimilarity(correctText);


  const userWords = tokenizeForSimilarity(userText);





  if (refWords.length === 0 || userWords.length === 0) {


    return {


      score: 0,


      presenceRatio: 0,


      orderRatio: 0,


      matchedCount: 0,


      totalRefWords: refWords.length,


    };


  }





  const userPositionsMap = {};


  userWords.forEach((word, index) => {


    if (!userPositionsMap[word]) {


      userPositionsMap[word] = [];


    }


    userPositionsMap[word].push(index);


  });





  let matchedCount = 0;


  let orderAccumulator = 0;





  refWords.forEach((word, refIndex) => {


    const positions = userPositionsMap[word];


    if (!positions || positions.length === 0) {


      return;


    }


    let bestIdx = 0;


    let bestPos = positions[0];


    let bestDistance = Math.abs(refIndex - bestPos);


    for (let posIdx = 1; posIdx < positions.length; posIdx++) {


      const candidate = positions[posIdx];


      const dist = Math.abs(refIndex - candidate);


      if (dist < bestDistance) {


        bestDistance = dist;


        bestIdx = posIdx;


        bestPos = candidate;


      }


    }


    positions.splice(bestIdx, 1);


    matchedCount += 1;


    const localScore = Math.max(0, 1 - bestDistance / refWords.length);


    orderAccumulator += localScore;


  });





  const presenceRatio = matchedCount / refWords.length;


  const orderRatio = matchedCount > 0 ? orderAccumulator / matchedCount : 0;


  const finalScore = 0.7 * presenceRatio + 0.3 * orderRatio;





  return {


    score: Math.round(finalScore * 100),


    presenceRatio,


    orderRatio,


    matchedCount,


    totalRefWords: refWords.length,


  };


}





function computeKeywordScore(userText, keywords) {

  if (!Array.isArray(keywords) || keywords.length === 0) return null;

  if (!userText) return 0;

  const userTokens = tokenizeForSimilarity(userText);

  if (userTokens.length === 0) return 0;

  let matchedCount = 0;

  for (const keyword of keywords) {

    const normKw = normalizeWord(keyword);

    if (!normKw) continue;

    const hasMatch = userTokens.some(

      (token) =>

        token === normKw ||

        token.startsWith(normKw) ||

        normKw.startsWith(token)

    );

    if (hasMatch) {

      matchedCount += 1;

    }

  }

  if (matchedCount === 0) return 0;

  return matchedCount / keywords.length;

}

function mapScoreToRecommendation(score) {


  if (score >= 80) {


    return {


      label: "Coincidencia alta (recomendado: La clavé)",


      quality: 5,


    };


  }


  if (score >= 40) {


    return {


      label: "Coincidencia media (recomendado: A medias)",


      quality: 3,


    };


  }


  return {


    label: "Coincidencia baja (recomendado: Nada que ver)",


    quality: 1,


  };


}





/**


 * Parsea un texto cloze con {espacios} y devuelve segmentos + soluciones.


 */


function parseCloze(text) {


  const segments = [];


  const gaps = [];


  const regex = /{([^}]+)}/g;


  let lastIndex = 0;


  let match;


  while ((match = regex.exec(text)) !== null) {


    segments.push(text.slice(lastIndex, match.index));


    gaps.push(match[1]);


    lastIndex = match.index + match[0].length;


  }


  segments.push(text.slice(lastIndex));


  return { segments, gaps };


}





function escapeRegExp(string) {


  return string.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");


}





const AUTO_CLOZE_MAX_GAPS = 3;

function splitNoteFromText(raw) {
  if (typeof raw !== "string") {
    return { main: "", note: "" };
  }
  const hashIndex = raw.indexOf("#");
  if (hashIndex === -1) {
    return { main: raw.trim(), note: "" };
  }
  return {
    main: raw.slice(0, hashIndex).trim(),
    note: raw.slice(hashIndex + 1).trim(),
  };
}





function generateAutoClozeTemplate(text, maxGaps = AUTO_CLOZE_MAX_GAPS) {


  if (!text) return "";


  const matches =
    (text.match(/\p{L}[\p{L}\p{N}]*/gu) || []).map((word) => ({
      original: word,
      normalized: normalizeWord(word),
    }));


  if (matches.length === 0) return "";


  const prioritized = matches.filter(


    (item) => (item.normalized || "").length >= 5


  );


  const sourceList = prioritized.length > 0 ? prioritized : matches;


  const unique = [];


  const seen = new Set();


  for (const item of sourceList) {


    if (!item.normalized) continue;


    if (seen.has(item.normalized)) continue;


    seen.add(item.normalized);


    unique.push(item);


  }


  if (unique.length === 0) return "";


  unique.sort((a, b) => b.normalized.length - a.normalized.length);


  const targets = unique.slice(0, Math.min(maxGaps, unique.length));


  let result = text;


  targets.forEach(({ original }) => {


    const regex = new RegExp(`\\b${escapeRegExp(original)}\\b`, "u");


    result = result.replace(regex, (match) => `{${match}}`);


  });


  return result.includes("{") ? result : "";


}





function stripSuffixForSimilarity(word) {
  const suffixes = ["mente", "ciones", "siones", "cion", "sion", "mente", "acion", "icion", "anza", "encia", "ancia", "mente", "mente", "amente", "mente", "mente"];
  const normalized = normalizeListItem(word);
  if (!normalized) return { root: "", hasSuffix: false };
  for (const suf of suffixes.sort((a, b) => b.length - a.length)) {
    if (normalized.endsWith(suf) && normalized.length > suf.length + 1) {
      return { root: normalized.slice(0, -suf.length), hasSuffix: true };
    }
  }
  return { root: normalized, hasSuffix: false };
}

function computeWordSimilarityForList(a, b) {
  if (!a || !b) return 0;
  const normA = normalizeListItem(a);
  const normB = normalizeListItem(b);
  if (!normA || !normB) return 0;
  const sa = stripSuffixForSimilarity(normA);
  const sb = stripSuffixForSimilarity(normB);
  const minLen = Math.min(sa.root.length, sb.root.length);
  let lcp = 0;
  for (let i = 0; i < minLen; i++) {
    if (sa.root[i] === sb.root[i]) {
      lcp += 1;
    } else {
      break;
    }
  }
  const hasSuffix = sa.hasSuffix || sb.hasSuffix;
  const denom = Math.max(sa.root.length, sb.root.length) + (hasSuffix ? 2 : 0);
  if (denom === 0) return 0;
  return lcp / denom;
}

function compareListAnswers(expectedItems, userItems) {
  const expectedEntries = expectedItems
    .map((item) => {
      const norm = normalizeListItem(item);
      return norm ? { norm, original: item } : null;
    })
    .filter(Boolean);

  const userEntries = userItems
    .map((item) => {
      const norm = normalizeListItem(item);
      return norm ? { norm, original: item } : null;
    })
    .filter(Boolean);

  const usedUser = new Set();
  const correct = [];
  const missing = [];
  const extra = [];
  let simSum = 0;
  let correctCount = 0;

  expectedEntries.forEach((expected) => {
    let bestIdx = -1;
    let bestSim = 0;
    userEntries.forEach((userEntry, idx) => {
      if (usedUser.has(idx)) return;
      const sim = computeWordSimilarityForList(expected.norm, userEntry.norm);
      if (sim > bestSim) {
        bestSim = sim;
        bestIdx = idx;
      }
    });

    simSum += bestSim * 100;
    if (bestIdx !== -1 && bestSim >= 0.5) {
      correctCount += 1;
      correct.push(expected.original);
      usedUser.add(bestIdx);
    } else {
      missing.push(expected.original);
    }
  });

  userEntries.forEach((entry, idx) => {
    if (!usedUser.has(idx)) {
      extra.push(entry.original);
    }
  });

  const totalExpected = expectedEntries.length;
  const scorePercent = totalExpected > 0 ? Math.round(simSum / totalExpected) : 0;

  return {
    correct,
    missing,
    extra,
    correctCount,
    totalExpected,
    scorePercent,
  };
}



function buildWordSampleMap(text) {
  const sampleMap = new Map();
  if (!text) return sampleMap;

  const regex = /\p{L}[\p{L}\p{N}]*/gu;
  let match;
  while ((match = regex.exec(text)) !== null) {
    const token = match[0];
    const norm = normalizeWord(token);
    if (norm && !sampleMap.has(norm)) {
      sampleMap.set(norm, token);
    }
  }

  return sampleMap;
}

function updateWordStatsForCard(card, userAnswerText) {
  if (!card || !userAnswerText) return card;

  const expectedText = getCardBackText(card);
  if (!expectedText) return card;

  const expectedTokens = tokenizeForSimilarity(expectedText);
  const userTokens = tokenizeForSimilarity(userAnswerText);

  if (expectedTokens.length === 0 || userTokens.length === 0) return card;

  const expectedSet = new Set(expectedTokens);
  const userSet = new Set(userTokens);
  const sampleMap = buildWordSampleMap(expectedText);
  const wordStats = { ...(card.wordStats || {}) };

  expectedSet.forEach((norm) => {
    const prev = wordStats[norm] || { hits: 0, misses: 0, sample: sampleMap.get(norm) || "" };
    const hit = userSet.has(norm);
    wordStats[norm] = {
      hits: (prev.hits || 0) + (hit ? 1 : 0),
      misses: (prev.misses || 0) + (hit ? 0 : 1),
      sample: prev.sample || sampleMap.get(norm) || norm,
    };
  });

  return { ...card, wordStats };
}

function summarizeWordStats(wordStats, limit = 3) {
  if (!wordStats) return { best: [], worst: [] };

  const entries = Object.entries(wordStats)
    .map(([norm, data]) => {
      const hits = data?.hits ?? 0;
      const misses = data?.misses ?? 0;
      const attempts = hits + misses;
      if (attempts === 0) return null;
      const accuracy = attempts === 0 ? 0 : hits / attempts;
      const label = (data && data.sample) || norm;
      return { norm, label, accuracy, attempts, hits, misses };
    })
    .filter(Boolean);

  if (entries.length === 0) return { best: [], worst: [] };

  const best = [...entries]
    .sort((a, b) => b.accuracy - a.accuracy || b.attempts - a.attempts)
    .slice(0, limit);

  const worst = [...entries]
    .sort((a, b) => a.accuracy - b.accuracy || b.attempts - a.attempts)
    .slice(0, limit);

  return { best, worst };
}



function buildMixedOptionsForCard(
  currentCard,
  allDecks,
  shuffledCorrectItems = null
) {


  if (!currentCard) {


    return [];


  }


  const correctItemsSource =
    Array.isArray(shuffledCorrectItems) && shuffledCorrectItems.length > 0
      ? shuffledCorrectItems
      : currentCard.listItems;


  if (!Array.isArray(correctItemsSource) || correctItemsSource.length === 0) {


    return [];


  }


  const correctItems = correctItemsSource;


  const correctNorm = new Set(


    correctItems.map((item) => normalizeListItem(item))


  );




  const distractorPool = [];


  for (const deck of allDecks) {


    if (deck.kind !== "list") continue;


    for (const card of deck.cards) {


      if (!Array.isArray(card.listItems)) continue;


      for (const item of card.listItems) {


        const norm = normalizeListItem(item);


        if (!norm || correctNorm.has(norm)) continue;


        distractorPool.push(item);


      }


    }


  }




  const uniqueDistractors = [];


  const seen = new Set();


  for (const item of distractorPool) {


    const norm = normalizeListItem(item);


    if (seen.has(norm)) continue;


    seen.add(norm);


    uniqueDistractors.push(item);


  }




  const shuffledDistractors = shuffle(uniqueDistractors);




  const maxDistractors = Math.min(10, shuffledDistractors.length);


  const chosenDistractors = shuffledDistractors.slice(0, maxDistractors);




  const options = [...correctItems, ...chosenDistractors];




  const shuffledOptions = shuffle(options);




  return shuffledOptions;


}


function getClozeTemplateForCard(card) {


  if (!card) return "";


  const manual = card.clozeBack && card.clozeBack.trim();


  if (manual) return manual;


  const { main } = splitNoteFromText(card.back || "");

  return generateAutoClozeTemplate(main);


}





function getCardBackText(card) {


  if (!card) return "";


  if (typeof card.back === "string" && card.back.trim()) {


    const { main } = splitNoteFromText(card.back);

    return main || card.back.trim();


  }


  if (Array.isArray(card.listItems) && card.listItems.length > 0) {


    return card.listItems.join(" / ");


  }


  return "";


}

function createEmptyCard({
  front,
  backText,
  note = "",
  isList = false,
  listItems = [],
  keywords = [],
}) {
  const todayISO = new Date().toISOString();
  return {
    id: `user-${Date.now()}-${Math.floor(Math.random() * 100000)}`,
    front: front || "",
    back: backText || "",
    note: note || "",
    listItems: isList ? listItems : undefined,
    clozeBack: null,
    tags: [],
    keywords: isList ? [] : keywords,
    coverImage: "",
    nextReview: todayISO,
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
  };
}






/**


 * Construye pista de iniciales + longitud tipo "C_______ b________ ..."


 */


function buildInitialsHint(text) {


  return text


    .split(/\s+/)


    .map((word) => {


      const letters = word.replace(/[^A-Za-zÁï¿½?Íï¿½?ï¿½?áéíóúï¿½?ñ0-9]/g, "");


      if (!letters) {


        return word;


      }


      const first = letters[0];


      const rest = letters.length > 1 ? "_".repeat(letters.length - 1) : "";


      const punctMatch = word.match(/[^A-Za-zÁï¿½?Íï¿½?ï¿½?áéíóúï¿½?ñ0-9]+$/);


      const punct = punctMatch ? punctMatch[0] : "";


      return first + rest + punct;


    })


    .join(" ");


}





/**


 * Actualiza los parámetros de repetición espaciada según una calidad (SM-2 simplificado).


 */


function updateCardWithQuality(card, quality) {


  // Copia para no mutar el original


  let easeFactor = card.easeFactor ?? 2.5;
  let intervalDays = card.intervalDays ?? 0;
  let repetitions = card.repetitions ?? 0;





  if (quality <= 2) {


    // Fallo / casi nada


    repetitions = 0;


    intervalDays = 1;


  } else {


    // Respuesta aceptable o buena


    repetitions += 1;


    // Fórmula clásica de SM-2


    const q = quality;


    easeFactor =


      easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));


    if (easeFactor < 1.3) easeFactor = 1.3;





    if (repetitions === 1) {


      intervalDays = 1;


    } else if (repetitions === 2) {


      intervalDays = 6;


    } else {


      intervalDays = Math.round(intervalDays * easeFactor);


    }


  }





  const now = new Date();


  const nextReviewDate = new Date(


    now.getTime() + intervalDays * 24 * 60 * 60 * 1000


  );





  return {


    ...card,


    easeFactor,


    intervalDays,


    repetitions,


    nextReview: nextReviewDate.toISOString(),


  };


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

  const { newCards } = parseBulkQuestions(safeText);

  const cards =

    Array.isArray(newCards) && newCards.length > 0

      ? newCards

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

  const [isEditing, setIsEditing] = useState(false);
  const [editFront, setEditFront] = useState(card.front || "");
  const [editBack, setEditBack] = useState(card.back || getCardBackText(card) || "");
  const [editNote, setEditNote] = useState(card.note || "");
  const [editCover, setEditCover] = useState(card.coverImage || "");
  const [editError, setEditError] = useState("");
  const [editMessage, setEditMessage] = useState("");
  const MAX_COVER_BYTES = 1.5 * 1024 * 1024; // ~1.5MB
  const MAX_COVER_DIMENSION = 1200;

  useEffect(() => {
    setIsEditing(false);
    setEditFront(card.front || "");
    setEditBack(card.back || getCardBackText(card) || "");
    setEditNote(card.note || "");
    setEditCover(card.coverImage || "");
    setEditError("");
    setEditMessage("");
  }, [card]);

  const bestWords = wordSummary?.best || [];
  const worstWords = wordSummary?.worst || [];

  const formatWords = (entries) =>
    entries.length === 0
      ? "Sin datos"
      : entries
        .map((entry) => `${entry.label} (${Math.round(entry.accuracy * 100)}%)`)
        .join(" · ");

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditFront(card.front || "");
    setEditBack(card.back || getCardBackText(card) || "");
    setEditNote(card.note || "");
    setEditCover(card.coverImage || "");
    setEditError("");
  };

  const handleSaveClick = () => {
    const frontText = (editFront || "").trim();
    const backText = (editBack || "").trim();

    if (!frontText || !backText) {
      setEditError("La pregunta y la respuesta no pueden estar vacías.");
      return;
    }

    setEditError("");
    onSave?.(card.id, {
      front: frontText,
      backText,
      note: (editNote || "").trim(),
      coverImage: editCover || "",
    });
    setIsEditing(false);
    setEditMessage("Carta actualizada en el mazo.");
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
                  <div style={labelStyle}>Pregunta</div>
                  <input
                    value={editFront}
                    onChange={(e) => setEditFront(e.target.value)}
                    style={{ ...textInputStyle, width: "100%" }}
                    placeholder="Pregunta de la carta"
                  />
                </div>
                <div>
                  <div style={labelStyle}>Respuesta</div>
                  <textarea
                    value={editBack}
                    onChange={(e) => setEditBack(e.target.value)}
                    rows={4}
                    style={{ ...textAreaStyle, width: "100%" }}
                    placeholder="Respuesta; marca palabras clave con [corchetes]"
                  />
                </div>
                <div>
                  <div style={labelStyle}>Nota (opcional)</div>
                  <textarea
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
              <div style={labelStyle}>Respuesta</div>
              <div style={textBoxStyle}>{getCardBackText(card) || "Sin respuesta"}</div>
            </div>


          {card.note && card.note.trim() && (
            <div style={{ marginBottom: "1rem" }}>
              <div style={labelStyle}>Nota</div>
              <div style={{ ...noteBoxStyle, whiteSpace: "pre-wrap" }}>{card.note}</div>
            </div>
          )}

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
              <div style={statLabelStyle}>Precisi�n promedio</div>
              <div style={statValueStyle}>{Math.round(averageScore || 0)}%</div>
            </div>
            <div style={statCardStyle}>
              <div style={statLabelStyle}>Palabras m�s recordadas</div>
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
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}



/* ========= Componente principal ========= */





export default function App() {


  const [decks, setDecks] = useState(() => createInitialDecks());


  const [activeDeckId, setActiveDeckId] = useState("civil-arrendamiento");


  const [currentIndex, setCurrentIndex] = useState(0);





  // "written" | "cloze" | "initials" | "mental" | "choice" | "random" | "reorder"


  /** @type {[StudyModeId, React.Dispatch<React.SetStateAction<StudyModeId>>]} */


  const [mode, setMode] = useState("written");


  const [currentRandomMode, setCurrentRandomMode] = useState(null);





  const [studiedToday, setStudiedToday] = useState(0);


  const [view, setView] = useState("study");
  const prevViewRef = useRef("study");
  const [isMobile, setIsMobile] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(true);
  const [tabsOpen, setTabsOpen] = useState(true);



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
  const [showCorrectionPopup, setShowCorrectionPopup] = useState(false);
  const [popupSelectedGrade, setPopupSelectedGrade] = useState(null);
  const [popupCorrectAnswer, setPopupCorrectAnswer] = useState("");
  const [popupUserAnswer, setPopupUserAnswer] = useState("");
  const [popupKeywords, setPopupKeywords] = useState([]);
  const [popupFeedbackDetails, setPopupFeedbackDetails] = useState(null);
  const [popupNote, setPopupNote] = useState("");
  const lastAnswerRef = useRef({ cardId: null, text: "" });

  const rememberUserAnswerForStats = useCallback((card, answerText) => {
    lastAnswerRef.current = {
      cardId: card?.id || null,
      text: typeof answerText === "string" ? answerText.trim() : "",
    };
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

  const [showBinderCreateCard, setShowBinderCreateCard] = useState(false);
  const [binderCardDeckId, setBinderCardDeckId] = useState("");
  const [binderCardFront, setBinderCardFront] = useState("");
  const [binderCardBack, setBinderCardBack] = useState("");
  const [binderCardNote, setBinderCardNote] = useState("");
  const [binderCardError, setBinderCardError] = useState("");




  const activeDeck = useMemo(
    () => decks.find((deck) => deck.id === activeDeckId) || decks[0],
    [activeDeckId, decks]
  );


  const cards = useMemo(() => activeDeck ? activeDeck.cards : [], [activeDeck]);


  const isListDeck = activeDeck?.kind === "list";


  const studyCards = useMemo(() => {
    if (
      isDefectiveRound &&
      Array.isArray(defectiveQueue) &&
      defectiveQueue.length > 0
    ) {
      return defectiveQueue;
    }
    return cards;
  }, [cards, defectiveQueue, isDefectiveRound]);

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


    mode === "random" ? currentRandomMode || "mental" : mode;


  const targetDeck = decks.find((deck) => deck.id === bulkTargetDeckId);


  const isListTarget = targetDeck?.kind === "list";


  const modeOptions = useMemo(
    () => (isListDeck ? LIST_STUDY_MODES : STUDY_MODES),
    [isListDeck]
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
      !isListDeck ||
      !currentCardId ||
      !Array.isArray(currentListItems)
    ) {


      setShuffledListItems([]);


      return;


    }


    setShuffledListItems(shuffle(currentListItems));


  }, [
    isListDeck,
    currentCardId,
    currentListItems,
    activeDeckId,
    view,
    currentIndex,
  ]);




  useEffect(() => {


    const isCurrentListMode = LIST_MODE_IDS.includes(mode);


    if (isListDeck) {


      if (!isCurrentListMode) {


        setMode("list-written");


      }


    } else if (isCurrentListMode) {


      setMode("written");


    }


  }, [isListDeck, mode]);





  useEffect(() => {


    if (typeof window === "undefined") return;


    try {


      const raw = window.localStorage.getItem(STORAGE_KEY);


      if (!raw) return;


      const parsed = JSON.parse(raw);


      if (parsed.decks && Array.isArray(parsed.decks) && parsed.decks.length > 0) {


        const normalizedDecks = parsed.decks
          .filter(Boolean)
          .map((deck) => {
            const kind = deck.kind === "list" ? "list" : "normal";
            const cardsArray = Array.isArray(deck.cards) ? deck.cards : [];
            const normalizedCards = cardsArray.map((card) => {
              if (!card) {
                return card;
              }

              const fixedBack = fixMojibakeString(card.back);
              const splitBack = splitNoteFromText(fixedBack || "");
              const normalizedNote =
                typeof card.note === "string"
                  ? fixMojibakeString(card.note)
                  : splitBack.note;
              const cleanedBack = splitBack.main || fixedBack || "";

              const baseCard = {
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
              };

              if (kind !== "list") {
                return baseCard;
              }

              const listItemsArray = Array.isArray(card.listItems)
                ? card.listItems
                : typeof card.listItems === "string"
                  ? card.listItems
                    .split("/")
                    .map((item) => item.trim())
                    .filter(Boolean)
                  : [];

              return {
                ...baseCard,
                listItems: listItemsArray.map((item) =>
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


        setDecks(normalizedDecks);


      }


      if (typeof parsed.activeDeckId === "string") {


        setActiveDeckId(parsed.activeDeckId);


      }


      if (typeof parsed.currentIndex === "number") {


        setCurrentIndex(parsed.currentIndex);


      }


      if (typeof parsed.studiedToday === "number") {


        setStudiedToday(parsed.studiedToday);


      }


      if (typeof parsed.view === "string") {


        setView(parsed.view);


      }


    } catch (error) {


      console.error("Error loading saved progress:", error);


    }


  }, []);





  const getAverageScore = (card) => {


    const attempts = card.totalAttempts ?? 0;


    const accum = card.totalScoreAccum ?? 0;


    if (attempts === 0) return 0;


    return accum / attempts;


  };





  const getCardRarity = (card) => {


    const perfectDays = card.perfectDays ?? [];


    if (perfectDays.length >= 100) return "legendary";


    if (perfectDays.length >= 50) return "epic";


    return "normal";


  };





  const getBinderCardColor = (card) => {


    const rarity = getCardRarity(card);


    if (rarity === "legendary") {


      return "linear-gradient(135deg, #facc15, #f97316)";


    }


    if (rarity === "epic") {


      return "linear-gradient(135deg, #e5e7eb, #9ca3af)";


    }


    const progress = Math.min(100, Math.max(0, card.colorProgress ?? 0));


    if (progress <= 10) return "linear-gradient(135deg, #f3f4f6, #e5e7eb)";


    if (progress <= 30) return "linear-gradient(135deg, #e0f2fe, #c7d2fe)";


    if (progress <= 50) return "linear-gradient(135deg, #bae6fd, #7dd3fc)";


    if (progress <= 70) return "linear-gradient(135deg, #bbf7d0, #86efac)";


    if (progress <= 90) return "linear-gradient(135deg, #86efac, #4ade80)";


    return "linear-gradient(135deg, #4ade80, #16a34a)";


  };





  const chunkCards = (cardList, pageSize = 60) => {


    const pages = [];


    for (let i = 0; i < cardList.length; i += pageSize) {


      pages.push(cardList.slice(i, i + pageSize));


    }


    return pages;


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





    const available = ["written", "initials", "mental", "reorder"];


    if (getClozeTemplateForCard(card)) {


      available.push("cloze");


    }


    if (cards.length >= 3) {


      available.push("choice");


    }


    const randomIndex = Math.floor(Math.random() * available.length);


    setCurrentRandomMode(available[randomIndex]);


  }, [mode, currentIndex, currentCard, studyCardsLength]);





  useEffect(() => {


    if (
      !isListDeck ||
      !currentCard ||
      !Array.isArray(currentCard.listItems) ||
      shuffledListItems.length === 0
    ) {


      setListSlotsInputs((prev) => (prev.length === 0 ? prev : []));


      return;


    }


    setListSlotsInputs(new Array(shuffledListItems.length).fill(""));


  }, [isListDeck, currentCard, shuffledListItems]);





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





    if (card && isListDeck && effectiveMode === "list-mixed") {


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
    isListDeck,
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


      setCurrentIndex(0);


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





  useEffect(() => {


    if (typeof window === "undefined") return;


    try {


      const payload = {


        decks,


        activeDeckId,


        currentIndex,


        studiedToday,


        view,


      };


      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));


    } catch (error) {


      console.error("Error saving progress:", error);


    }


  }, [decks, activeDeckId, currentIndex, studiedToday, view]);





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


    } else if (quality <= 2) {


      setAnswerMood("failure");


    } else {


      setAnswerMood("partial");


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

  const handleOpenCreateCardForDeck = (deckId) => {
    setBinderCardDeckId(deckId);
    setBinderCardFront("");
    setBinderCardBack("");
    setBinderCardNote("");
    setBinderCardError("");
    setShowBinderCreateCard(true);
  };

  const handleCreateCardFromBinder = () => {
    const targetDeck = decks.find((d) => d.id === binderCardDeckId);
    if (!targetDeck) {
      setBinderCardError("Debes elegir un mazo válido.");
      return;
    }
    const front = (binderCardFront || "").trim();
    const rawBack = (binderCardBack || "").trim();
    const note = (binderCardNote || "").trim();
    if (!front || !rawBack) {
      setBinderCardError("Pregunta y respuesta son obligatorias.");
      return;
    }

    let backText = rawBack;
    let keywords = [];
    let listItems = [];

    if (targetDeck.kind === "list") {
      listItems = rawBack
        .split("/")
        .map((s) => s.trim())
        .filter(Boolean);
      backText = listItems.join(" / ");
      if (listItems.length === 0) {
        setBinderCardError("Ingresa al menos un ítem separado por / para un mazo de listas.");
        return;
      }
    } else {
      const { cleanDefinition, keywords: extracted } = extractKeywordsFromDefinition(rawBack);
      backText = cleanDefinition;
      keywords = extracted;
    }

    const newCard = createEmptyCard({
      front,
      backText,
      note,
      isList: targetDeck.kind === "list",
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
  };

  const handleBinderEditSave = (cardId, payload) => {
    if (!cardId) return;

    const deckWithCard = decks.find(
      (deck) => Array.isArray(deck.cards) && deck.cards.some((item) => item.id === cardId)
    );

    if (!deckWithCard) return;

    const trimmedFront = (payload?.front || "").trim();
    const rawBackInput = (payload?.backText || "").trim();
    const providedNote = (payload?.note || "").trim();
    const updatedCoverImage = payload?.coverImage || "";

    if (!trimmedFront || !rawBackInput) {
      return;
    }

    const { main: backWithoutNote, note: inlineNote } = splitNoteFromText(rawBackInput);
    const finalNote = providedNote || inlineNote || "";

    const isListDeck = deckWithCard.kind === "list";
    let updatedBack = backWithoutNote;
    let updatedKeywords = [];
    let updatedListItems = undefined;

    if (isListDeck) {
      updatedListItems = backWithoutNote
        .split("/")
        .map((item) => item.trim())
        .filter(Boolean);
      updatedBack = updatedListItems.join(" / ");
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
            ? {
                ...card,
                front: trimmedFront || card.front,
                back: updatedBack,
                note: finalNote,
                coverImage: updatedCoverImage,
                keywords: isListDeck ? [] : updatedKeywords,
                ...(isListDeck ? { listItems: updatedListItems || [] } : {}),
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
        keywords: isListDeck ? [] : updatedKeywords,
      };

      if (isListDeck) {
        nextPreview.listItems = updatedListItems || [];
      }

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


    const isListDeck = activeBulkDeck.kind === "list";





    if (!trimmed) {


      setBulkError(


        isListDeck


          ? "Debes pegar al menos una línea con el formato 'Concepto: elemento 1 / elemento 2 / elemento 3'."


          : "Debes pegar al menos una línea con el formato 1.- Pregunta / Respuesta."


      );


      setBulkMessage("");


      return;


    }





    const { newCards, ignoredCount } = isListDeck


      ? parseBulkListQuestions(trimmed)


      : parseBulkQuestions(trimmed);





    if (newCards.length === 0) {


      setBulkError(


        isListDeck


          ? "No se pudo importar ninguna tarjeta. Revisa el formato (usa ':' para separar el concepto de la lista y '/' para separar los elementos)."


          : "No se pudo importar ninguna tarjeta. Revisa el formato (usa una barra / para separar pregunta y respuesta)."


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





  const handleDeleteDeck = () => {


    const deckToDelete = decks.find((deck) => deck.id === bulkTargetDeckId);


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


  };





  const handleWrittenCheck = () => {


    if (!currentCard) return;

    setPopupCorrectAnswer(getCardBackText(currentCard));

    setPopupNote(currentCard?.note || "");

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


      !isListDeck &&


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
    setPopupUserAnswer(trimmedAnswer);
    setPopupKeywords(currentCard?.keywords || []);
    setPopupFeedbackDetails(feedback);
    setShowCorrectionPopup(true);


    // Auto-mood and auto-grade logic disabled in favor of popup
    /*
    if (finalScore >= 80) {
      setAnswerMood("success");
    } else if (finalScore < 40) {
      setAnswerMood("failure");
    } else {
      setAnswerMood("neutral");
    }

    if (finalScore >= 80 || (recommendation && recommendation.quality === 5)) {
      triggerSuccessGRP("written");
    }

    if (finalScore >= 95) {
      if (!hasGradedCurrent) {
        handleGrade(5);
      }
    }
    */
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


    setPopupCorrectAnswer(getCardBackText(currentCard));

    setPopupNote(currentCard?.note || "");
    setPopupUserAnswer(option.text || "");
    setPopupKeywords(currentCard?.keywords || []);
    setPopupFeedbackDetails(null);
    setPopupSelectedGrade(null);
    setShowCorrectionPopup(true);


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





  if (currentCard) {


    const rawListItems = Array.isArray(currentCard.listItems)


      ? currentCard.listItems


      : [];


    const listItems =


      shuffledListItems.length > 0 ? shuffledListItems : rawListItems;





    if (isListDeck) {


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


        };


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

          const matches = result.correct.map((official, idx) => ({
            officialIndex: idx,
            official,
            userIndex: idx,
            user: userEntries[idx] || official,
            score: result.scorePercent,
          }));


          setListFeedback(result);


          setListSlotsChecked(true);

          setPopupCorrectAnswer(
            `Aciertos: ${result.correctCount} de ${result.totalExpected} (${result.scorePercent}%)\n` +
            (result.missing.length > 0
              ? `Correctos que no ingresaste: ${result.missing.join(", ")}`
              : "Seleccionaste todos los correctos")
          );
          setPopupNote(currentCard?.note || "");
          setPopupUserAnswer(userEntries.join(", "));
          setPopupKeywords([]);
          setPopupFeedbackDetails({
            score: result.scorePercent,
            keywordStats: null,
            recommendation: mapScoreToRecommendation(result.scorePercent),
          });
          setPopupSelectedGrade(null);
          setShowCorrectionPopup(true);


        };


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

          const correctText = `Aciertos: ${result.correctCount} de ${result.totalExpected} (${result.scorePercent}%)`;
          const missingText =
            result.missing.length > 0
              ? `Correctos que no seleccionaste: ${result.missing.join(", ")}`
              : "Seleccionaste todos los correctos";

          setPopupCorrectAnswer(`${correctText}\n${missingText}`);
          setPopupNote(currentCard?.note || "");
          setPopupUserAnswer(selectedArray.join(", "));
          setPopupKeywords([]);
          setPopupFeedbackDetails({
            score: result.scorePercent,
            keywordStats: null,
            recommendation: mapScoreToRecommendation(result.scorePercent),
          });
          setPopupSelectedGrade(null);
          setShowCorrectionPopup(true);


        };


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


              onClick={handleWrittenCheck}


            >


              Comprobar


            </button>


          </div>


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
          setPopupCorrectAnswer(getCardBackText(currentCard));
          setPopupNote(currentCard?.note || "");
          setPopupUserAnswer(userCombined);
          setPopupKeywords(currentCard?.keywords || []);
          setPopupFeedbackDetails(null);
          setPopupSelectedGrade(null);
          setShowCorrectionPopup(true);


          const allCorrect = gaps.every((gap, index) => {


            const user = clozeInputs[index] || "";


            return normalizeForCompare(user) === normalizeForCompare(gap);


          });


          if (allCorrect) {


            triggerSuccessGRP("cloze");


          }


        };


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


              onClick={() => setShowOfficialBack(true)}


            >


              Mostrar respuesta completa


            </button>


          </div>


          {showOfficialBack && (


            <div style={feedbackCardStyle}>


              <h4 style={{ marginTop: 0 }}>Respuesta oficial</h4>


              <p>{getCardBackText(currentCard)}</p>


              {renderEvaluationButtonsStandard()}


            </div>


          )}


        </div>


      );


    } else if (effectiveMode === "mental") {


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


            onClick={() => setShowOfficialBack(true)}


          >


            Mostrar respuesta


          </button>


          {showOfficialBack && (


            <div style={feedbackCardStyle}>


              <h4 style={{ marginTop: 0 }}>Respuesta oficial</h4>


              <p>{getCardBackText(currentCard)}</p>


              {renderEvaluationButtonsMental()}


            </div>


          )}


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
              style={getButtonStyle(view === "binder" ? "primary" : "secondary")}
              onClick={() => setView("binder")}
            >
              <Layers3 size={18} />
              Card Binder
            </button>
          </div>
        </header>





        {view === "study" && (

          <>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: isMobile ? "1fr" : "1.7fr 1fr",
                gap: "1rem",
                alignItems: "stretch",
              }}
            >
              <div>
                <section
                  style={{
                    ...layoutStyles.studyCard,
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                  }}
                >
                  <div style={layoutStyles.sectionTitle}>Tarjeta actual</div>
                  {currentCard ? (
                    <>
                      <div
                        style={{
                          color: colors.muted,
                          marginBottom: "0.4rem",
                          fontWeight: 600,
                        }}
                      >
                        Tarjeta {currentIndex + 1} / {studyCardsLength}
                      </div>
                      {reactionGifSrc && (
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            gap: "0.5rem",
                            marginBottom: "1rem",
                            padding: "0.75rem 0.9rem",
                            borderRadius: "16px",
                            background: "#f8fafc",
                            border: `1px solid ${colors.border}`,
                          }}
                        >
                          <div
                            style={{
                              width: "100%",
                              maxWidth: "520px",
                              aspectRatio: "16 / 9",
                              borderRadius: "18px",
                              overflow: "hidden",
                              background: "#0f172a",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              boxShadow: "0 12px 30px rgba(15,23,42,0.2)",
                            }}
                          >
                            <img
                              src={`${assetBase}${reactionGifSrc}`}
                              alt="Reaccion"
                              style={{ width: "100%", height: "100%", objectFit: "contain" }}
                            />
                          </div>
                        </div>
                      )}
                      <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
                        {modeContent}
                      </div>
                    </>
                  ) : (
                    <p style={{ color: colors.muted }}>
                      No hay tarjetas en este mazo. Importa nuevas tarjetas o elige otro mazo.
                    </p>
                  )}
                </section>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
                <section style={layoutStyles.studyCard}>
                  <div
                    style={{
                      ...layoutStyles.sectionTitle,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "0.5rem",
                    }}
                  >
                    <span>Barra de controles</span>
                    {isMobile && (
                      <button
                        className="study-btn secondary"
                        style={{ ...getButtonStyle("secondary"), padding: "0.35rem 0.75rem", fontSize: "0.85rem" }}
                        onClick={() => setControlsOpen((prev) => !prev)}
                      >
                        {controlsOpen ? "Ocultar" : "Mostrar"}
                      </button>
                    )}
                  </div>

                  {(!isMobile || controlsOpen) && (
                    <div style={layoutStyles.controlsBar}>
                      <div style={controlCardStyle}>
                        <div style={controlLabelStyle}>Mazo</div>
                        <select
                          value={activeDeckId}
                          onChange={(e) => setActiveDeckId(e.target.value)}
                          style={selectStyle}
                        >
                          {decks.map((deck) => (
                            <option key={deck.id} value={deck.id}>
                              {deck.name} {deck.kind === "list" ? "?? [Lista]" : ""}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div style={controlCardStyle}>
                        <div style={controlLabelStyle}>Modo de estudio</div>
                        <select
                          value={mode}
                          onChange={(e) =>
                            setMode(/** @type {StudyModeId} */(e.target.value))
                          }
                          style={selectStyle}
                        >
                          {modeOptions.map((studyMode) => (
                            <option key={studyMode.id} value={studyMode.id}>
                              {studyMode.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}
                </section>

                <section style={layoutStyles.summaryCard}>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
                    <div style={summaryStatItemStyle}>
                      <span style={summaryStatLabelStyle}>Tarjetas estudiadas hoy</span>
                      <span style={summaryStatValueStyle}>{studiedToday}</span>
                    </div>
                    <div style={summaryStatItemStyle}>
                      <span style={summaryStatLabelStyle}>Vencidas hoy</span>
                      <span style={summaryStatValueStyle}>{dueCount}</span>
                    </div>
                    <div style={summaryStatItemStyle}>
                      <span style={summaryStatLabelStyle}>Tarjetas en el mazo</span>
                      <span style={summaryStatValueStyle}>{cards.length}</span>
                    </div>
                    <div style={summaryStatItemStyle}>
                      <span style={summaryStatLabelStyle}>Modo seleccionado</span>
                      <span
                        style={{
                          ...summaryStatValueStyle,
                          fontSize: "1.05rem",
                          color: colors.primaryDark,
                        }}
                      >
                        {getModeLabel(effectiveMode)}
                      </span>
                    </div>
                  </div>
                </section>

                <section style={{ ...layoutStyles.studyCard, background: "#0b1224", color: "#e5e7eb" }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "0.65rem",
                    }}
                  >
                    <div>
                      <div style={{ fontSize: "0.8rem", opacity: 0.8 }}>Progreso en el mazo</div>
                      <div style={{ fontSize: "0.7rem", opacity: 0.7 }}>Vista estilo Album</div>
                    </div>
                  </div>

                  <div style={miniBinderGridStyle}>
                    {(() => {
                      const maxSlots = Math.min(cards.length, 30);
                      const displayCards = cards.slice(0, maxSlots);
                      const extra = Math.max(0, cards.length - maxSlots);

                      return displayCards.map((card, index) => {
                        const seen = seenCardIds.has(card.id);
                        const quality = cardQualities[card.id];
                        const isCurrent = currentCard && card.id === currentCard.id;
                        const isOverflowSlot = extra > 0 && index === maxSlots - 1;
                        let bgColor;
                        if (isOverflowSlot) {
                          bgColor = "linear-gradient(135deg, #111827, #020617)";
                        } else if (quality === 5) {
                          bgColor = "linear-gradient(135deg, #22c55e, #16a34a)";
                        } else if (quality === 3) {
                          bgColor = "linear-gradient(135deg, #fdba74, #f97316)";
                        } else if (quality === 1) {
                          bgColor = "linear-gradient(135deg, #fecaca, #ef4444)";
                        } else if (seen) {
                          bgColor = "linear-gradient(135deg, #60a5fa, #38bdf8)";
                        } else {
                          bgColor = "#1f2937";
                        }

                        return (
                          <div key={card.id} style={miniBinderCardStyle}>
                            <div
                              style={{
                                ...miniBinderCardInnerStyle,
                                background: bgColor,
                                boxShadow: !isOverflowSlot && isCurrent
                                  ? "0 0 0 2px rgba(167,139,250,0.9)"
                                  : "none",
                                color: isOverflowSlot ? "#e5e7eb" : "transparent",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontWeight: 700,
                              }}
                            >
                              {isOverflowSlot ? `+${extra}` : ""}
                            </div>
                          </div>
                        );
                      });
                    })()}
                  </div>
                  <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "0.75rem" }}>
                    <button
                      type="button"
                      className="study-btn primary"
                      style={{ ...getButtonStyle("primary"), padding: "0.7rem 1rem" }}
                      onClick={goToNextCard}
                    >
                      Siguiente tarjeta
                    </button>
                  </div>
                </section>
              </div>
            </div>

          </>

        )}
        {view === "bank" && (
          <section style={layoutStyles.studyCard}>
            <div style={layoutStyles.sectionTitle}>Ingreso de cuestionarios</div>

            <h2
              style={{
                margin: 0,
                marginBottom: "0.5rem",
                fontSize: "1.4rem",
                color: colors.text,
              }}
            >
              Carga masiva de preguntas y respuestas
            </h2>

            <p
              style={{
                color: colors.muted,
                marginBottom: "1rem",
                fontSize: "0.95rem",
              }}
            >
              {isListTarget ? (
                <>
                  En modo <strong>MAZO LISTA</strong>, pega una lista por l?nea en el siguiente formato:
                  <br />
                  <code>
                    Modos de adquirir el dominio: Ocupaci?n / Tradici?n / Prescripci?n / Accesi?n / Ley
                  </code>
                  <br />
                  Tambi?n puedes incluir numeraci?n:
                  <br />
                  <code>
                    1.- Derechos reales del 577: Dominio / Herencia / Usufructo / Uso y habitaci?n / ...
                  </code>
                </>
              ) : (
                <>
                  Pega tu listado de preguntas en el siguiente formato, una por l?nea:
                  <br />
                  <code>
                    1.- Definici?n de arrendamiento / El arrendamiento es un contrato...
                  </code>
                </>
              )}
              <br />
              <span style={{ color: colors.textLight }}>
                Puedes agregar notas escribiendo "#" al final de la l?nea; todo lo que siga se mostrar? en los pop ups pero no se eval?a como respuesta.
              </span>
              Pulsa una carta para ver su pregunta, respuesta, nota y estadisticas.


            </p>

            <div
              style={{
                marginBottom: "1.25rem",
                paddingBottom: "1rem",
                borderBottom: `1px dashed ${colors.border}`,
              }}
            >
              <div style={{ marginBottom: "0.5rem" }}>
                <span style={{ fontWeight: 600, color: colors.text }}>
                  Crear nuevo mazo
                </span>
                <span
                  style={{
                    fontSize: "0.85rem",
                    color: colors.muted,
                    marginLeft: "0.5rem",
                  }}
                >
                  (por ejemplo: "Arrendamiento", "Obligaciones", "Derecho Real
                  de Prenda")
                </span>
              </div>

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "0.5rem",
                  alignItems: "center",
                }}
              >
                <input
                  type="text"
                  value={newDeckName}
                  onChange={(e) => setNewDeckName(e.target.value)}
                  style={{ ...textInputStyle, maxWidth: "260px" }}
                  placeholder="Nombre del nuevo mazo"
                />
                <label
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.25rem",
                    fontSize: "0.85rem",
                    color: colors.muted,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={newDeckIsList}
                    onChange={(e) => setNewDeckIsList(e.target.checked)}
                  />
                  Mazo de listas (MAZO LISTA)
                </label>
                <button
                  type="button"
                  className="study-btn primary"
                  style={getButtonStyle("primary")}
                  onClick={handleCreateDeck}
                >
                  Crear mazo
                </button>
              </div>

              {deckError && (
                <p style={{ color: "#dc2626", marginTop: "0.25rem" }}>{deckError}</p>
              )}

              {deckMessage && (
                <p style={{ color: "#16a34a", marginTop: "0.25rem" }}>
                  {deckMessage}
                </p>
              )}
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                gap: "1rem",
              }}
            >
              <div>
                <label style={{ fontWeight: 600, color: colors.text }}>
                  Selecciona el mazo de destino
                </label>
                <select
                  value={bulkTargetDeckId}
                  onChange={(e) => setBulkTargetDeckId(e.target.value)}
                  style={selectStyle}
                >
                  {decks.map((deck) => (
                    <option key={deck.id} value={deck.id}>
                      {deck.name} {deck.kind === "list" ? "?? [Lista]" : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ fontWeight: 600, color: colors.text }}>
                  Modo de fusi?n
                </label>
                <select
                  value={bulkMergeMode}
                  onChange={(e) => setBulkMergeMode(e.target.value)}
                  style={selectStyle}
                >
                  <option value="append">Anexar (no borrar cartas existentes)</option>
                  <option value="replace">Reemplazar (sobrescribir mazo)</option>
                </select>
                {bulkMergeMode === "replace" && (
                  <p
                    style={{
                      color: "#dc2626",
                      fontSize: "0.85rem",
                      marginTop: "0.35rem",
                    }}
                  >
                    ??Esta opci?n eliminar? las tarjetas actuales del mazo
                    seleccionado y las reemplazar? por las nuevas.
                  </p>
                )}
              </div>
            </div>

            <div>
              <label style={{ fontWeight: 600, color: colors.text }}>
                Pegado del cuestionario
              </label>
              <textarea
                value={bulkQuestionsText}
                onChange={(e) => setBulkQuestionsText(e.target.value)}
                style={{ ...textAreaStyle, minHeight: "200px" }}
                placeholder={
                  isListTarget
                    ? `Ejemplo:
Modos de adquirir el dominio: Ocupacion / Tradicion / Prescripcion / Accesion / Ley
Derechos reales del 577: Dominio / Herencia / Usufructo / Uso y habitacion / Servidumbres / Prenda / Hipoteca # Nota opcional sobre esta lista`
                    : `Ejemplo:
1.- Definicion de arrendamiento / El arrendamiento es un contrato en que...
2.- Elementos esenciales / La condicion resolutoria tacita permite...
3.- Responsabilidad / Juicio normativo en que se atribuye la obligacion de reparar a un sujeto por danio # Esta definicion viene del manual
`
                }
              />
            </div>

            <div style={{ marginTop: "1rem" }}>
              <button
                type="button"
                className="study-btn primary"
                style={getButtonStyle("primary")}
                onClick={handleBulkImport}
              >
                Procesar cuestionario e importar tarjetas
              </button>
            </div>

            {bulkError && (
              <p style={{ color: "#dc2626", marginTop: "0.5rem" }}>{bulkError}</p>
            )}
            {bulkMessage && (
              <p style={{ color: "#16a34a", marginTop: "0.5rem" }}>
                {bulkMessage}
              </p>
            )}
          </section>
        )}




        {view === "binder" && (


          <section style={layoutStyles.studyCard}>


            <div style={layoutStyles.sectionTitle}>Card Binder del mazo</div>


            <h2


              style={{


                margin: 0,


                marginBottom: "0.5rem",


                fontSize: "1.4rem",


                color: colors.text,


              }}


            >


              {activeDeck ? activeDeck.name : "Sin mazo"}


            </h2>





            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                marginBottom: "0.35rem",
                alignItems: "center",
              }}
            >
              <div />
              <button
                type="button"
                style={{ ...buttonStyles.base, ...buttonStyles.primary, padding: "0.55rem 0.9rem", fontWeight: 800 }}
                onClick={() => {
                  setBinderDeckError("");
                  setBinderDeckMessage("");
                  setShowBinderCreateDeck(true);
                }}
              >
                Crear mazo
              </button>
            </div>

            <div
              style={{
                display: "flex",
                gap: "0.4rem",
                flexWrap: "wrap",
                marginBottom: "0.6rem",
                alignItems: "flex-end",
              }}
            >
              {decks.map((deck, idx) => {
                const isActive = deck.id === activeDeckId;
                const color = binderTabColors[idx % binderTabColors.length];
                    return (
                  <button
                    key={deck.id}
                    type="button"
                    onClick={() => handleSelectBinderDeck(deck.id)}
                    style={{
                      border: isActive ? `2px solid ${colors.border}` : "1px solid rgba(15,23,42,0.1)",
                      background: `linear-gradient(135deg, ${color}, ${color}dd)`,
                      color: "#0b1021",
                      padding: "0.55rem 0.9rem 0.45rem",
                      borderTopLeftRadius: "12px",
                      borderTopRightRadius: "12px",
                      borderBottomLeftRadius: "4px",
                      borderBottomRightRadius: "4px",
                      boxShadow: isActive
                        ? "0 10px 18px rgba(0,0,0,0.18)"
                        : "0 6px 12px rgba(0,0,0,0.12)",
                      transform: isActive ? "translateY(0)" : "translateY(4px)",
                      transition: "transform 0.15s ease, box-shadow 0.15s ease",
                      cursor: isActive ? "default" : "pointer",
                      fontWeight: 800,
                      fontSize: "0.9rem",
                      minWidth: "130px",
                      textAlign: "center",
                    }}
                  >
                    <div style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {deck.name}
                    </div>
                    <div style={{ fontSize: "0.75rem", opacity: 0.85 }}>
                      {(deck.cards || []).length} cartas
                    </div>
                  </button>
                    );
                  })}
                </div>


            <p style={{ color: colors.muted, marginBottom: "1rem", fontSize: "0.95rem" }}>


              Cada carta se colorea según tu precisión histórica. Las cartas plateadas y

              doradas representan definiciones perfectas repetidas en días distintos.



            </p>





            {(!activeDeck || activeDeck.cards.length === 0) && (


              <div
                style={{
                  background: "radial-gradient(circle at top left, rgba(59,130,246,0.15), transparent 45%), #030712",
                  borderRadius: "18px",
                  padding: "1.25rem",
                  boxShadow: "inset 0 0 60px rgba(0,0,0,0.8), 0 30px 60px rgba(0,0,0,0.8)",
                  border: "1px solid rgba(148,163,184,0.2)",
                  marginBottom: "1rem",
                  position: "relative",
                  minHeight: "220px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#e5e7eb",
                  fontWeight: 700,
                  fontSize: "1rem",
                  textAlign: "center",
                }}
              >
                <span>Este mazo aún no tiene cartas.</span>
                <button
                  type="button"
                  onClick={() => handleOpenCreateCardForDeck(activeDeck?.id)}
                  style={{
                    position: "absolute",
                    right: "1rem",
                    bottom: "0.85rem",
                    background: "rgba(255,255,255,0.92)",
                    color: "#0b1021",
                    border: "1px solid rgba(15,23,42,0.15)",
                    borderRadius: "999px",
                    padding: "0.45rem 0.95rem",
                    fontSize: "0.85rem",
                    fontWeight: 800,
                    boxShadow: "0 10px 20px rgba(0,0,0,0.2)",
                    transition: "transform 0.12s ease",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = "translateY(-2px)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = "translateY(0)";
                  }}
                >
                  Crear carta
                </button>
              </div>


            )}





            {activeDeck && activeDeck.cards.length > 0 && (() => {


              const pages = chunkCards(activeDeck.cards, 60);


              const pageIndex = Math.min(binderPage, pages.length - 1);


              const pageCards = pages[pageIndex];





              return (


                <>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))",
                      gap: "0.6rem",
                      marginBottom: "0.75rem",
                      background: "linear-gradient(135deg, rgba(59,130,246,0.08), rgba(99,102,241,0.08))",
                      border: `1px solid ${colors.border}`,
                      borderRadius: "12px",
                      padding: "0.75rem 0.9rem",
                    }}
                  >
                    <div style={{ color: colors.muted }}>
                      <div style={{ fontSize: "0.78rem", letterSpacing: "0.04em", textTransform: "uppercase" }}>
                        Estudiadas hoy
                      </div>
                      <div style={{ fontWeight: 700, color: colors.primaryDark, fontSize: "1.1rem" }}>
                        {studiedToday}
                      </div>
                    </div>
                    <div style={{ color: colors.muted }}>
                      <div style={{ fontSize: "0.78rem", letterSpacing: "0.04em", textTransform: "uppercase" }}>
                        Vencidas hoy
                      </div>
                      <div style={{ fontWeight: 700, color: colors.primary, fontSize: "1.1rem" }}>
                        {dueCount}
                      </div>
                    </div>
                    <div style={{ color: colors.muted }}>
                      <div style={{ fontSize: "0.78rem", letterSpacing: "0.04em", textTransform: "uppercase" }}>
                        Tarjetas en mazo
                      </div>
                      <div style={{ fontWeight: 700, color: colors.primaryDark, fontSize: "1.1rem" }}>
                        {cards.length}
                      </div>
                    </div>
                    <div style={{ color: colors.muted }}>
                      <div style={{ fontSize: "0.78rem", letterSpacing: "0.04em", textTransform: "uppercase" }}>
                        Modo actual
                      </div>
                      <div style={{ fontWeight: 700, color: colors.primary, fontSize: "1rem" }}>
                        {getModeLabel(effectiveMode)}
                      </div>
                    </div>
                  </div>


                  <div
                    style={{
                      background: "radial-gradient(circle at top left, rgba(59,130,246,0.15), transparent 45%), #030712",
                      borderRadius: "18px",
                      padding: "1.25rem",
                      boxShadow:
                        "inset 0 0 60px rgba(0,0,0,0.8), 0 30px 60px rgba(0,0,0,0.8)",
                      border: "1px solid rgba(148,163,184,0.2)",
                      marginBottom: "1rem",
                      position: "relative",
                      position: "relative",
                    }}
                  >


                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: isMobile
                          ? "repeat(3, minmax(0, 1fr))"
                          : "repeat(auto-fill, minmax(120px, 1fr))",
                        gap: isMobile ? "0.6rem" : "0.75rem",
                      }}
                    >


                      {pageCards.map((card) => {


                        const progressValue = Math.min(


                          100,


                          Math.max(0, card.colorProgress ?? 0)


                        );


                        const rarity = getCardRarity(card);


                        const bg = getBinderCardColor(card);


                        const animalImage = getCardAnimalImage(card);


                        const perfectCount = (card.perfectDays ?? []).length;


                        const hasMvpBadge =


                          perfectCount >= 3 && (card.bestScore ?? 0) >= 95;


                        const isCurrentCard =


                          currentCard && card.id === currentCard.id;


                        const rarityFrame =


                          rarity === "legendary"


                            ? "linear-gradient(135deg, rgba(250,204,21,0.9), rgba(249,115,22,0.9))"


                            : rarity === "epic"


                              ? "linear-gradient(135deg, rgba(229,231,235,0.9), rgba(148,163,184,0.9))"


                              : "linear-gradient(135deg, rgba(15,23,42,0.95), rgba(15,23,42,0.8))";


                        const outerGlow =


                          rarity === "legendary"


                            ? "0 0 18px rgba(250,204,21,0.6)"


                            : rarity === "epic"


                              ? "0 0 16px rgba(148,163,184,0.45)"


                              : "0 12px 24px rgba(0,0,0,0.9)";


                        const finalShadow = isCurrentCard


                          ? `${outerGlow}, 0 0 0 2px rgba(96,165,250,0.9)`


                          : outerGlow;





                        return (
                          <div
                            key={card.id}
                            style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}
                          >
                            <motion.div


                              style={{
                                position: "relative",
                                width: "100%",
                                paddingTop: isMobile ? "135%" : "125%",
                                borderRadius: "12px",
                                background: rarityFrame,
                                boxShadow: finalShadow,
                                overflow: "hidden",
                                cursor: "pointer",
                              }}


                              whileHover={{ y: -4, scale: 1.02 }}


                              transition={{ type: "spring", stiffness: 220, damping: 18 }}

                              onClick={() => openBinderPreview(card)}
                              role="button"
                              tabIndex={0}
                              onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                  e.preventDefault();
                                  openBinderPreview(card);
                                }
                              }}


                            >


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


                                {/* stickers removidos */}


                                <div


                                  style={{


                                    position: "relative",


                                    borderRadius: "10px",


                                    background: bg,


                                    backgroundColor: "rgba(255,255,255,0.02)",


                                    border: "1px solid rgba(255,255,255,0.1)",


                                    backdropFilter: "blur(0.5px)",


                                    flex: 1,


                                    display: "flex",


                                    flexDirection: "column",


                                    padding: "6px",


                                    boxShadow: "inset 0 0 10px rgba(0,0,0,0.15)",


                                  }}


                                >

                                  {(card.coverImage || animalImage) && (
                                    <div
                                      style={{
                                        position: "relative",
                                        height: isMobile ? "70px" : "80px",
                                        borderRadius: "8px",
                                        overflow: "hidden",
                                        marginBottom: "0.45rem",
                                        border: "1px solid rgba(255,255,255,0.15)",
                                        background: "linear-gradient(135deg, rgba(255,255,255,0.08), rgba(15,23,42,0.35))",
                                      }}
                                    >
                                      <img
                                        src={card.coverImage || animalImage}
                                        alt={card.front || "Carátula"}
                                        style={{
                                          width: "100%",
                                          height: "100%",
                                          objectFit: "cover",
                                          display: "block",
                                        }}
                                      />
                                    </div>
                                  )}

                                  <div


                                    style={{


                                      fontSize: isMobile ? "0.66rem" : "0.72rem",


                                      fontWeight: 800,


                                      color: "#0f172a",


                                      textShadow: "0 1px 3px rgba(255,255,255,0.75)",


                                      textAlign: "center",


                                      lineHeight: 1.25,


                                      marginBottom: "0.5rem",


                                      display: "flex",


                                      alignItems: "center",


                                      justifyContent: "center",


                                      minHeight: "48px",


                                      padding: "0 4px",

                                      whiteSpace: isMobile ? "normal" : "nowrap",


                                      textOverflow: isMobile ? "unset" : "ellipsis",


                                    }}


                                    title={card.front}


                                  >


                                    {card.front}


                                  </div>


                                  <div


                                    style={{


                                      marginTop: "auto",


                                      fontSize: isMobile ? "0.6rem" : "0.62rem",


                                      color: "#0f172a",


                                      display: "flex",


                                      justifyContent: "space-between",


                                      alignItems: "center",


                                    }}


                                  >


                                    <span>{Math.round(progressValue)}%</span>


                                    <span


                                      style={{


                                        display: "inline-flex",


                                        alignItems: "center",


                                        gap: "0.2rem",


                                      }}


                                    >


                                      <Sparkles size={12} />


                                      {(card.perfectDays ?? []).length}


                                    </span>


                                  </div>


                                  {rarity !== "normal" && (


                                    <div


                                      style={{


                                        fontSize: "0.58rem",


                                        textAlign: "right",


                                        fontWeight: 700,


                                        color: "#0f172a",


                                        marginTop: "0.2rem",


                                      }}


                                    >


                                      {rarity === "legendary" ? "DORADA" : "PLATEADA"}


                                    </div>


                                  )}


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


                              </div>


                            </motion.div>
                            <div
                              style={{
                                fontSize: "0.7rem",
                                fontWeight: 700,
                                color: colors.text,
                                textAlign: "center",
                                minHeight: "1.6em",
                                textOverflow: "ellipsis",
                                overflow: "hidden",
                                whiteSpace: "nowrap",
                              }}
                              title={card.front || "Sin titulo"}
                            >
                              {card.front || "Sin titulo"}
                            </div>

                          </div>
                        );


                      })}

                      <button
                        type="button"
                        onClick={() => handleOpenCreateCardForDeck(activeDeck.id)}
                        style={{
                          position: "absolute",
                          right: "1rem",
                          bottom: "-0.35rem",
                          background: "rgba(255,255,255,0.92)",
                          color: "#0b1021",
                          border: "1px solid rgba(15,23,42,0.15)",
                          borderRadius: "999px",
                          padding: "0.45rem 0.95rem",
                          fontSize: "0.85rem",
                          fontWeight: 800,
                          boxShadow: "0 10px 20px rgba(0,0,0,0.2)",
                          transition: "transform 0.12s ease",
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.transform = "translateY(-2px)";
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.transform = "translateY(0)";
                        }}
                      >
                        Crear carta
                      </button>

                    </div>


                  </div>





                  <div


                    style={{


                      display: "flex",


                      justifyContent: "space-between",


                      alignItems: "center",


                      fontSize: "0.85rem",


                      color: colors.muted,


                    }}


                  >


                    <div>


                      Página {pageIndex + 1} de {pages.length} · {activeDeck.cards.length} cartas


                      en total


                    </div>


                    <div style={{ display: "flex", gap: "0.5rem" }}>


                      <button


                        type="button"


                        className="study-btn"


                        style={getButtonStyle("secondary", pageIndex === 0)}


                        onClick={() => setBinderPage((p) => Math.max(0, p - 1))}


                        disabled={pageIndex === 0}


                      >


                        Página anterior


                      </button>


                      <button


                        type="button"


                        className="study-btn"


                        style={getButtonStyle(


                          "secondary",


                          pageIndex === pages.length - 1


                        )}


                        onClick={() =>


                          setBinderPage((p) => Math.min(pages.length - 1, p + 1))


                        }


                        disabled={pageIndex === pages.length - 1}


                      >


                        Página siguiente


                      </button>


                    </div>


                  </div>


                </>


              );


            })()}


          </section>


        )}


      </div>
      {binderPreviewCard && (
        <BinderCardModal
          card={binderPreviewCard}
          onClose={closeBinderPreview}
          averageScore={binderAverageScore}
          wordSummary={binderWordSummary}
          onSave={handleBinderEditSave}
        />
      )}

      {showBinderCreateDeck && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(6,12,34,0.65)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1200,
            padding: "1.25rem",
          }}
          onClick={() => setShowBinderCreateDeck(false)}
        >
          <div
            style={{
              background: "linear-gradient(145deg, rgba(255,255,255,0.97), rgba(226,232,240,0.96))",
              borderRadius: "18px",
              padding: "1.25rem",
              width: "100%",
              maxWidth: "420px",
              boxShadow: "0 30px 70px rgba(15,23,42,0.25)",
              border: `1px solid ${colors.border}`,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
              <div style={{ fontWeight: 800, fontSize: "1.05rem", color: colors.text }}>Crear mazo</div>
              <button type="button" style={{ ...buttonStyles.base, ...buttonStyles.secondary, padding: "0.45rem 0.75rem" }} onClick={() => setShowBinderCreateDeck(false)}>
                Cerrar
              </button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              <div>
                <div style={{ ...controlLabelStyle, marginBottom: "0.2rem" }}>Nombre del mazo</div>
                <input
                  value={binderDeckName}
                  onChange={(e) => setBinderDeckName(e.target.value)}
                  style={{ ...textInputStyle, width: "100%" }}
                  placeholder="Ej: Obligaciones, Penal general..."
                />
              </div>
              <label style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", fontSize: "0.9rem", color: colors.text }}>
                <input type="checkbox" checked={binderDeckIsList} onChange={(e) => setBinderDeckIsList(e.target.checked)} />
                Es un mazo de listas (usa ítems separados por /).
              </label>
              {binderDeckError && <div style={{ color: "#b91c1c", fontWeight: 700 }}>{binderDeckError}</div>}
              {binderDeckMessage && <div style={{ color: "#15803d", fontWeight: 700 }}>{binderDeckMessage}</div>}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.5rem" }}>
                <button
                  type="button"
                  style={{ ...buttonStyles.base, ...buttonStyles.secondary, padding: "0.55rem 0.9rem" }}
                  onClick={() => setShowBinderCreateDeck(false)}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  style={{ ...buttonStyles.base, ...buttonStyles.primary, padding: "0.55rem 0.9rem", fontWeight: 800 }}
                  onClick={handleCreateDeckFromBinder}
                >
                  Crear mazo
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showBinderCreateCard && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(6,12,34,0.65)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1200,
            padding: "1.25rem",
          }}
          onClick={() => setShowBinderCreateCard(false)}
        >
          <div
            style={{
              background: "linear-gradient(145deg, rgba(255,255,255,0.97), rgba(226,232,240,0.96))",
              borderRadius: "18px",
              padding: "1.25rem",
              width: "100%",
              maxWidth: "520px",
              boxShadow: "0 30px 70px rgba(15,23,42,0.25)",
              border: `1px solid ${colors.border}`,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
              <div style={{ fontWeight: 800, fontSize: "1.05rem", color: colors.text }}>Crear carta</div>
              <button type="button" style={{ ...buttonStyles.base, ...buttonStyles.secondary, padding: "0.45rem 0.75rem" }} onClick={() => setShowBinderCreateCard(false)}>
                Cerrar
              </button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              <div>
                <div style={{ ...controlLabelStyle, marginBottom: "0.2rem" }}>Pregunta</div>
                <input
                  value={binderCardFront}
                  onChange={(e) => setBinderCardFront(e.target.value)}
                  style={{ ...textInputStyle, width: "100%" }}
                  placeholder="Pregunta / frente de la carta"
                />
              </div>
              <div>
                <div style={{ ...controlLabelStyle, marginBottom: "0.2rem" }}>
                  Respuesta {binderCardDeckId && decks.find((d) => d.id === binderCardDeckId)?.kind === "list" ? "(usa / entre ítems)" : "(usa [palabras clave])"}
                </div>
                <textarea
                  value={binderCardBack}
                  onChange={(e) => setBinderCardBack(e.target.value)}
                  style={{ ...textAreaStyle, width: "100%" }}
                  rows={4}
                  placeholder="Respuesta oficial; usa / para separar ítems en mazos de listas o [corchetes] para palabras clave."
                />
              </div>
              <div>
                <div style={{ ...controlLabelStyle, marginBottom: "0.2rem" }}>Nota (opcional)</div>
                <textarea
                  value={binderCardNote}
                  onChange={(e) => setBinderCardNote(e.target.value)}
                  style={{ ...textAreaStyle, width: "100%" }}
                  rows={2}
                  placeholder="Notas o contexto adicional"
                />
              </div>
              {binderCardError && <div style={{ color: "#b91c1c", fontWeight: 700 }}>{binderCardError}</div>}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.5rem" }}>
                <button
                  type="button"
                  style={{ ...buttonStyles.base, ...buttonStyles.secondary, padding: "0.55rem 0.9rem" }}
                  onClick={() => setShowBinderCreateCard(false)}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  style={{ ...buttonStyles.base, ...buttonStyles.primary, padding: "0.55rem 0.9rem", fontWeight: 800 }}
                  onClick={handleCreateCardFromBinder}
                >
                  Crear carta
                </button>
              </div>
            </div>
          </div>
        </div>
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
        }}
        selectedGrade={popupSelectedGrade}
        keywords={popupKeywords}
        feedbackDetails={popupFeedbackDetails}
        reactionGifSrc={`${assetBase}${reactionGifSrc}`}
      />
    </div>
  );





}



























