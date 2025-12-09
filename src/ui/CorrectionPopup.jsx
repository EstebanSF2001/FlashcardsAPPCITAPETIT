import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, AlertCircle, XCircle } from "lucide-react";
import { colors, buttonStyles } from "./theme";

const overlayStyle = {
  position: "fixed",
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  backgroundColor: "rgba(6, 12, 34, 0.6)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  zIndex: 1000,
  backdropFilter: "blur(10px)",
  padding: "1.25rem",
};

const popupStyle = {
  background:
    "linear-gradient(145deg, rgba(255,255,255,0.96), rgba(237,242,255,0.94))",
  borderRadius: "24px",
  padding: "2rem",
  position: "relative",
  width: "90%",
  maxWidth: "600px",
  maxHeight: "90vh",
  overflowY: "auto",
  boxShadow: "0 30px 70px rgba(15, 23, 42, 0.16)",
  textAlign: "center",
  border: `1px solid rgba(217, 226, 255, 0.95)`,
};

const titleStyle = {
  fontSize: "1.5rem",
  fontWeight: "700",
  color: colors.primaryDark,
  letterSpacing: "0.02em",
  marginBottom: "1rem",
};

const answerBoxStyle = {
  backgroundColor: "rgba(245, 247, 255, 0.9)",
  padding: "1rem",
  borderRadius: "12px",
  marginBottom: "1rem",
  textAlign: "left",
  border: `1px solid ${colors.border}`,
};

const labelStyle = {
  fontSize: "0.875rem",
  color: colors.textLight,
  marginBottom: "0.5rem",
  display: "block",
  fontWeight: "600",
};

const textStyle = {
  fontSize: "1rem",
  color: colors.text,
  lineHeight: "1.5",
};

const statsContainerStyle = {
  display: "flex",
  justifyContent: "space-around",
  marginBottom: "1.5rem",
  padding: "1rem",
  background:
    "linear-gradient(135deg, rgba(37, 99, 235, 0.06), rgba(34, 211, 238, 0.08))",
  borderRadius: "14px",
  border: `1px solid rgba(217, 226, 255, 0.95)`,
};

const statItemStyle = {
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
};

const statValueStyle = {
  fontSize: "1.25rem",
  fontWeight: "700",
  color: colors.primary,
};

const statLabelStyle = {
  fontSize: "0.8rem",
  color: colors.textLight,
};

const buttonContainerStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
  gap: "1rem",
  marginTop: "1.5rem",
};

const footerActionsStyle = {
  marginTop: "1.5rem",
  display: "flex",
  justifyContent: "flex-end",
  alignItems: "center",
  gap: "0.75rem",
  flexWrap: "wrap",
};

const hintStyle = {
  fontSize: "0.9rem",
  color: colors.textLight,
};

const gifBadgeStyle = {
  position: "absolute",
  top: "14px",
  right: "14px",
  width: "90px",
  maxWidth: "22vw",
  aspectRatio: "4 / 3",
  borderRadius: "12px",
  overflow: "hidden",
  boxShadow: "0 14px 28px rgba(15, 23, 42, 0.2)",
  border: "1px solid rgba(217, 226, 255, 0.95)",
  backgroundColor: "#0b1224",
};

const gifImageStyle = {
  width: "100%",
  height: "100%",
  objectFit: "cover",
  display: "block",
};

const noteButtonStyle = {
  position: "absolute",
  left: "1.25rem",
  bottom: "1.25rem",
  padding: "0.55rem 0.9rem",
  borderRadius: "10px",
  border: `1px solid ${colors.border}`,
  background:
    "linear-gradient(135deg, rgba(14,165,233,0.16), rgba(59,130,246,0.18))",
  color: colors.text,
  fontWeight: 700,
  fontSize: "0.9rem",
  cursor: "pointer",
  boxShadow: "0 10px 18px rgba(15,23,42,0.12)",
};

const noteModalOverlayStyle = {
  position: "fixed",
  inset: 0,
  backgroundColor: "rgba(6, 12, 34, 0.55)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  zIndex: 1200,
  padding: "1rem",
};

const noteModalStyle = {
  width: "90%",
  maxWidth: "520px",
  maxHeight: "80vh",
  background:
    "linear-gradient(145deg, rgba(255,255,255,0.97), rgba(237,242,255,0.95))",
  borderRadius: "18px",
  padding: "1.25rem 1.35rem",
  border: `1px solid ${colors.border}`,
  boxShadow: "0 26px 60px rgba(15,23,42,0.2)",
  overflow: "hidden",
  position: "relative",
};

