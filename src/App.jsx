import React, { useEffect, useMemo, useRef, useState } from "react";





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











/** @typedef {import("./config/studyModes").StudyModeId} StudyModeId */











const choiceOptionsGridStyle = {





  display: "grid",





  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",





  gap: "0.85rem",





  marginTop: "0.75rem",





};











const choiceOptionStyle = {





  borderRadius: "16px",





  padding: "0.9rem 1rem",





  border: `1px solid ${colors.border}`,





  background: "#fff",





  boxShadow: "0 10px 18px rgba(15, 23, 42, 0.06)",





  cursor: "pointer",





  transition: "transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease",





};











const LIST_STUDY_MODES = [





  { id: "list-written", label: "Listado escrito" },





  { id: "list-slots", label: "Listado casillas" },





  { id: "list-mixed", label: "Listado mezclado" },





];











const LIST_MODE_IDS = LIST_STUDY_MODES.map((mode) => mode.id);

// Puntaje minimo para considerar coincidencia aproximada en modos de lista.
const LIST_FUZZY_THRESHOLD = 0.6;

// Palabras vacías (artículos, preposiciones) que se omiten al comparar listas.
const LIST_STOPWORDS = [
  "de",
  "del",
  "la",
  "las",
  "el",
  "los",
  "un",
  "una",
  "unos",
  "unas",
  "y",
  "o",
  "en",
  "a",
  "al",
  "por",
];











const REACTION_GIFS = {

  neutral: "glep-smiling-friends.gif",

  success: "glep-dance.gif",

  failure: "enojado.gif",

};



const MOJIBAKE_REPLACEMENTS = [
  ["\u00c3\u00a1", "\u00e1"],
  ["\u00c3\u00a9", "\u00e9"],
  ["\u00c3\u00ad", "\u00ed"],
  ["\u00c3\u00b3", "\u00f3"],
  ["\u00c3\u00ba", "\u00fa"],
  ["\u00c3\u00b1", "\u00f1"],
  ["\u00c3\u0081", "\u00c1"],
  ["\u00c3\u0089", "\u00c9"],
  ["\u00c3\u008d", "\u00cd"],
  ["\u00c3\u0093", "\u00d3"],
  ["\u00c3\u009a", "\u00da"],
  ["\u00c3\u0091", "\u00d1"],
  ["\u00c3\u00bc", "\u00fc"],
  ["\u00c3\u009c", "\u00dc"],
  ["\u00c3\u00a0", "\u00e0"],
  ["\u00c3\u00a8", "\u00e8"],
  ["\u00c3\u00ac", "\u00ec"],
  ["\u00c3\u00b2", "\u00f2"],
  ["\u00c3\u00b9", "\u00f9"],
  ["\u00c3\u00a7", "\u00e7"],
  ["\u00c3\u00aa", "\u00ea"],
  ["\u00c3\u00b4", "\u00f4"],
  ["\u00c3\u00bb", "\u00fb"],
  ["\u00c3\u00af", "\u00ef"],
  ["\u00c2\u00bf", "\u00bf"],
  ["\u00c2\u00a1", "\u00a1"],
  ["\u00c2\u00b7", "\u00b7"],
  ["\u00c2\u00ba", "\u00ba"],
  ["\u00c2\u00aa", "\u00aa"],
];




