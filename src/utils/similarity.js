function stripDiacritics(str) {
  try {
    return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  } catch {
    return str;
  }
}

export function normalizeListItem(str) {
  if (typeof str !== "string") return "";
  return stripDiacritics(str)
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

// Normalización más robusta para similitud en listas (maneja plurales simples)
function normalizeListItemForSimilarity(str) {
  if (typeof str !== "string") return "";


  let s = stripDiacritics(str).toLowerCase().trim();


  s = s.replace(/[^a-z0-9\sáéíóúñü]/g, "");


  const parts = s.split(/\s+/).filter(Boolean);


  const normParts = parts.map((word) => {


    if (word.length <= 3) return word;


    if (word.endsWith("es") && !word.endsWith("ses")) {


      return word.slice(0, -2);


    }


    if (word.endsWith("s") && !word.endsWith("ss")) {


      return word.slice(0, -1);


    }


    return word;


  });


  return normParts.join(" ");


}

function tokenize(str) {
  if (!str) return [];
  return str.split(/\s+/).filter(Boolean);
}

export function levenshtein(a, b) {
  const lenA = a.length;
  const lenB = b.length;
  if (lenA === 0) return lenB;
  if (lenB === 0) return lenA;
  const dp = Array.from({ length: lenA + 1 }, () => new Array(lenB + 1));
  for (let i = 0; i <= lenA; i++) dp[i][0] = i;
  for (let j = 0; j <= lenB; j++) dp[0][j] = j;
  for (let i = 1; i <= lenA; i++) {
    for (let j = 1; j <= lenB; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[lenA][lenB];
}

export function similarityScore(a, b) {
  const safeA = a || "";
  const safeB = b || "";
  if (!safeA && !safeB) return 0;
  if (safeA === safeB) return 100;

  const tokensA = tokenize(safeA);
  const tokensB = tokenize(safeB);

  const setA = new Set(tokensA);
  const setB = new Set(tokensB);
  let overlap = 0;
  for (const token of setA) {
    if (setB.has(token)) overlap += 1;
  }
  const tokenOverlap = overlap / Math.max(setA.size, setB.size, 1);

  const sharedTokens = tokensA.filter((t) => setB.has(t));
  let orderScore = 0;
  if (sharedTokens.length > 0) {
    let orderAccum = 0;
    sharedTokens.forEach((token) => {
      const posA = tokensA.indexOf(token);
      const posB = tokensB.indexOf(token);
      const maxLen = Math.max(tokensA.length, tokensB.length);
      const diff = Math.abs(posA - posB);
      const local = 1 - diff / Math.max(maxLen - 1, 1);
      orderAccum += Math.max(0, local);
    });
    orderScore = orderAccum / sharedTokens.length;
  }

  const charDistance = levenshtein(safeA, safeB);
  const maxLen = Math.max(safeA.length, safeB.length, 1);
  const charSimilarity = 1 - charDistance / maxLen;

  const lengthRatio =
    Math.min(safeA.length, safeB.length) / Math.max(safeA.length, safeB.length);

  const rawScore =
    0.6 * charSimilarity +
    0.25 * tokenOverlap +
    0.1 * orderScore +
    0.05 * lengthRatio;

  return Math.max(0, Math.min(100, Math.round(rawScore * 100)));
}

export function compareListResponses(userItems, officialItems, correctThreshold = 70) {
  const officialEntries = (officialItems || [])
    .map((item) => ({
      raw: item,
      norm: normalizeListItemForSimilarity(item),
    }))
    .filter((entry) => entry.norm);

  const userEntries = (userItems || [])
    .map((item) => ({
      raw: item,
      norm: normalizeListItemForSimilarity(item),
    }))
    .filter((entry) => entry.norm);

  const usedOfficial = new Set();
  const matches = [];

  for (const userEntry of userEntries) {
    let bestScore = -1;
    let bestIndex = -1;
    for (let i = 0; i < officialEntries.length; i++) {
      const official = officialEntries[i];
      let score = 0;
      if (official.norm && userEntry.norm && official.norm === userEntry.norm) {
        score = 100;
      } else {
        score = similarityScore(userEntry.norm, official.norm);
      }
      if (score > bestScore) {
        bestScore = score;
        bestIndex = i;
      }
    }

    const officialMatch = bestIndex >= 0 ? officialEntries[bestIndex] : null;
    const canUse =
      officialMatch && !usedOfficial.has(bestIndex) && bestScore >= correctThreshold;
    if (canUse) {
      usedOfficial.add(bestIndex);
    }

    matches.push({
      user: userEntry.raw,
      official: officialMatch ? officialMatch.raw : null,
      score: Math.max(0, bestScore),
      correct: canUse,
    });
  }

  const missing = officialEntries
    .filter((_, idx) => !usedOfficial.has(idx))
    .map((entry) => entry.raw);

  const extra = matches.filter((m) => !m.correct).map((m) => m.user);

  const correctCount = matches.filter((m) => m.correct).length;
  const totalExpected = officialEntries.length;
  const scorePercent =
    totalExpected > 0 ? Math.round((correctCount / totalExpected) * 100) : 0;

  const globalScore =
    matches.length > 0
      ? Math.round(
        matches.reduce((acc, m) => acc + m.score, 0) / Math.max(matches.length, 1)
      )
      : 0;

  return {
    matches,
    missing,
    extra,
    correctCount,
    totalExpected,
    scorePercent,
    globalScore,
  };
}

export default {
  normalizeListItem,
  similarityScore,
  compareListResponses,
};
