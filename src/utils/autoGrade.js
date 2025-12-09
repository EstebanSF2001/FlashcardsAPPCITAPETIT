import { compareListResponses, similarityScore } from "./similarity";
import { compareListAnswers } from "./listUtils";
import { computeAnswerSimilarity } from "./textUtils";

const SAFE_DIVISOR = 1e-9;

const normalizeText = (value) =>
  typeof value === "string" ? value.trim() : "";

const extractKeywords = (referenceAnswer = "", cardMeta = {}) => {
  if (
    cardMeta &&
    Array.isArray(cardMeta.keywords) &&
    cardMeta.keywords.length > 0
  ) {
    return cardMeta.keywords.filter(Boolean);
  }

  const matches = normalizeText(referenceAnswer).match(/\[([^\]]+)\]/g) || [];
  return matches
    .map((match) => match.replace(/\[|\]/g, ""))
    .flatMap((segment) => segment.split("/"))
    .map((segment) => segment.trim())
    .filter(Boolean);
};

const buildListSimilarity = (userAnswer, cardMeta) => {
  const items = Array.isArray(cardMeta?.listItems) ? cardMeta.listItems : [];
  if (items.length === 0) {
    return null;
  }

  const userItems = normalizeText(userAnswer)
    .split(/\n|\/|,/)
    .map((part) => part.trim())
    .filter(Boolean);

  if (userItems.length === 0) {
    return {
      ratio: 0,
      keywordsMatched: 0,
      keywordsTotal: items.length,
      listResult: { matches: [], missing: items, extra: [] }
    };
  }

  // Use the robust utility from listUtils
  const result = compareListAnswers(items, userItems);

  const ratio = typeof result?.scorePercent === "number"
    ? Math.max(0, Math.min(1, result.scorePercent / 100))
    : 0;

  return {
    ratio,
    keywordsMatched: result?.correctCount ?? 0,
    keywordsTotal: result?.totalExpected ?? items.length,
    listResult: {
      matches: result.matches || [],
      missing: result.missing || [],
      extra: result.extra || []
    }
  };
};

export function gradeAnswerAutomatically(
  userAnswer,
  referenceAnswer,
  cardMeta = {}
) {
  const normalizedUser = normalizeText(userAnswer);
  const normalizedRef = normalizeText(referenceAnswer);
  const userLower = normalizedUser.toLowerCase();

  // 1. Base Similarity (0-1)
  const baseSimilarityDetail = computeAnswerSimilarity(
    normalizedRef,
    normalizedUser
  );
  let textSimilarity = Math.max(
    0,
    Math.min(1, (baseSimilarityDetail?.score ?? 0) / 100)
  );

  // 2. List Handling
  const listSimilarity = buildListSimilarity(normalizedUser, cardMeta);
  const isList = !!listSimilarity;
  if (isList && listSimilarity.ratio > textSimilarity) {
    textSimilarity = listSimilarity.ratio;
  }

  // 3. Keyword Analysis
  const keywords = extractKeywords(referenceAnswer, cardMeta);
  const keywordsTotal =
    listSimilarity?.keywordsTotal ??
    (Array.isArray(keywords) ? keywords.length : 0);

  const missingKeywords = [];
  let keywordsMatched = 0;

  if (isList && listSimilarity) {
    keywordsMatched = listSimilarity.keywordsMatched;
    // For lists, we assume keywords ~ items.
    // listSimilarity doesn't return exactly which matched in our helper above without modification,
    // but we can try to infer or just leave missingKeywords empty for lists for now to be safe,
    // OR we can rely on basic keyword extraction if the list items are simple.
    // The current buildListSimilarity returns a count.
    // To strictly support 'missingKeywords' for list cards, we'd need compareListResponses to return missing items.
    // It actually does! But buildListSimilarity only returns { ratio, keywordsMatched, keywordsTotal }.
    // Let's rely on standard extraction for the details if possible, or just accept empty missing for lists if we can't get it easily without changing buildListSimilarity return.
    // HOWEVER, the user asked to "Delegate to list logic".
    // Let's stick to the count for the score.
  } else {
    keywords.forEach((kw) => {
      if (userLower.includes(kw.toLowerCase())) {
        keywordsMatched++;
      } else {
        missingKeywords.push(kw);
      }
    });
  }

  // 4. Weighted Scoring
  // Score 0-100
  const textScore = textSimilarity * 100;
  let keywordScore = 0;

  if (keywordsTotal > 0) {
    keywordScore = (keywordsMatched / keywordsTotal) * 100;
  } else {
    // If no keywords, text similarity is 100% of the weight
    keywordScore = textScore;
  }

  let finalScore = 0;
  if (keywordsTotal > 0) {
    finalScore = (textScore * 0.4) + (keywordScore * 0.6);
  } else {
    finalScore = textScore;
  }

  // 5. Grades & Typo Detection
  let grade = "wrong";
  let typoDetected = false;
  let conceptOverride = false;

  // KEYWORD SUPREMACY (Amnistía Conceptual)
  // If user hits >= 90% of keywords AND has written a coherent sentence (>= 30% similarity),
  // they get a PERFECT score, overriding the weighted average.
  if (keywordsTotal > 0 && keywordsMatched / keywordsTotal >= 0.9 && textSimilarity >= 0.3) {
    grade = "perfect";
    finalScore = 100;
    conceptOverride = true;
    typoDetected = false; // Override typo detection
  } else {
    // Standard Logic
    // Typo Heuristic: High text similarity (>85%) but missing keywords implies a typo or minor error in a key term.
    if (keywordsTotal > 0 && textSimilarity > 0.85 && keywordsMatched < keywordsTotal) {
      typoDetected = true;
    }

    if (!normalizedUser) {
      grade = "wrong";
    } else if (finalScore >= 80 || (textSimilarity >= 0.95 && keywordsTotal === 0)) {
      grade = "perfect";
      if (typoDetected) {
        grade = "partial";
      }
    } else if (finalScore >= 50) {
      grade = "partial";
    } else {
      grade = "wrong";
    }
  }

  // Edge case: Perfect text match overrides everything
  if (normalizedUser === normalizedRef) {
    grade = "perfect";
    finalScore = 100;
    typoDetected = false;
  }

  return {
    grade,
    similarity: textSimilarity, // Compat
    keywordsMatched, // Compat
    keywordsTotal, // Compat
    details: {
      score: Math.round(finalScore),
      typoDetected,
      missingKeywords: isList ? [] : missingKeywords,
      textScore: Math.round(textScore),
      keywordScore: Math.round(keywordScore),
      isList,
      listResult: isList ? listSimilarity.listResult : null,
      conceptOverride
    }
  };
}

export function quickSimilarityScore(a, b) {
  return Math.max(0, Math.min(1, (similarityScore(a, b) || 0) / 100));
}
