export const colors = {
  background: "#eef2ff",
  board: "#ffffff",
  border: "#dfe3ff",
  text: "#0f172a",
  muted: "#5b6472",
  primary: "#5f65ff",
  primaryDark: "#454bdb",
  accent: "#c084fc",
  chipBg: "#eff1ff",
  chipBorder: "#c7d2fe",
};

export const layoutStyles = {
  appShell: {
    minHeight: "100vh",
    width: "100%",
    background: "linear-gradient(135deg, #eef4ff 0%, #fdf2ff 100%)",
    padding: "clamp(1.25rem, 6vw, 2.5rem) 1rem",
    boxSizing: "border-box",
    fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
    display: "flex",
    alignItems: "stretch",
    justifyContent: "center",
  },
  board: {
    width: "100%",
    maxWidth: "980px",
    margin: "0 auto",
    backgroundColor: colors.board,
    borderRadius: "24px",
    padding: "clamp(1.1rem, 4vw, 2rem)",
    boxShadow: "0 30px 80px rgba(15, 23, 42, 0.12)",
    border: `1px solid ${colors.border}`,
    boxSizing: "border-box",
  },
  sectionTitle: {
    fontSize: "0.95rem",
    letterSpacing: "0.04em",
    textTransform: "uppercase",
    color: colors.muted,
    marginBottom: "0.75rem",
    fontWeight: 600,
  },
  controlsBar: {
    display: "flex",
    flexWrap: "wrap",
    gap: "0.75rem",
    marginBottom: "0.9rem",
    width: "100%",
  },
  summaryCard: {
    width: "100%",
    borderRadius: "18px",
    border: `1px solid ${colors.border}`,
    padding: "0.85rem 1rem",
    background:
      "linear-gradient(120deg, rgba(99, 102, 241, 0.08), rgba(59, 130, 246, 0.12))",
    display: "flex",
    flexDirection: "column",
    gap: "0.5rem",
    marginBottom: "1rem",
  },
  statsRow: {
    display: "flex",
    flexWrap: "wrap",
    gap: "1rem",
    width: "100%",
  },
  statCard: {
    flex: "1 1 150px",
    backgroundColor: "#fff",
    borderRadius: "12px",
    border: `1px solid ${colors.border}`,
    padding: "0.75rem 1rem",
    boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
  },
  studyCard: {
    width: "100%",
    borderRadius: "22px",
    border: `1px solid ${colors.border}`,
    padding: "clamp(1rem, 3vw, 1.5rem)",
    backgroundColor: "#fdfdff",
    boxShadow: "0 20px 35px rgba(15, 23, 42, 0.08)",
    marginBottom: "1.5rem",
  },
  cardHeader: {
    display: "flex",
    justifyContent: "space-between",
    gap: "0.75rem",
    alignItems: "flex-start",
    flexWrap: "wrap",
    marginBottom: "1rem",
  },
  questionText: {
    fontSize: "clamp(1rem, 3vw, 1.1rem)",
    fontWeight: 600,
    color: colors.text,
    marginBottom: "0.5rem",
  },
  helperText: {
    color: colors.muted,
    marginBottom: "0.75rem",
    fontSize: "clamp(0.9rem, 2.6vw, 0.95rem)",
  },
};

export const buttonStyles = {
  base: {
    padding: "0.75rem 1.2rem",
    minHeight: "44px",
    borderRadius: "999px",
    border: "1px solid transparent",
    fontWeight: 600,
    fontSize: "1rem",
    cursor: "pointer",
    transition: "transform 0.2s ease, box-shadow 0.2s ease, filter 0.2s ease",
    display: "inline-flex",
    gap: "0.35rem",
    alignItems: "center",
    justifyContent: "center",
  },
  primary: {
    background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
    color: "#fff",
    borderColor: "transparent",
    boxShadow: "0 10px 20px rgba(99, 102, 241, 0.3)",
  },
  secondary: {
    backgroundColor: "#fff",
    color: colors.primaryDark,
    borderColor: colors.border,
    boxShadow: "0 8px 16px rgba(15, 23, 42, 0.07)",
  },
};

export const disabledButtonStyle = {
  opacity: 0.5,
  cursor: "not-allowed",
  boxShadow: "none",
};

export const chipStyle = {
  display: "inline-flex",
  alignItems: "center",
  padding: "0.15rem 0.65rem",
  borderRadius: "999px",
  backgroundColor: colors.chipBg,
  border: `1px solid ${colors.chipBorder}`,
  color: colors.primaryDark,
  fontSize: "0.8rem",
  fontWeight: 600,
  marginRight: "0.35rem",
  marginBottom: "0.25rem",
};

export const metaItemStyle = {
  flex: "1 1 120px",
  backgroundColor: "#fff",
  borderRadius: "12px",
  border: `1px solid ${colors.border}`,
  padding: "0.85rem 1rem",
  boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
};

