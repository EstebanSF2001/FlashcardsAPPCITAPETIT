import { compareListResponses, similarityScore } from "./similarity";
import { computeAnswerSimilarity, computeKeywordScore } from "./textUtils";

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
    };
  }

  const result = compareListResponses(userItems, items);
  const ratio =
    typeof result?.scorePercent === "number"
      ? Math.max(0, Math.min(1, result.scorePercent / 100))
      : typeof result?.globalScore === "number"
        ? Math.max(0, Math.min(1, result.globalScore / 100))
        : 0;

  return {
    ratio,
    keywordsMatched: result?.correctCount ?? 0,
    keywordsTotal: result?.totalExpected ?? items.length,
  };
};

export function gradeAnswerAutomatically(
  userAnswer,
  referenceAnswer,
  cardMeta = {}
) {
  const normalizedUser = normalizeText(userAnswer);
  const normalizedRef = normalizeText(referenceAnswer);

  const baseSimilarityDetail = computeAnswerSimilarity(
    normalizedRef,
    normalizedUser
  );
  const baseSimilarity = Math.max(
    0,
    Math.min(1, (baseSimilarityDetail?.score ?? 0) / 100)
  );

  const listSimilarity = buildListSimilarity(normalizedUser, cardMeta);
  const similarity =
    listSimilarity && listSimilarity.ratio > baseSimilarity
      ? listSimilarity.ratio
      : baseSimilarity;

  const keywords = extractKeywords(referenceAnswer, cardMeta);
  const userLower = normalizedUser.toLowerCase();
  const keywordsMatched = keywords.filter((kw) =>
    userLower.includes(kw.toLowerCase())
  ).length;
  const keywordsTotal =
    listSimilarity?.keywordsTotal ??
    (Array.isArray(keywords) ? keywords.length : 0);

  const keywordRatio =
    keywordsTotal > 0 ? keywordsMatched / (keywordsTotal + SAFE_DIVISOR) : 0;

  let grade = "wrong";

  if (!normalizedUser) {
    grade = "wrong";
  } else if (similarity >= 0.78 && (keywordsTotal === 0 || keywordRatio >= 0.7)) {
    grade = "perfect";
  } else if (
    similarity >= 0.55 &&
    (keywordsMatched > 0 || keywordRatio >= 0.35 || similarity >= 0.62)
  ) {
    grade = "partial";
  }

  return {
    grade, // "perfect" | "partial" | "wrong"
    similarity,
    keywordsMatched:
      listSimilarity?.keywordsMatched != null
        ? listSimilarity.keywordsMatched
        : keywordsMatched,
    keywordsTotal,
  };
}

export function quickSimilarityScore(a, b) {
  return Math.max(0, Math.min(1, (similarityScore(a, b) || 0) / 100));
}