const noteBoxStyle = {
  backgroundColor: "rgba(15, 23, 42, 0.04)",
  padding: "1rem",
  borderRadius: "12px",
  textAlign: "left",
  border: `1px solid ${colors.border}`,
  maxHeight: "60vh",
  overflowY: "auto",
};

const noteTitleStyle = {
  fontSize: "1.05rem",
  fontWeight: 800,
  color: colors.primaryDark,
  margin: 0,
  marginBottom: "0.75rem",
};

const noteCloseStyle = {
  position: "absolute",
  top: "0.6rem",
  right: "0.6rem",
  cursor: "pointer",
  fontWeight: 700,
  color: colors.textLight,
  border: "none",
  background: "transparent",
  padding: "0.25rem 0.4rem",
};

const autoCloseToggleStyle = {
  marginTop: "1rem",
  padding: "0.75rem",
  borderRadius: "12px",
  border: `1px solid ${colors.border}`,
  background: "rgba(248,250,252,0.9)",
  display: "flex",
  alignItems: "center",
  gap: "0.55rem",
  justifyContent: "center",
};

const sparklesLayerStyle = {
  position: "absolute",
  inset: "0",
  pointerEvents: "none",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
};

const normalizeWord = (str) =>
  str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");

const buildKeywordWordSet = (keywords) => {
  const set = new Set();
  (keywords || []).forEach((kw) => {
    if (!kw) return;
    kw
      .split(/\s+/)
      .map(normalizeWord)
      .filter(Boolean)
      .forEach((token) => set.add(token));
  });
  return set;
};

const DiffViewer = ({ text, comparisonText, mode, keywords = [] }) => {
  if (!text) return null;

  // Fallback for long text to avoid heavy DOM
  if (text.length > 300) {
    return <div style={textStyle}>{text}</div>;
  }

  const normalize = (str) =>
    str
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]/g, "");

  const getRoot = (str) => {
    // Basic suffix stripping for Spanish (visual amnesty)
    const suffixes = ["es", "s", "ciones", "cion", "ar", "er", "ir", "mos", "an", "en"];
    for (const suffix of suffixes) {
      if (str.endsWith(suffix) && str.length > suffix.length + 3) {
        return str.slice(0, -suffix.length);
      }
    }
    return str;
  };

  const words = text.split(/\s+/);
  const comparisonWords = (comparisonText || "").split(/\s+/).map(normalize).filter(Boolean);
  const comparisonSet = new Set(comparisonWords);
  const comparisonRoots = new Set(comparisonWords.map(getRoot));

  const keywordSet = buildKeywordWordSet(keywords);

  const checkMatch = (word) => {
    const norm = normalize(word);
    if (!norm) return false;
    if (comparisonSet.has(norm)) return "exact";

    // Fuzzy / Root match
    const root = getRoot(norm);
    if (norm.length > 3 && comparisonRoots.has(root)) return "fuzzy";

    // Substring match for long words (Visual Amnesty)
    // Avoid short words matching inside longer words (e.g. "son" in "person")
    if (norm.length > 5) {
      if (comparisonWords.some(cw => (cw.length > 5 && (cw.includes(norm) || norm.includes(cw))))) {
        return "fuzzy";
      }
    }
    return false;
  };

  return (
    <div style={textStyle}>
      {words.map((word, index) => {
        const matchType = checkMatch(word);
        const norm = normalize(word);

        let color = "inherit";
        let textDecoration = "none";
        let fontWeight = "normal";
        let backgroundColor = "transparent";

        if (mode === "correct") {
          // Correct Answer View:
          // User Request:
          // - Common Match -> Blue
          // - Keyword Match -> Green
          // - Missing Keyword -> Red
          // - Missing Normal Text -> Yellow

          if (matchType) {
            // User wrote this word (Match)
            if (keywordSet.has(norm)) {
              color = "#16a34a"; // Green-600 (Matched Keyword)
              fontWeight = "bold";
            } else {
              color = "#2563eb"; // Blue-600 (Matched Common)
            }
          } else {
            // User MISSED this word
            if (keywordSet.has(norm)) {
              color = "#dc2626"; // Red-600 (Missing Keyword - Critical)
              fontWeight = "bold";
              backgroundColor = "#fee2e2"; // Red-100
            } else {
              // Missing normal text
              color = "#b45309"; // Amber-700
              backgroundColor = "#fef3c7"; // Amber-100 (Yellowish)
            }
          }
        } else if (mode === "user") {
          // User Answer View:
          // - Extra/Wrong words -> Red/Strikethrough
          // - Matched words -> Green/Blue Text (Visual Amnesty)
          if (!matchType) {
            color = "#b91c1c"; // red-700
            textDecoration = "line-through";
            backgroundColor = "#fee2e2"; // red-100
            opacity: 0.8;
          } else {
            // It matches! Visual affirmation
            color = matchType === "exact" ? "#2563eb" : "#3b82f6"; // Blueish
            if (matchType === "fuzzy") {
              // borderBottom = "1px dotted #3b82f6"; // Optional indication
            }
          }
        }

        return (
          <motion.span
            key={index}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: index * 0.005 }}
            style={{
              color,
              textDecoration,
              fontWeight,
              backgroundColor,
              borderRadius: "4px",
              padding: backgroundColor !== "transparent" ? "0 2px" : "0",
              margin: backgroundColor !== "transparent" ? "0 1px" : "0"
            }}
          >
            {word}{" "}
          </motion.span>
        );
      })}
    </div>
  );
};