export const progressTrackStyle = {
  width: "100%",
  height: "6px",
  borderRadius: "999px",
  backgroundColor: "rgba(255,255,255,0.5)",
  marginTop: "0.35rem",
  overflow: "hidden",
};

export const progressFillStyle = {
  height: "100%",
  borderRadius: "999px",
  background:
    "linear-gradient(90deg, rgba(99,102,241,1) 0%, rgba(99,102,241,0.2) 100%)",
};

export const summaryStatItemStyle = {
  flex: "1 1 150px",
  display: "flex",
  flexDirection: "column",
  gap: "0.2rem",
  minWidth: "120px",
};

export const summaryStatLabelStyle = {
  fontSize: "0.72rem",
  color: colors.muted,
  letterSpacing: "0.04em",
  textTransform: "uppercase",
};

export const summaryStatValueStyle = {
  fontSize: "1.35rem",
  fontWeight: 700,
  color: colors.text,
};

export const controlCardStyle = {
  flex: "1 1 200px",
  backgroundColor: "#f8f9ff",
  borderRadius: "16px",
  border: `1px solid ${colors.border}`,
  padding: "0.65rem 0.85rem",
  boxShadow: "0 6px 14px rgba(15, 23, 42, 0.05)",
};

export const controlLabelStyle = {
  fontSize: "0.72rem",
  letterSpacing: "0.08em",
  textTransform: "uppercase",
  color: colors.muted,
  fontWeight: 700,
};

export const selectStyle = {
  width: "100%",
  marginTop: "0.5rem",
  padding: "0.4rem 0.6rem",
  borderRadius: "10px",
  border: `1px solid ${colors.border}`,
  fontSize: "1rem",
  backgroundColor: "#fff",
  color: colors.text,
};

export const textAreaStyle = {
  width: "100%",
  minHeight: "130px",
  borderRadius: "18px",
  border: `1px solid ${colors.border}`,
  padding: "0.85rem 1rem",
  fontSize: "1rem",
  lineHeight: 1.5,
  resize: "vertical",
  boxShadow: "0 8px 16px rgba(15, 23, 42, 0.08)",
  backgroundColor: "#fff",
  color: colors.text,
};

export const clozeInputStyle = {
  minWidth: "130px",
  borderRadius: "12px",
  border: `1px solid ${colors.border}`,
  padding: "0.35rem 0.65rem",
  fontSize: "1rem",
  margin: "0 0.2rem",
  color: colors.text,
};

export const textInputStyle = {
  width: "100%",
  borderRadius: "14px",
  border: `1px solid ${colors.border}`,
  padding: "0.65rem 0.85rem",
  fontSize: "1rem",
  boxShadow: "0 6px 12px rgba(15, 23, 42, 0.05)",
  backgroundColor: "#fff",
  color: colors.text,
};

export const feedbackCardStyle = {
  marginTop: "1rem",
  padding: "1rem",
  borderRadius: "18px",
  border: `1px solid ${colors.border}`,
  backgroundColor: "#f5f7ff",
  boxShadow: "0 18px 28px rgba(15, 23, 42, 0.08)",
};

export const questionBoxStyle = {
  padding: "1rem 1.25rem",
  borderRadius: "20px",
  border: `1px solid ${colors.border}`,
  backgroundColor: "#fff",
  boxShadow: "0 12px 20px rgba(15, 23, 42, 0.08)",
  marginBottom: "1rem",
};

export const warningCardStyle = {
  marginTop: "1rem",
  padding: "1rem",
  borderRadius: "16px",
  border: "1px solid #fdba74",
  backgroundColor: "#fff7ed",
  color: "#92400e",
  boxShadow: "0 12px 20px rgba(249, 115, 22, 0.2)",
};

export const miniBinderContainerStyle = {
  flex: "0 0 260px",
  display: "flex",
  flexDirection: "column",
  gap: "0.5rem",
  alignSelf: "flex-start",
  maxHeight: "420px",
  overflow: "hidden",
  background: "linear-gradient(145deg, #020617, #0f172a)",
  borderRadius: "14px",
  padding: "1rem 1rem 1.25rem",
  boxShadow: "inset 0 0 25px rgba(0,0,0,0.6), 0 20px 35px rgba(2,6,23,0.8)",
  border: "1px solid rgba(15,23,42,0.7)",
};

export const miniBinderGridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(3, 1fr)",
  gap: "6px",
  maxHeight: "320px",
  overflow: "hidden",
};

export const miniBinderCardStyle = {
  width: "100%",
  paddingTop: "140%",
  position: "relative",
  borderRadius: "12px",
  background: "linear-gradient(160deg, #030712, #0f172a)",
  boxShadow: "0 10px 18px rgba(0,0,0,0.7)",
  border: "2px solid rgba(15,23,42,0.8)",
};

export const miniBinderCardInnerStyle = {
  position: "absolute",
  inset: "6px",
  borderRadius: "8px",
  background: "#111827",
  boxShadow: "inset 0 0 12px rgba(0,0,0,0.8)",
};