const fixMojibakeString = (value) => {

  if (typeof value !== "string" || value.length === 0) return value;

  let result = value;

  for (const [bad, good] of MOJIBAKE_REPLACEMENTS) {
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

// Llave de comparacion para listas: elimina stopwords.
function normalizeListSimilarityKey(str) {

  return removeDiacritics(str)

    .toLowerCase()

    .split(/[^a-z0-9]+/)

    .filter((token) => token && !LIST_STOPWORDS.includes(token))

    .join("");

}

function computeListItemSimilarity(a, b) {

  const ref = normalizeForCompare(a);

  const candidate = normalizeForCompare(b);

  const refLight = normalizeListSimilarityKey(a);

  const candidateLight = normalizeListSimilarityKey(b);

  if (ref.length === 0 || candidate.length === 0) {

    return 0;

  }

  const rows = ref.length + 1;

  const cols = candidate.length + 1;

  const dp = Array.from({ length: rows }, () => new Array(cols).fill(0));

  for (let i = 1; i < rows; i++) {

    for (let j = 1; j < cols; j++) {

      if (ref[i - 1] === candidate[j - 1]) {

        dp[i][j] = dp[i - 1][j - 1] + 1;

      } else {

        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);

      }

    }

  }

  const lcs = dp[rows - 1][cols - 1];

  const precision = lcs / candidate.length;

  const recall = lcs / ref.length;

  const scoreFull = (precision + recall) / 2;

  if (refLight.length === 0 || candidateLight.length === 0) {

    return scoreFull;

  }

  const rowsLight = refLight.length + 1;

  const colsLight = candidateLight.length + 1;

  const dpLight = Array.from({ length: rowsLight }, () => new Array(colsLight).fill(0));

  for (let i = 1; i < rowsLight; i++) {

    for (let j = 1; j < colsLight; j++) {

      if (refLight[i - 1] === candidateLight[j - 1]) {

        dpLight[i][j] = dpLight[i - 1][j - 1] + 1;

      } else {

        dpLight[i][j] = Math.max(dpLight[i - 1][j], dpLight[i][j - 1]);

      }

    }

  }

  const lcsLight = dpLight[rowsLight - 1][colsLight - 1];

  const precisionLight = lcsLight / candidateLight.length;

  const recallLight = lcsLight / refLight.length;

  const scoreLight = (precisionLight + recallLight) / 2;

  return Math.max(scoreFull, scoreLight);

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











function generateAutoClozeTemplate(text, maxGaps = AUTO_CLOZE_MAX_GAPS) {





  if (!text) return "";





  const matches =





    text.match(/\p{L}[\p{L}\p{N}]*/gu)?.map((word) => ({





      original: word,





      normalized: normalizeWord(word),





    })) ?? [];





  if (matches.length === 0) return "";





  const prioritized = matches.filter(





    (item) => (item.normalized ?? "").length >= 5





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

  const remainingExpected = [...expectedEntries];

  const correct = [];
  const extra = [];
  const matches = [];

  userEntries.forEach((userEntry) => {
    let bestIdx = -1;
    let bestScore = 0;

    for (let idx = 0; idx < remainingExpected.length; idx++) {
      const candidate = remainingExpected[idx];
      const score = computeListItemSimilarity(
        candidate.norm,
        userEntry.norm
      );

      if (score > bestScore) {
        bestScore = score;
        bestIdx = idx;
      }
    }

    if (bestIdx !== -1 && bestScore >= LIST_FUZZY_THRESHOLD) {
      const [matched] = remainingExpected.splice(bestIdx, 1);
      correct.push(matched.original);
      matches.push({
        expected: matched.original,
        user: userEntry.original,
        scorePercent: Math.round(bestScore * 100),
      });
    } else if (userEntry.original) {
      extra.push(userEntry.original);
    }
  });

  const missing = remainingExpected.map((entry) => entry.original);

  const correctCount = correct.length;
  const totalExpected = expectedEntries.length;
  const scorePercent =
    totalExpected > 0 ? Math.round((correctCount / totalExpected) * 100) : 0;

  return {
    correct,
    missing,
    extra,
    matches,
    correctCount,
    totalExpected,
    scorePercent,
  };
}

function buildMixedOptionsForCard(currentCard, allDecks) {





  if (





    !currentCard ||





    !Array.isArray(currentCard.listItems) ||





    currentCard.listItems.length === 0





  ) {





    return [];





  }











  const correctItems = currentCard.listItems;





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











  const shuffledDistractors = [...uniqueDistractors].sort(





    () => Math.random() - 0.5





  );











  const maxDistractors = Math.min(10, shuffledDistractors.length);





  const chosenDistractors = shuffledDistractors.slice(0, maxDistractors);











  const options = [...correctItems, ...chosenDistractors];











  const shuffledOptions = [...options].sort(() => Math.random() - 0.5);











  return shuffledOptions;





}











function getClozeTemplateForCard(card) {





  if (!card) return "";





  const manual = card.clozeBack && card.clozeBack.trim();





  if (manual) return manual;





  return generateAutoClozeTemplate(card.back);





}











function getCardBackText(card) {





  if (!card) return "";





  if (typeof card.back === "string" && card.back.trim()) {





    return card.back;





  }





  if (Array.isArray(card.listItems) && card.listItems.length > 0) {





    return card.listItems.join(" / ");





  }





  return "";





}











function shuffleArray(arr) {





  const copy = Array.isArray(arr) ? [...arr] : [];





  for (let i = copy.length - 1; i > 0; i--) {





    const j = Math.floor(Math.random() * (i + 1));





    [copy[i], copy[j]] = [copy[j], copy[i]];





  }





  return copy;





}











/**





 * Construye pista de iniciales + longitud tipo "C_______ b________ ..."





 */





function buildInitialsHint(text) {





  return text





    .split(/\s+/)





    .map((word) => {





      const letters = word.replace(/[^A-Za-zÁÉÍÓÚáéíóúÑñ0-9]/g, "");





      if (!letters) {





        return word;





      }





      const first = letters[0];





      const rest = letters.length > 1 ? "_".repeat(letters.length - 1) : "";





      const punctMatch = word.match(/[^A-Za-zÁÉÍÓÚáéíóúÑñ0-9]+$/);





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











/* ========= Utilidad de importación masiva ========= */











function parseBulkQuestions(text) {





  const lines = text.split("\n");





  const newCards = [];





  let ignoredCount = 0;











  for (const rawLine of lines) {





    const line = rawLine.trim();





    if (!line) continue;











    const slashIndex = line.indexOf("/");





    if (slashIndex === -1) {





      ignoredCount++;





      continue;





    }











    const left = line.slice(0, slashIndex).trim();





    const right = line.slice(slashIndex + 1).trim();











    if (!left || !right) {





      ignoredCount++;





      continue;





    }











    const question = left.replace(/^\d+\s*\.?-?\s*/, "").trim();





    const answer = right;











    if (!question || !answer) {





      ignoredCount++;





      continue;





    }











    newCards.push({





      id: `bulk-${Date.now()}-${newCards.length}`,





      front: question,





      back: answer,





      clozeBack: null,





      tags: [],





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











    const colonIndex = line.indexOf(":");





    if (colonIndex === -1) {





      ignoredCount++;





      continue;





    }











    const left = line.slice(0, colonIndex).trim();





    const right = line.slice(colonIndex + 1).trim();











    if (!left || !right) {





      ignoredCount++;





      continue;





    }











    const concept = left.replace(/^\d+\s*\.?-?\s*/, "").trim();





    const rawItems = right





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





      listItems: rawItems,





      clozeBack: null,





      tags: [],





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





  },





  {





    id: "c3",





    front: "¿Qué caracteriza a las obligaciones recíprocas en un contrato bilateral?",





    back:





      "En las obligaciones recíprocas cada parte es a la vez acreedora y deudora, y el cumplimiento de una está condicionado al cumplimiento de la otra.",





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











/* ========= Componente principal ========= */











export default function App() {





  const [decks, setDecks] = useState([





    {





      id: "civil-arrendamiento",





      name: "Derecho Civil · Arrendamiento",





      kind: "normal",





      cards: initialCards,





    },





  ]);





  const [activeDeckId, setActiveDeckId] = useState("civil-arrendamiento");





  const [currentIndex, setCurrentIndex] = useState(0);











  // "written" | "cloze" | "initials" | "mental" | "choice" | "random" | "reorder"





  /** @type {[StudyModeId, React.Dispatch<React.SetStateAction<StudyModeId>>]} */





  const [mode, setMode] = useState("written");





  const [currentRandomMode, setCurrentRandomMode] = useState(null);











  const [studiedToday, setStudiedToday] = useState(0);





  const [view, setView] = useState("study");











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





  const [choiceAnswerResult, setChoiceAnswerResult] = useState(null);




  const [reorderChunks, setReorderChunks] = useState([]);





  const [reorderAnswer, setReorderAnswer] = useState([]);





  const [reorderUserOrder, setReorderUserOrder] = useState([]);





  const [reorderChecked, setReorderChecked] = useState(false);





  const [answerMood, setAnswerMood] = useState("neutral");











  const [hasGradedCurrent, setHasGradedCurrent] = useState(false);





  const [autoScore, setAutoScore] = useState(null);





  const [autoScoreDetail, setAutoScoreDetail] = useState(null);





  const [autoRecommendation, setAutoRecommendation] = useState(null);
  const lastResetKeyRef = useRef(null);











  // Estados para MAZO LISTA





  const [listWrittenAnswer, setListWrittenAnswer] = useState("");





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





  const [seenCardIds, setSeenCardIds] = useState(() => new Set());





  const [binderPage, setBinderPage] = useState(0);





  const [showSuccessGRP, setShowSuccessGRP] = useState(false);





  /** @type {[StudyModeId | null, React.Dispatch<React.SetStateAction<StudyModeId | null>>]} */





  const [lastSuccessMode, setLastSuccessMode] = useState(null);











  const activeDeck = decks.find((deck) => deck.id === activeDeckId) || decks[0];





  const cards = useMemo(() => (activeDeck ? activeDeck.cards : []), [activeDeck]);





  const isListDeck = activeDeck?.kind === "list";





  const currentCard = cards[currentIndex];





  const effectiveMode =





    mode === "random" ? currentRandomMode || "mental" : mode;





  const targetDeck = decks.find((deck) => deck.id === bulkTargetDeckId);





  const isListTarget = targetDeck?.kind === "list";





  const modeOptions = isListDeck ? LIST_STUDY_MODES : STUDY_MODES;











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



              const baseCard = {

                ...card,

                front: fixMojibakeString(card.front),

                back: fixMojibakeString(card.back),

                clozeBack: fixMojibakeString(card.clozeBack),

                tags: Array.isArray(card.tags)

                  ? card.tags.map((tag) => fixMojibakeString(tag))

                  : card.tags,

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











  const chunkCards = (cardList, pageSize = 12) => {





    const pages = [];





    for (let i = 0; i < cardList.length; i += pageSize) {





      pages.push(cardList.slice(i, i + pageSize));





    }





    return pages;





  };











  useEffect(() => {





    setCurrentIndex((prev) => {





      if (cards.length === 0) {





        return 0;





      }





      return Math.min(prev, cards.length - 1);





    });





  }, [activeDeckId, cards.length]);











  // Elegir modo aleatorio adecuado para la tarjeta actual





  useEffect(() => {





    if (mode !== "random") {





      setCurrentRandomMode(null);





      return;





    }





    const card = cards[currentIndex];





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





  }, [mode, currentIndex, cards]);











  useEffect(() => {





    if (!isListDeck || !currentCard || !Array.isArray(currentCard.listItems)) {





      setListSlotsInputs((prev) => (prev.length === 0 ? prev : []));





      return;





    }





    setListSlotsInputs((prev) => {





      if (prev.length === currentCard.listItems.length) return prev;





      return new Array(currentCard.listItems.length).fill("");





    });





  }, [isListDeck, currentCard]);











  // Reset de estados cuando cambia tarjeta o modo efectivo





  useEffect(() => {





    const card = cards[currentIndex];




    const cardId = card ? card.id : "no-card";




    const resetKey = `${cardId}|${effectiveMode}|${view}|${isListDeck}`;




    if (hasGradedCurrent && lastResetKeyRef.current === resetKey) {




      return;




    }




    lastResetKeyRef.current = resetKey;















    setWrittenAnswer("");





    setShowOfficialBack(false);











    setShowCloze(false);





    setClozeChecked(false);





    setShowHint(false);





    setInitialsAnswer("");





    setChoiceOptions([]);





    setChoiceSelectedId(null);





    setChoiceAnswerResult(null);




    setHasGradedCurrent(false);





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





      if (cards.length >= 3 && card) {





        const correctText = getCardBackText(card);





        if (!correctText) {





          setChoiceOptions([]);





        } else {





          const distractorPool = cards





            .filter((c) => c && c.id !== card.id)





            .map((c) => ({





              card: c,





              text: getCardBackText(c),





            }))





            .filter((entry) => !!entry.text);





          if (distractorPool.length >= 2) {





            const selectedDistractors = shuffleArray(distractorPool).slice(0, 2);





            const options = [





              { id: card.id, text: correctText, isCorrect: true },





              ...selectedDistractors.map((entry) => ({





                id: entry.card.id,





                text: entry.text,





                isCorrect: false,





              })),





            ];





            setChoiceOptions(shuffleArray(options));





          } else {





            setChoiceOptions([]);





          }





        }





      } else {





        setChoiceOptions([]);





      }





    }











    if (card && effectiveMode === "reorder") {





      const words = card.back.split(/\s+/).filter(Boolean);





      const chunkSize = Math.max(3, Math.floor(words.length / 6) || 1);





      const chunks = [];





      for (let i = 0; i < words.length; i += chunkSize) {





        chunks.push(words.slice(i, i + chunkSize).join(" "));





      }





      const chunkObjects = chunks.map((text, index) => ({





        id: `reorder-${card.id}-${index}`,





        text,





      }));





      const shuffled = [...chunkObjects].sort(() => Math.random() - 0.5);





      setReorderChunks(shuffled);





      setReorderAnswer(chunkObjects);





      setReorderUserOrder([]);





      setReorderChecked(false);





    }











    if (card && isListDeck && effectiveMode === "list-mixed") {





      setMixedOptions(buildMixedOptionsForCard(card, decks));





    }











    if (card && view === "study") {





      setSeenCardIds((prev) => {





        if (prev.has(card.id)) return prev;





        const next = new Set(prev);





        next.add(card.id);





        return next;





      });





    }





  }, [currentIndex, effectiveMode, cards, view, isListDeck, hasGradedCurrent, decks]);











  useEffect(() => {





    if (view !== "study") {





      setSeenCardIds(new Set());





    }





  }, [view]);











  useEffect(() => {





    setSeenCardIds(new Set());





  }, [activeDeckId]);











  useEffect(() => {





    setBinderPage(0);





  }, [activeDeckId, view]);











  useEffect(() => {





    if (!showSuccessGRP) return;





    const timeout = setTimeout(() => {





      setShowSuccessGRP(false);





    }, 2000);





    return () => clearTimeout(timeout);





  }, [showSuccessGRP]);





  useEffect(() => {





    if (effectiveMode !== "choice" || view !== "study") return;






    if (choiceAnswerResult === "correct") {






      setAnswerMood("success");






    } else if (choiceAnswerResult === "incorrect") {






      setAnswerMood("failure");






    } else {






      setAnswerMood("neutral");






    }






  }, [choiceAnswerResult, effectiveMode, view]);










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











  const today = new Date();





  const dueCount = cards.filter(





    (c) => new Date(c.nextReview) <= today





  ).length;











  const progressRatio =





    dueCount === 0





      ? studiedToday > 0





        ? 1





        : 0





      : Math.min(studiedToday / dueCount, 1);











  const buttonClassStyles = `





    .study-btn:not(:disabled):hover {





      transform: translateY(-1px);





      box-shadow: 0 18px 28px rgba(99, 102, 241, 0.25);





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





      setAnswerMood("neutral");





    }











    const todayKey = new Date().toISOString().slice(0, 10);





    setDecks((prev) =>





      prev.map((deck) => {





        if (deck.id !== activeDeckId) return deck;





        const updatedCards = deck.cards.map((card, index) =>





          index === currentIndex





            ? (() => {





                const spacedCard = updateCardWithQuality(card, quality);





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





                  ...spacedCard,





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





    setCurrentIndex((prev) =>





      prev + 1 < cards.length ? prev + 1 : 0





    );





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





        return {





          ...deck,





          cards: updatedCards,





        };





      })





    );











    if (bulkMergeMode === "replace" && bulkTargetDeckId === activeDeckId) {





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





    setShowOfficialBack(true);





    const trimmedAnswer = writtenAnswer.trim();





    const result = computeAnswerSimilarity(





      currentCard.back,





      trimmedAnswer.length > 0 ? trimmedAnswer : ""





    );





    setAutoScore(result.score);





    setAutoScoreDetail(result);





    const recommendation = mapScoreToRecommendation(result.score);





    setAutoRecommendation(recommendation);





    if (result.score >= 80) {





      setAnswerMood("success");





    } else if (result.score <= 40) {





      setAnswerMood("failure");





    } else {





      setAnswerMood("neutral");





    }





    if (result.score >= 80 || (recommendation && recommendation.quality === 5)) {





      triggerSuccessGRP("written");





    }





    if (result.score >= 95 && !hasGradedCurrent) {
      handleGrade(5);
    }





  };

















  const handleChoiceClick = (option) => {





    if (!option || choiceAnswerResult) return;




    const isCorrect = !!option.isCorrect;





    setChoiceSelectedId(option.id);




    setChoiceAnswerResult(isCorrect ? "correct" : "incorrect");




    setShowOfficialBack(true);





    if (!hasGradedCurrent) {





      handleGrade(isCorrect ? 5 : 1);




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
          className="view-switches"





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





      : "Concentra tu energía";











  let modeContent = null;











  if (currentCard) {





    const listItems = Array.isArray(currentCard.listItems)





      ? currentCard.listItems





      : [];











    if (isListDeck) {





      if (listItems.length === 0) {





        modeContent = (





          <div>





            <div style={questionBoxStyle}>





              <div style={layoutStyles.questionText}>{currentCard.front}</div>





              <p style={layoutStyles.helperText}>





                Esta tarjeta aún no tiene elementos de lista configurados. Agrega los ítems para poder practicarla en los modos de listas.





              </p>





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





          const result = compareListAnswers(expectedItems, parts);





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

                {listFeedback.matches && listFeedback.matches.length > 0 && (

                  <p>

                    <strong>Coincidencias encontradas:</strong>{" "}

                    {listFeedback.matches

                      .map(

                        (m) =>

                          `${m.user} -> ${m.expected} (${m.scorePercent}%)`

                      )

                      .join(" | ")}

                  </p>

                )}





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





          const result = compareListAnswers(expectedItems, listSlotsInputs);





          setListFeedback(result);





          setListSlotsChecked(true);





        };





        modeContent = (





          <div>





            <div style={questionBoxStyle}>





              <div style={layoutStyles.questionText}>{currentCard.front}</div>





              <p style={layoutStyles.helperText}>





                Completa cada casilla con el elemento correcto en el orden adecuado.





              </p>





            </div>





            <div style={{ marginBottom: "0.75rem" }}>





              {expectedItems.map((item, index) => {





                const userValue = listSlotsInputs[index] || "";





                let slotStyle = { ...textInputStyle, marginBottom: "0.4rem" };





                if (listSlotsChecked) {




                  const correct =
                    computeListItemSimilarity(userValue, item) >= LIST_FUZZY_THRESHOLD;




                  slotStyle = {





                    ...slotStyle,





                    borderColor: correct ? "#16a34a" : "#dc2626",





                    backgroundColor: correct ? "#ecfdf3" : "#fef2f2",





                  };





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

                {listFeedback.matches && listFeedback.matches.length > 0 && (

                  <p>

                    <strong>Coincidencias encontradas:</strong>{" "}

                    {listFeedback.matches

                      .map(

                        (m) =>

                          `${m.user} -> ${m.expected} (${m.scorePercent}%)`

                      )

                      .join(" | ")}

                  </p>

                )}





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





          const result = compareListAnswers(expectedItems, selectedArray);





          setListFeedback(result);





          setMixedChecked(true);





        };





        modeContent = (





          <div>





            <div style={questionBoxStyle}>





              <div style={layoutStyles.questionText}>{currentCard.front}</div>





              <p style={layoutStyles.helperText}>





                Selecciona todos los elementos que realmente pertenecen a esta lista y luego presiona "Verificar selección".





              </p>





            </div>





            <div style={{ marginBottom: "0.75rem" }}>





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





                    padding: "0.4rem 0.6rem",





                    borderRadius: "10px",





                    marginBottom: "0.35rem",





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



                {listFeedback.matches && listFeedback.matches.length > 0 && (

                  <p>

                    <strong>Coincidencias encontradas:</strong>{" "}

                    {listFeedback.matches

                      .map(

                        (m) =>

                          `${m.user} -> ${m.expected} (${m.scorePercent}%)`

                      )

                      .join(" | ")}

                  </p>

                )}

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





              <p>{highlightMatches(currentCard.back, writtenAnswer)}</p>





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





                    Palabras clave recuperadas:{" "}





                    <strong>





                      {autoScoreDetail.matchedCount} /{" "}





                      {autoScoreDetail.totalRefWords}





                    </strong>{" "}





                    ({Math.round(autoScoreDetail.presenceRatio * 100)}%) · Orden





                    aproximado:{" "}





                    <strong>





                      {Math.round(autoScoreDetail.orderRatio * 100)}%





                    </strong>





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





                            placeholder="[â€¦]"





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





              const hasAnswered = choiceAnswerResult !== null;




              let borderColor = colors.border;





              let background = "#fff";





              let boxShadow = "0 10px 18px rgba(15, 23, 42, 0.06)";











              if (isSelected && !hasAnswered) {





                borderColor = colors.primary;





                boxShadow = "0 12px 20px rgba(99, 102, 241, 0.3)";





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





                  {hasAnswered && isSelected && isCorrect && (




                    <div
                      className="meta-grid"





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





          {choiceAnswerResult !== null && (




            <div style={feedbackCardStyle}>





              {choiceAnswerResult === "correct" ? (




                <>





                  <h4 style={{ marginTop: 0 }}>? ¡Correcto!</h4>





                  <p>Esta es la definición oficial:</p>





                </>





              ) : (





                <>





                  <h4 style={{ marginTop: 0 }}>? No es la correcta.</h4>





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





      const hint = buildInitialsHint(currentCard.back);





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





                {hint}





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





              <p>{currentCard.back}</p>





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





              <p>{currentCard.back}</p>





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





          [...prev, ...reorderUserOrder].sort(() => Math.random() - 0.5)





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





            Importa nuevas tarjetas desde "Ingreso de preguntarios" o elige otro





            mazo.





          </p>





        </div>





      </div>





    );





  }





  return (





    <div className="app-shell" style={layoutStyles.appShell}>





      <style>{buttonClassStyles}</style>





      <div className="board-shell" style={layoutStyles.board}>





                <header





          style={{





            marginBottom: "0.85rem",





            paddingBottom: "0.35rem",





            borderBottom: `1px solid ${colors.border}`,





          }}





        >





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





            Flashcards · Memorización profunda





          </h1>





          <p





            style={{





              marginTop: "0.3rem",





              color: colors.muted,





              fontSize: "0.9rem",





              lineHeight: 1.3,





            }}





          >





            Prototipo en un solo componente React, centrado en{" "}





            <strong>recuperación activa</strong> y{" "}





            <strong>repetición espaciada</strong>.





          </p>





        </header>











        <div





          style={{





            display: "flex",





            gap: "clamp(0.5rem, 2vw, 0.75rem)",





            marginBottom: "clamp(1rem, 3vw, 1.5rem)",





            flexWrap: "wrap",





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











        {view === "study" && (





          <>





            <section style={{ marginBottom: "0.9rem" }}>





              <div style={layoutStyles.sectionTitle}>Barra de controles</div>





              <div className="controls-bar" style={layoutStyles.controlsBar}>





                <div style={controlCardStyle}>





                  <div style={controlLabelStyle}>Mazo</div>





                  <select





                    value={activeDeckId}





                    onChange={(e) => setActiveDeckId(e.target.value)}





                    style={selectStyle}





                  >





                    {decks.map((deck) => (





                      <option key={deck.id} value={deck.id}>





                        {deck.name} {deck.kind === "list" ? "· [Lista]" : ""}





                      </option>





                    ))}





                  </select>





                </div>











                <div style={controlCardStyle}>





                  <div style={controlLabelStyle}>Modo de estudio</div>





                  <select





                    value={mode}





                    onChange={(e) =>





                      setMode(/** @type {StudyModeId} */ (e.target.value))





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





            </section>











            <section style={layoutStyles.summaryCard}>





              <div





                style={{





                  display: "flex",





                  flexWrap: "wrap",





                  gap: "0.75rem",





                }}





              >





                <div style={summaryStatItemStyle}>





                  <span style={summaryStatLabelStyle}>Tarjetas estudiadas hoy</span>





                  <span style={summaryStatValueStyle}>{studiedToday}</span>





                </div>





                <div style={summaryStatItemStyle}>





                  <span style={summaryStatLabelStyle}>Tarjetas vencidas para hoy</span>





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





                      fontSize: "1.15rem",





                      color: colors.primaryDark,





                    }}





                  >





                    {getModeLabel(mode)}





                  </span>





                  {mode === "random" && currentRandomMode && (





                    <span





                      style={{





                        fontSize: "0.68rem",





                        color: colors.muted,





                      }}





                    >





                      Esta tarjeta se muestra como {getModeLabel(effectiveMode)}





                    </span>





                  )}





                </div>





              </div>





              {studiedToday >= 10 && (





                <div





                  style={{





                    marginTop: "0.5rem",





                    display: "inline-flex",





                    alignItems: "center",





                    gap: "0.3rem",





                    color: colors.primaryDark,





                    fontSize: "0.85rem",





                    fontWeight: 600,





                  }}





                >





                  <Flame size={14} />





                  <span>Racha de estudio activa</span>





                </div>





              )}





              <div style={{ marginTop: "0.6rem" }}>





                <div





                  style={{





                    fontSize: "0.7rem",





                    color: colors.muted,





                    marginBottom: "0.2rem",





                  }}





                >





                  Progreso frente a tarjetas vencidas hoy





                </div>





                <div style={progressTrackStyle}>





                  <motion.div





                    style={progressFillStyle}





                    animate={{ width: `${Math.round(progressRatio * 100)}%` }}





                    transition={{ duration: 0.35, ease: "easeOut" }}





                  />





                </div>





              </div>





            </section>











            <section style={{ marginBottom: "1.5rem" }}>





              <div style={layoutStyles.sectionTitle}>Tarjeta actual</div>





              <motion.div
                className="study-card"





                style={{





                  ...layoutStyles.studyCard,





                  display: "flex",





                  gap: "clamp(0.85rem, 3vw, 1.5rem)",





                  alignItems: "flex-start",





                  flexWrap: "wrap",





                  position: "relative",





                }}





                key={currentCard ? currentCard.id : "no-card"}





                initial={{ opacity: 0, y: 12, scale: 0.98 }}





                animate={{ opacity: 1, y: 0, scale: 1 }}





                transition={{ duration: 0.25, ease: "easeOut" }}





              >





                <AnimatePresence>





                  {showSuccessGRP && (





                    <SuccessGRP mode={lastSuccessMode} />





                  )}





                </AnimatePresence>





                <div style={{ flex: "1 1 320px", minWidth: "0" }}>





                  <div style={layoutStyles.cardHeader}>





                    <div style={{ flex: "1 1 260px" }}>





                      <div





                        style={{





                          fontSize: "0.85rem",





                          color: colors.muted,





                          marginBottom: "0.35rem",





                        }}





                      >





                        Tarjeta {currentIndex + 1} / {cards.length}





                      </div>





                      {currentCard &&





                        currentCard.tags &&





                        currentCard.tags.length > 0 && (





                          <div>





                            {currentCard.tags.map((tag, index) => (





                              <span key={`${tag}-${index}`} style={chipStyle}>





                                {tag}





                              </span>





                            ))}





                          </div>





                        )}





                    </div>





                    <div





                      style={{





                        flex: "1 1 360px",





                        display: "grid",





                        gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",





                        gap: "clamp(0.5rem, 2vw, 0.85rem)",





                        justifyContent: "flex-end",





                      }}





                    >





                      <div style={metaItemStyle}>





                        <div style={{ fontSize: "0.75rem", color: colors.muted }}>





                          Próxima revisión





                        </div>





                        <div style={{ fontWeight: 700, color: colors.text }}>





                          {currentCard





                            ? new Date(currentCard.nextReview).toLocaleDateString(





                                "es-CL"





                              )





                            : "â€”"}





                        </div>





                      </div>





                      <div style={metaItemStyle}>





                        <div style={{ fontSize: "0.75rem", color: colors.muted }}>





                          Intervalo





                        </div>





                        <div style={{ fontWeight: 700, color: colors.text }}>





                          {currentCard ? currentCard.intervalDays : 0} día(s)





                        </div>





                      </div>





                      <div style={metaItemStyle}>





                        <div style={{ fontSize: "0.75rem", color: colors.muted }}>





                          EF





                        </div>





                        <div style={{ fontWeight: 700, color: colors.text }}>





                          {currentCard ? currentCard.easeFactor.toFixed(2) : "0.00"}





                        </div>





                      </div>





                      <div style={metaItemStyle}>





                        <div style={{ fontSize: "0.75rem", color: colors.muted }}>





                          Repeticiones





                        </div>





                        <div style={{ fontWeight: 700, color: colors.text }}>





                          {currentCard ? currentCard.repetitions : 0}





                        </div>





                      </div>





                    </div>





                    <div





                      style={{





                        flex: "0 0 190px",





                        display: "flex",





                        flexDirection: "column",





                        alignItems: "center",





                        justifyContent: "flex-start",





                        gap: "0.35rem",





                        minWidth: "170px",





                      }}





                    >





                      <div





                        style={{





                          width: "170px",





                          height: "140px",





                          borderRadius: "12px",





                          overflow: "hidden",





                          backgroundColor: "#0f172a0f",





                          display: "flex",





                          alignItems: "center",





                          justifyContent: "center",





                        }}





                      >





                        <img





                          src={reactionGifSrc}





                          alt={





                            answerMood === "success"





                              ? "Celebración por respuesta correcta"





                              : answerMood === "failure"





                              ? "¡Ánimo tras un error!"





                              : "Estado neutral mientras respondes"





                          }





                          style={{





                            width: "100%",





                            height: "100%",





                            objectFit: "cover",





                          }}





                        />





                      </div>





                      <div





                        style={{





                          fontSize: "0.8rem",





                          color:





                            answerMood === "success"





                              ? "#16a34a"





                              : answerMood === "failure"





                              ? "#dc2626"





                              : colors.muted,





                          fontWeight: 600,





                          textAlign: "center",





                        }}





                      >





                        {reactionMessage}





                      </div>





                    </div>





                  </div>





                  {modeContent}





                </div>











                <div className="mini-binder" style={miniBinderContainerStyle}>





                  <div





                    style={{





                      paddingBottom: "0.35rem",





                      borderBottom: "1px solid rgba(226,232,240,0.08)",





                    }}





                  >





                    <div





                      style={{





                        fontSize: "0.78rem",





                        textTransform: "uppercase",





                        letterSpacing: "0.08em",





                        color: "#f8fafc",





                        fontWeight: 700,





                      }}





                    >





                      Progreso en el mazo





                    </div>





                    <div





                      style={{





                        fontSize: "0.7rem",





                        color: "rgba(226,232,240,0.7)",





                      }}





                    >





                      Vista estilo álbum





                    </div>





                  </div>





                  <div style={miniBinderGridStyle}>





                    {(() => {





                      const maxSlots = 12;





                      const total = cards.length;





                      const extra = Math.max(0, total - maxSlots);





                      const displayCards = cards.slice(0, maxSlots);











                      return displayCards.map((card, index) => {





                        const seen = seenCardIds.has(card.id);





                        const isCurrent =





                          currentCard && card.id === currentCard.id;





                        const isOverflowSlot = extra > 0 && index === maxSlots - 1;











                        return (





                          <div key={card.id} style={miniBinderCardStyle}>





                            <div





                              style={{





                                ...miniBinderCardInnerStyle,





                                background: isOverflowSlot





                                  ? "linear-gradient(135deg, #111827, #020617)"





                                  : seen





                                  ? "linear-gradient(135deg, #60a5fa, #38bdf8)"





                                  : "#f3f4f6",





                                boxShadow:





                                  !isOverflowSlot && isCurrent





                                    ? "0 0 0 2px rgba(59,130,246,0.8)"





                                    : "none",





                                display: "flex",





                                alignItems: "center",





                                justifyContent: "center",





                                fontSize: "0.75rem",





                                color: isOverflowSlot ? "#e5e7eb" : "transparent",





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





                  <div





                    style={{





                      fontSize: "0.75rem",





                      color: colors.muted,





                      textAlign: "center",





                    }}





                  >





                    {seenCardIds.size} / {cards.length} cartas vistas en esta sesión.





                  </div>





                </div>





              </motion.div>





            </section>











            <div style={{ display: "flex", justifyContent: "flex-end" }}>





              <motion.button





                className="study-btn primary"





                style={getButtonStyle("primary")}





                onClick={goToNextCard}





                whileTap={{ scale: 0.95 }}





              >





                <Play size={18} />





                Siguiente tarjeta





              </motion.button>





            </div>





          </>





        )}











        {view === "bank" && (





          <section style={layoutStyles.studyCard}>





            <div style={layoutStyles.sectionTitle}>Ingreso de preguntarios</div>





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





                  En modo <strong>MAZO LISTA</strong>, pega una lista por línea en el siguiente formato:





                  <br />





                  <code>





                    Modos de adquirir el dominio: Ocupación / Tradición / Prescripción / Accesión / Ley





                  </code>





                  <br />





                  También puedes incluir numeración:





                  <br />





                  <code>





                    1.- Derechos reales del 577: Dominio / Herencia / Usufructo / Uso y habitación / ...





                  </code>





                </>





              ) : (





                <>





                  Pega tu listado de preguntas en el siguiente formato, una por línea:





                  <br />





                  <code>





                    1.- Definición de arrendamiento / El arrendamiento es un contrato...





                  </code>





                </>





              )}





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





                <p





                  style={{





                    color: "#dc2626",





                    marginTop: "0.35rem",





                    fontSize: "0.9rem",





                  }}





                >





                  {deckError}





                </p>





              )}





              {deckMessage && (





                <p





                  style={{





                    color: "#16a34a",





                    marginTop: "0.35rem",





                    fontSize: "0.9rem",





                  }}





                >





                  {deckMessage}





                </p>





              )}





            </div>











            <div style={{ marginBottom: "1rem" }}>





              <label style={{ fontWeight: 600, color: colors.text }}>





                Mazo de destino





              </label>





              <div





                style={{





                  marginTop: "0.5rem",





                  display: "flex",





                  flexWrap: "wrap",





                  gap: "0.5rem",





                  alignItems: "center",





                }}





              >





                <select





                  value={bulkTargetDeckId}





                  onChange={(e) => setBulkTargetDeckId(e.target.value)}





                  style={{ ...selectStyle, minWidth: "220px" }}





                >





                  {decks.map((deck) => (





                    <option key={deck.id} value={deck.id}>





                      {deck.name} {deck.kind === "list" ? "· [Lista]" : ""}





                    </option>





                  ))}





                </select>





                <button





                  type="button"





                  className="study-btn secondary"





                  style={getButtonStyle("secondary", decks.length <= 1)}





                  onClick={handleDeleteDeck}





                  disabled={decks.length <= 1}





                >





                  Eliminar mazo





                </button>





              </div>





            </div>











            <div





              style={{





                marginBottom: "1rem",





                padding: "0.75rem 1rem",





                border: `1px solid ${colors.border}`,





                borderRadius: "12px",





                backgroundColor: "#f8fafc",





              }}





            >





              <div style={{ fontWeight: 600, color: colors.text }}>





                Modo de importación





              </div>





              <div





                style={{





                  marginTop: "0.5rem",





                  display: "flex",





                  flexWrap: "wrap",





                  gap: "0.75rem",





                }}





              >





                <label





                  style={{





                    display: "flex",





                    alignItems: "center",





                    gap: "0.35rem",





                    fontSize: "0.95rem",





                    color: colors.text,





                  }}





                >





                  <input





                    type="radio"





                    name="bulk-merge-mode"





                    value="append"





                    checked={bulkMergeMode === "append"}





                    onChange={(e) => setBulkMergeMode(e.target.value)}





                  />





                  Añadir al final del mazo





                </label>





                <label





                  style={{





                    display: "flex",





                    alignItems: "center",





                    gap: "0.35rem",





                    fontSize: "0.95rem",





                    color: colors.text,





                  }}





                >





                  <input





                    type="radio"





                    name="bulk-merge-mode"





                    value="replace"





                    checked={bulkMergeMode === "replace"}





                    onChange={(e) => setBulkMergeMode(e.target.value)}





                  />





                  Sobrescribir mazo





                </label>





              </div>





              {bulkMergeMode === "replace" && (





                <p





                  style={{





                    marginTop: "0.5rem",





                    fontSize: "0.85rem",





                    color: "#b45309",





                  }}





                >





                  ?? Esta opción eliminará las tarjetas actuales del mazo





                  seleccionado y las reemplazará por las nuevas.





                </p>





              )}





            </div>











            <div>





              <label style={{ fontWeight: 600, color: colors.text }}>





                Pegado del preguntario





              </label>





              <textarea





                value={bulkQuestionsText}





                onChange={(e) => setBulkQuestionsText(e.target.value)}





                style={{ ...textAreaStyle, minHeight: "200px" }}





                placeholder={





                  isListTarget





                    ? "Ejemplo:\nModos de adquirir el dominio: Ocupación / Tradición / Prescripción / Accesión / Ley\nDerechos reales del 577: Dominio / Herencia / Usufructo / Uso y habitación / Servidumbres / Prenda / Hipoteca"





                    : "Ejemplo:\n1.- Definición de arrendamiento / El arrendamiento es un contrato en que...\n2.- Elementos esenciales / La condición resolutoria tácita permite...\n"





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





                Procesar preguntario e importar tarjetas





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











            <p style={{ color: colors.muted, marginBottom: "1rem", fontSize: "0.95rem" }}>





              Cada carta se colorea según tu precisión histórica. Las cartas plateadas y





              doradas representan definiciones perfectas repetidas en días distintos.





            </p>











            {(!activeDeck || activeDeck.cards.length === 0) && (





              <p style={{ color: colors.muted }}>





                Este mazo aún no tiene cartas. Importa un preguntario para empezar.





              </p>





            )}











            {activeDeck && activeDeck.cards.length > 0 && (() => {





              const pages = chunkCards(activeDeck.cards, 12);





              const pageIndex = Math.min(binderPage, pages.length - 1);





              const pageCards = pages[pageIndex];











              return (





                <>





                  <div





                    style={{





                      background: "radial-gradient(circle at top left, rgba(59,130,246,0.15), transparent 45%), #030712",





                      borderRadius: "18px",





                      padding: "1.25rem",





                      boxShadow:





                        "inset 0 0 60px rgba(0,0,0,0.8), 0 30px 60px rgba(0,0,0,0.8)",





                      border: "1px solid rgba(148,163,184,0.2)",





                      marginBottom: "1rem",





                    }}





                  >





                    <div





                      style={{





                        display: "grid",





                        gridTemplateColumns: "repeat(3, 1fr)",





                        gap: "1rem",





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





                          <motion.div





                            key={card.id}





                            style={{





                              position: "relative",





                              width: "100%",





                              paddingTop: "140%",





                              borderRadius: "18px",





                              background: rarityFrame,





                              boxShadow: finalShadow,





                              overflow: "hidden",





                            }}





                            whileHover={{ y: -4, scale: 1.02 }}





                            transition={{ type: "spring", stiffness: 220, damping: 18 }}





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





                              {animalImage && (





                                <div





                                  style={{





                                    position: "absolute",





                                    bottom: "8px",





                                    left: "8px",





                                    width: "48px",





                                    height: "48px",





                                    borderRadius: "16px",





                                    backgroundColor: "rgba(255,255,255,0.25)",





                                    border: "1px solid rgba(255,255,255,0.5)",





                                    boxShadow: "0 10px 18px rgba(15,23,42,0.4)",





                                    overflow: "hidden",





                                    backdropFilter: "blur(4px)",





                                    zIndex: 2,





                                  }}





                                >





                                  <img





                                    src={animalImage}





                                    alt="Sticker"





                                    style={{





                                      width: "100%",





                                      height: "100%",





                                      objectFit: "cover",





                                    }}





                                  />





                                </div>





                              )}





                              {animalImage && (





                                <div





                                  style={{





                                    position: "absolute",





                                    inset: 0,





                                    backgroundImage: `url(${animalImage})`,





                                    backgroundSize: "cover",





                                    backgroundPosition: "center",





                                    filter: "blur(6px)",





                                    opacity: 0.35,





                                    transform: "scale(1.1)",





                                  }}





                                />





                              )}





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





                                <div





                                  style={{





                                    fontSize: "0.9rem",





                                    fontWeight: 800,





                                    color: "#0f172a",





                                    textShadow: "0 1px 3px rgba(255,255,255,0.75)",





                                    textAlign: "center",





                                    lineHeight: 1.3,





                                    marginBottom: "0.5rem",





                                    display: "flex",





                                    alignItems: "center",





                                    justifyContent: "center",





                                    minHeight: "48px",





                                    padding: "0 4px",





                                  }}





                                  title={card.front}





                                >





                                  {card.front}





                                </div>





                                <div





                                  style={{





                                    marginTop: "auto",





                                    fontSize: "0.62rem",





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





                        );





                      })}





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





    </div>





  );











}





















