const ListResultViewer = ({ listResult }) => {
  if (!listResult) return null;
  const { matches = [], missing = [], extra = [] } = listResult;

  const itemStyle = {
    display: "flex",
    alignItems: "center",
    gap: "0.5rem",
    padding: "0.35rem 0.5rem",
    borderRadius: "6px",
    marginBottom: "0.25rem",
    fontSize: "0.95rem",
    textAlign: "left"
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
      {/* Matches */}
      {matches.map((item, i) => (
        <div key={`match-${i}`} style={{ ...itemStyle, backgroundColor: "rgba(220, 252, 231, 0.5)", border: "1px solid rgba(134, 239, 172, 0.4)" }}>
          <CheckCircle2 size={18} color="#16a34a" />
          <span style={{ color: "#15803d", fontWeight: "600" }}>{item}</span>
        </div>
      ))}
      {/* Missing */}
      {missing.map((item, i) => (
        <div key={`missing-${i}`} style={{ ...itemStyle, backgroundColor: "rgba(254, 243, 199, 0.5)", border: "1px solid rgba(252, 211, 77, 0.4)" }}>
          <AlertCircle size={18} color="#d97706" />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ color: "#b45309", fontSize: "0.85rem", fontWeight: "600" }}>Faltó:</span>
            <span style={{ color: "#92400e" }}>{item}</span>
          </div>
        </div>
      ))}
      {/* Extra */}
      {extra.map((item, i) => (
        <div key={`extra-${i}`} style={{ ...itemStyle, backgroundColor: "rgba(254, 226, 226, 0.5)", border: "1px solid rgba(252, 165, 165, 0.4)" }}>
          <XCircle size={18} color="#dc2626" />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ color: "#b91c1c", fontSize: "0.85rem", fontWeight: "600" }}>Inventado / Erróneo:</span>
            <span style={{ color: "#991b1b", textDecoration: "line-through" }}>{item}</span>
          </div>
        </div>
      ))}
    </div>
  );
};

const CorrectionPopup = ({
  isOpen,
  correctAnswer,
  userAnswer,
  onGrade,
  onNext,
  onClose,
  feedbackDetails,
  selectedGrade,
  keywords = [],
  reactionGifSrc,
  note,
  autoCloseEnabled,
  onToggleAutoClose,
  nachoModeEnabled = false,
  autoGradeResult = null,
  nachoTimeout = false,
  comments = [],
  onAddComment,
}) => {
  const [showNoteModal, setShowNoteModal] = React.useState(false);
  const [showSuccessSparkles, setShowSuccessSparkles] = React.useState(false);
  const [localComment, setLocalComment] = React.useState("");

  React.useEffect(() => {
    if (!isOpen) {
      setShowNoteModal(false);
      setShowSuccessSparkles(false);
      setLocalComment("");
    }
  }, [isOpen]);

  const handleAddLocalComment = () => {
    if (localComment.trim() && onAddComment) {
      onAddComment(localComment);
      setLocalComment("");
    }
  };

  // if (!isOpen) return null; // REMOVED to allow AnimatePresence to handle exit

  const { score, keywordStats, recommendation, details } = feedbackDetails || {};
  const hasFeedback = typeof score === "number";
  const canGoNext = typeof onNext === "function";
  const nextDisabled = nachoModeEnabled ? false : !selectedGrade;

  const handleCloseWithReset = () => {
    setShowSuccessSparkles(false);
    if (onClose) {
      onClose();
    }
  };

  const handleGradeClick = (grade) => {
    if (typeof onGrade === "function") {
      onGrade(grade);
    }

    if (grade === "success") {
      if (autoCloseEnabled && onClose) {
        handleCloseWithReset();
      } else {
        setShowSuccessSparkles(true);
      }
    } else if (autoCloseEnabled && onClose) {
      handleCloseWithReset();
    }
  };

  const sparkles = [
    { x: "18%", y: "22%", size: "14px" },
    { x: "44%", y: "16%", size: "11px" },
    { x: "70%", y: "26%", size: "12px" },
    { x: "28%", y: "64%", size: "10px" },
    { x: "62%", y: "58%", size: "16px" },
    { x: "80%", y: "38%", size: "9px" },
  ];

  const renderHighlightedText = () => {
    if (!correctAnswer) return null;

    const userWords = new Set(
      (userAnswer || "")
        .split(/\s+/)
        .map(normalizeWord)
        .filter(Boolean)
    );

    const keywordSet = buildKeywordWordSet(keywords);

    return (
      <div style={textStyle}>
        {correctAnswer.split(/\s+/).map((word, index) => {
          const norm = normalizeWord(word);
          const isPresent = userWords.has(norm);
          const isKeyword = keywordSet.has(norm);

          let color = "inherit";
          let fontWeight = "normal";

          if (isPresent) {
            if (isKeyword) {
              color = "#16a34a";
              fontWeight = "bold";
            } else {
              color = "#2563eb";
            }
          } else if (isKeyword) {
            color = "#dc2626";
            fontWeight = "bold";
          }

          return (
            <span key={index} style={{ color, fontWeight }}>
              {word}{" "}
            </span>
          );
        })}
      </div>
    );
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="popup-overlay"
          style={overlayStyle}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            key="popup-content"
            style={popupStyle}
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
          >
            <AnimatePresence>
              {showSuccessSparkles && (
                <motion.div
                  key="sparkles-layer"
                  style={sparklesLayerStyle}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.05 }}
                  transition={{ duration: 0.6, ease: "easeOut" }}
                >
                  {sparkles.map((sparkle, idx) => (
                    <motion.div
                      key={`sparkle-${idx}`}
                      initial={{ opacity: 0, scale: 0.6 }}
                      animate={{ opacity: [0.2, 1, 0.5, 0], scale: [0.8, 1.1, 1] }}
                      transition={{ duration: 0.8, repeat: Infinity, repeatType: "loop", delay: idx * 0.1 }}
                      style={{
                        position: "absolute",
                        left: sparkle.x,
                        top: sparkle.y,
                        width: sparkle.size,
                        height: sparkle.size,
                        borderRadius: "50%",
                        background: "radial-gradient(circle, rgba(255,255,255,0.95), rgba(16,185,129,0.45))",
                        boxShadow: "0 0 12px rgba(16,185,129,0.6)",
                      }}
                    />
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
            {reactionGifSrc && (
              <div style={gifBadgeStyle}>
                <img
                  src={reactionGifSrc}
                  alt="Reaccion"
                  style={gifImageStyle}
                  loading="lazy"
                />
              </div>
            )}
            <h2 style={titleStyle}>Correccion</h2>

            {details?.isList ? (
              <div style={answerBoxStyle}>
                <h4 style={{ ...labelStyle, marginBottom: "0.75rem" }}>Evaluación de Lista:</h4>
                <ListResultViewer listResult={details.listResult} />
              </div>
            ) : (
              <>
                <div style={answerBoxStyle}>
                  <span style={labelStyle}>Respuesta correcta (resaltada):</span>
                  {/* Diff Viewer for Correct Answer - Highlights Missing Words in Green */}
                  <DiffViewer
                    text={correctAnswer}
                    comparisonText={userAnswer}
                    mode="correct"
                    keywords={keywords}
                  />
                </div>

                {userAnswer && (
                  <div style={answerBoxStyle}>
                    <span style={labelStyle}>Tu respuesta:</span>
                    {/* Diff Viewer for User Answer - Highlights Extra/Wrong Words in Red */}
                    <DiffViewer
                      text={userAnswer}
                      comparisonText={correctAnswer}
                      mode="user"
                    />
                  </div>
                )}
              </>
            )}

            {hasFeedback && (
              <div style={statsContainerStyle}>
                <div style={statItemStyle}>
                  <span style={statValueStyle}>{score}%</span>
                  <span style={statLabelStyle}>Precision</span>
                </div>
                {keywordStats && (
                  <div style={statItemStyle}>
                    <span style={statValueStyle}>
                      {keywordStats.found}/{keywordStats.total}
                    </span>
                    <span style={statLabelStyle}>Palabras clave</span>
                  </div>
                )}
                {recommendation && (
                  <div style={statItemStyle}>
                    <span style={{ ...statValueStyle, fontSize: "1rem" }}>
                      {recommendation.label}
                    </span>
                    <span style={statLabelStyle}>Recomendacion</span>
                  </div>
                )}
              </div>
            )}

            {!nachoModeEnabled && (
              <div style={buttonContainerStyle}>
                <button
                  type="button"
                  style={{
                    ...buttonStyles.base,
                    backgroundColor:
                      selectedGrade === "failure" ? "#EF4444" : "#fca5a5",
                    color: "white",
                    flexDirection: "column",
                    gap: "0.5rem",
                    padding: "1rem 0.5rem",
                    height: "auto",
                    opacity: selectedGrade && selectedGrade !== "failure" ? 0.5 : 1,
                    transform:
                      selectedGrade === "failure" ? "scale(1.05)" : "scale(1)",
                    border: selectedGrade === "failure" ? "2px solid #991b1b" : "none",
                  }}
                  onClick={() => handleGradeClick("failure")}
                >
                  <XCircle size={24} />
                  <span style={{ fontSize: "0.9rem" }}>Nada que ver</span>
                </button>

                <button
                  type="button"
                  style={{
                    ...buttonStyles.base,
                    backgroundColor:
                      selectedGrade === "partial" ? "#F59E0B" : "#fcd34d",
                    color: "white",
                    flexDirection: "column",
                    gap: "0.5rem",
                    padding: "1rem 0.5rem",
                    height: "auto",
                    opacity: selectedGrade && selectedGrade !== "partial" ? 0.5 : 1,
                    transform:
                      selectedGrade === "partial" ? "scale(1.05)" : "scale(1)",
                    border: selectedGrade === "partial" ? "2px solid #b45309" : "none",
                  }}
                  onClick={() => handleGradeClick("partial")}
                >
                  <AlertCircle size={24} />
                  <span style={{ fontSize: "0.9rem" }}>A medias</span>
                </button>

                <button
                  type="button"
                  style={{
                    ...buttonStyles.base,
                    backgroundColor:
                      selectedGrade === "success" ? "#10B981" : "#6ee7b7",
                    color: "white",
                    flexDirection: "column",
                    gap: "0.5rem",
                    padding: "1rem 0.5rem",
                    height: "auto",
                    opacity: selectedGrade && selectedGrade !== "success" ? 0.5 : 1,
                    transform:
                      selectedGrade === "success" ? "scale(1.05)" : "scale(1)",
                    border: selectedGrade === "success" ? "2px solid #065f46" : "none",
                  }}
                  onClick={() => handleGradeClick("success")}
                >
                  <CheckCircle2 size={24} />
                  <span style={{ fontSize: "0.9rem" }}>La clavo</span>
                </button>
              </div>
            )}

            {nachoModeEnabled && (
              <div style={{ margin: "1rem 0 0.5rem" }}>
                <div
                  className={`nacho-result-pill nacho-${autoGradeResult?.grade || "unknown"}`}
                >
                  {autoGradeResult?.grade === "perfect" && "Evaluación automática: ¡La clavaste!"}
                  {autoGradeResult?.grade === "partial" && "Evaluación automática: A medias"}
                  {autoGradeResult?.grade === "wrong" && "Evaluación automática: Nada que ver"}
                  {!autoGradeResult && "Evaluación automática lista"}
                </div>
                {autoGradeResult && (
                  <p className="nacho-metrics">
                    Similaridad: {(autoGradeResult.similarity * 100).toFixed(0)}% · Palabras clave:{" "}
                    {autoGradeResult.keywordsMatched}/{autoGradeResult.keywordsTotal || 0}
                  </p>
                )}
                {nachoTimeout && (
                  <p className="nacho-metrics">Tiempo agotado: respuesta marcada automáticamente.</p>
                )}
              </div>
            )}


            {/* Comments Section */}
            <div style={{ marginTop: "1.5rem", paddingTop: "1rem", borderTop: `1px solid ${colors.border}`, textAlign: "left" }}>
              <h4 style={{ fontSize: "0.95rem", color: colors.text, margin: "0 0 0.5rem 0" }}>Bitácora / Notas</h4>

              {comments && comments.length > 0 && (
                <div style={{ maxHeight: "120px", overflowY: "auto", marginBottom: "0.75rem", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                  {comments.slice().reverse().map((c, idx) => (
                    <div key={c.id || idx} style={{ background: "rgba(241,245,249,0.5)", padding: "0.5rem", borderRadius: "6px", fontSize: "0.85rem" }}>
                      <div style={{ fontSize: "0.75rem", color: colors.textLight }}>{new Date(c.date).toLocaleString()}</div>
                      <div style={{ color: colors.text }}>{c.text}</div>
                    </div>
                  ))}
                </div>
              )}

              <div style={{ display: "flex", gap: "0.5rem" }}>
                <input
                  type="text"
                  value={localComment}
                  onChange={(e) => setLocalComment(e.target.value)}
                  placeholder="Agregar una nota..."
                  style={{
                    flex: 1,
                    padding: "0.5rem",
                    borderRadius: "6px",
                    border: `1px solid ${colors.border}`,
                    fontSize: "0.9rem"
                  }}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddLocalComment()}
                />
                <button
                  onClick={handleAddLocalComment}
                  style={{ ...buttonStyles.base, ...buttonStyles.secondary, padding: "0.5rem 1rem", fontSize: "0.85rem" }}
                >
                  Guardar
                </button>
              </div>
            </div>

            <div style={autoCloseToggleStyle}>
              <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={!!autoCloseEnabled}
                  onChange={onToggleAutoClose}
                  style={{ width: "16px", height: "16px" }}
                />
                <span style={{ fontSize: "0.9rem", color: colors.text }}>
                  Cerrar automáticamente al elegir respuesta
                </span>
              </label>
            </div>

            {(canGoNext || onClose) && (
              <div style={footerActionsStyle}>
                {!selectedGrade && canGoNext && (
                  <span style={hintStyle}>Selecciona una opcion para continuar.</span>
                )}
                {note && note.trim() && (
                  <button
                    type="button"
                    style={noteButtonStyle}
                    onClick={() => setShowNoteModal(true)}
                  >
                    Ver nota
                  </button>
                )}
                {onClose && (
                  <button
                    type="button"
                    style={{
                      ...buttonStyles.base,
                      ...buttonStyles.secondary,
                      padding: "0.85rem 1.2rem",
                    }}
                    onClick={handleCloseWithReset}
                  >
                    Cerrar
                  </button>
                )}
                <button
                  type="button"
                  style={{
                    ...buttonStyles.base,
                    ...buttonStyles.primary,
                    padding: "0.85rem 1.2rem",
                    opacity: nextDisabled ? 0.6 : 1,
                    cursor: nextDisabled ? "not-allowed" : "pointer",
                  }}
                  onClick={() => !nextDisabled && onNext && onNext()}
                  disabled={nextDisabled || !onNext}
                >
                  Siguiente tarjeta
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
      <AnimatePresence>
        {showNoteModal && note && note.trim() && (
          <motion.div
            key="note-modal-overlay"
            style={noteModalOverlayStyle}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowNoteModal(false)}
          >
            <motion.div
              key="note-modal-content"
              style={noteModalStyle}
              initial={{ scale: 0.92, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.92, opacity: 0, y: 12 }}
              transition={{ type: "spring", stiffness: 280, damping: 22 }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                style={noteCloseStyle}
                onClick={() => setShowNoteModal(false)}
                aria-label="Cerrar nota"
              >
                X
              </button>
              <h3 style={noteTitleStyle}>Nota</h3>
              <div style={noteBoxStyle}>
                <div style={{ ...textStyle, whiteSpace: "pre-wrap" }}>{note}</div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AnimatePresence>
  );
};

export default CorrectionPopup;
