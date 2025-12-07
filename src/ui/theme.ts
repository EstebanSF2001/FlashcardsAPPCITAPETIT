export const colors = {
  background: "#f5f7ff",
  board: "rgba(255,255,255,0.9)",
  border: "#d9e2ff",
  text: "#0b1224",
  muted: "#5f6680",
  textLight: "#737b8c",
  primary: "#2563eb",
  primaryDark: "#1d4ed8",
  accent: "#f59e0b",
  chipBg: "#eef2ff",
  chipBorder: "#cbd5ff",
};

export const layoutStyles = {
  appShell: {
    minHeight: "100vh",
    width: "100%",
    overflowX: "hidden",
    backgroundColor: colors.background,
    backgroundImage:
      "radial-gradient(circle at 18% 20%, rgba(37, 99, 235, 0.12), transparent 32%), radial-gradient(circle at 82% 8%, rgba(245, 158, 11, 0.16), transparent 28%), linear-gradient(135deg, #f7f9ff 0%, #e8ecff 100%)",
    padding: "clamp(1rem, 5vw, 2rem) clamp(0.9rem, 4vw, 2.4rem)",
    boxSizing: "border-box",
    fontFamily:
      "'Space Grotesk', 'Inter', system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
    display: "flex",
    alignItems: "stretch",
    justifyContent: "center",
  },
  board: {
    width: "100%",
    maxWidth: "none",
    margin: "0 auto",
    backgroundColor: colors.board,
    borderRadius: "24px",
    padding: "clamp(0.9rem, 2vw, 2rem)",
    boxShadow: "0 24px 70px rgba(15, 23, 42, 0.14)",
    border: `1px solid rgba(217, 226, 255, 0.9)`,
    backdropFilter: "blur(12px)",
    boxSizing: "border-box",
    transform: "scale(0.95)",
    transformOrigin: "top center",
  },
  sectionTitle: {
    fontSize: "0.96rem",
    letterSpacing: "0.08em",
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
    padding: "0.65rem 0.9rem",
    background:
      "linear-gradient(125deg, rgba(37, 99, 235, 0.1), rgba(34, 211, 238, 0.12))",
    display: "flex",
    flexDirection: "column",
    gap: "0.35rem",
    marginBottom: "0.75rem",
  },
  statsRow: {
    display: "flex",
    flexWrap: "wrap",
    gap: "1rem",
    width: "100%",
  },
  statCard: {
    flex: "1 1 150px",
    backgroundColor: "rgba(223, 205, 205, 0.94)",
    borderRadius: "12px",
    border: `1px solid rgba(217, 226, 255, 0.9)`,
    padding: "0.9rem 1.05rem",
    boxShadow: "0 10px 24px rgba(15, 23, 42, 0.06)",
  },
  studyCard: {
    width: "100%",
    borderRadius: "22px",
    border: `1px solid ${colors.border}`,
    padding: "clamp(0.85rem, 2.6vw, 1.3rem)",
    backgroundColor: "rgba(255,255,255,0.88)",
    boxShadow: "0 22px 38px rgba(15, 23, 42, 0.1)",
    marginBottom: "1rem",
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
    color: colors.textLight,
    marginBottom: "0.8rem",
    fontSize: "clamp(0.9rem, 2.6vw, 0.98rem)",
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
    background: "linear-gradient(135deg, #2563eb, #22d3ee)",
    color: "#fff",
    borderColor: "transparent",
    boxShadow: "0 12px 24px rgba(37, 99, 235, 0.35)",
  },
  secondary: {
    backgroundColor: "rgba(255,255,255,0.96)",
    color: colors.primaryDark,
    borderColor: "rgba(217, 226, 255, 0.9)",
    boxShadow: "0 10px 20px rgba(15, 23, 42, 0.08)",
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
  backgroundColor: "rgba(255,255,255,0.94)",
  borderRadius: "12px",
  border: `1px solid rgba(217, 226, 255, 0.9)`,
  padding: "0.85rem 1rem",
  boxShadow: "0 8px 18px rgba(15, 23, 42, 0.05)",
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
    "linear-gradient(90deg, #2563eb 0%, #22d3ee 55%, rgba(37,99,235,0.18) 100%)",
};

export const summaryStatItemStyle = {
  flex: "1 1 130px",
  display: "flex",
  flexDirection: "column",
  gap: "0.2rem",
  minWidth: "110px",
};

export const summaryStatLabelStyle = {
  fontSize: "0.72rem",
  color: colors.textLight,
  letterSpacing: "0.04em",
  textTransform: "uppercase",
};

export const summaryStatValueStyle = {
  fontSize: "1.35rem",
  fontWeight: 700,
  color: colors.text,
};

export const controlCardStyle = {
  flex: "1 1 100px",
  backgroundColor: "rgba(255,255,255,0.86)",
  borderRadius: "16px",
  border: `1px solid rgba(217, 226, 255, 0.9)`,
  padding: "0.65rem 0.85rem",
  boxShadow: "0 10px 18px rgba(15, 23, 42, 0.06)",
};

export const controlLabelStyle = {
  fontSize: "0.72rem",
  letterSpacing: "0.08em",
  textTransform: "uppercase",
  color: colors.textLight,
  fontWeight: 700,
};

export const selectStyle = {
  width: "100%",
  marginTop: "0.5rem",
  padding: "0.4rem 0.6rem",
  borderRadius: "10px",
  border: `1px solid rgba(217, 226, 255, 0.95)`,
  fontSize: "1rem",
  backgroundColor: "rgba(255,255,255,0.96)",
  color: colors.text,
  boxShadow: "0 8px 16px rgba(15, 23, 42, 0.06)",
};

export const textAreaStyle = {
  width: "100%",
  minHeight: "190px",
  borderRadius: "18px",
  border: `1px solid rgba(217, 226, 255, 0.95)`,
  padding: "0.85rem 1rem",
  fontSize: "1rem",
  lineHeight: 1.5,
  resize: "vertical",
  boxShadow: "0 12px 24px rgba(15, 23, 42, 0.08)",
  backgroundColor: "rgba(255,255,255,0.94)",
  color: colors.text,
};

export const clozeInputStyle = {
  minWidth: "130px",
  borderRadius: "12px",
  border: `1px solid rgba(217, 226, 255, 0.9)`,
  padding: "0.35rem 0.65rem",
  fontSize: "1rem",
  margin: "0 0.2rem",
  color: colors.text,
};

export const textInputStyle = {
  width: "200%",
  borderRadius: "14px",
  border: `1px solid rgba(217, 226, 255, 0.95)`,
  padding: "0.65rem 0.85rem",
  fontSize: "1rem",
  boxShadow: "0 10px 18px rgba(15, 23, 42, 0.05)",
  backgroundColor: "rgba(255,255,255,0.95)",
  color: colors.text,
};

export const feedbackCardStyle = {
  marginTop: "1rem",
  padding: "1rem",
  borderRadius: "18px",
  border: `1px solid rgba(217, 226, 255, 0.95)`,
  background:
    "linear-gradient(135deg, rgba(37, 99, 235, 0.05), rgba(34, 211, 238, 0.06))",
  boxShadow: "0 18px 30px rgba(15, 23, 42, 0.08)",
};

export const questionBoxStyle = {
  padding: "1rem 1.25rem",
  borderRadius: "20px",
  border: `1px solid ${colors.border}`,
  backgroundColor: "rgba(255,255,255,0.95)",
  boxShadow: "0 16px 26px rgba(15, 23, 42, 0.08)",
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
  flex: "0 0 240px",
  display: "flex",
  flexDirection: "column",
  gap: "0.5rem",
  alignSelf: "flex-start",
  maxHeight: "260px",
  overflow: "auto",
  background: "linear-gradient(160deg, #0b1224, #111c3d)",
  borderRadius: "14px",
  padding: "0.6rem 0.6rem 0.75rem",
  boxShadow: "inset 0 0 18px rgba(0,0,0,0.38), 0 14px 24px rgba(11,17,34,0.65)",
  border: "1px solid rgba(59,130,246,0.24)",
};

export const miniBinderGridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fill, minmax(44px, 1fr))",
  gap: "3px",
  maxHeight: "210px",
  overflow: "auto",
  alignItems: "start",
  justifyItems: "center",
};

export const miniBinderCardStyle = {
  width: "100%",
  aspectRatio: "2 / 3",
  minHeight: "52px",
  maxHeight: "86px",
  position: "relative",
  borderRadius: "14px",
  background: "linear-gradient(155deg, #11172d, #1f2c45)",
  boxShadow: "0 10px 18px rgba(5,10,25,0.6)",
  border: "2px solid rgba(205,215,255,0.25)",
};

export const miniBinderCardInnerStyle = {
  position: "absolute",
  inset: "4px",
  borderRadius: "10px",
  background: "linear-gradient(145deg, #0b1224, #131c35)",
  boxShadow: "inset 0 0 10px rgba(0,0,0,0.65)",
};

export const buttonClassStyles = `
  .shiny-btn {
    position: relative;
    overflow: hidden;
  }
  .shiny-btn::after {
    content: "";
    position: absolute;
    top: -50%;
    left: -50%;
    width: 200%;
    height: 200%;
    background: linear-gradient(
      to bottom right,
      rgba(255,255,255,0) 0%,
      rgba(255,255,255,0.2) 40%,
      rgba(255,255,255,0) 100%
    );
    transform: rotate(45deg);
    transition: transform 0.6s;
    pointer-events: none;
  }
  .shiny-btn:hover::after {
    transform: rotate(45deg) translate(20%, 20%);
  }
  
  /* Scrollbar custom */
  ::-webkit-scrollbar {
    width: 10px;
    height: 10px;
  }
  ::-webkit-scrollbar-track {
    background: rgba(0,0,0,0.05);
    border-radius: 6px;
  }
  ::-webkit-scrollbar-thumb {
    background: rgba(180, 190, 210, 0.8);
    border-radius: 6px;
    border: 2px solid rgba(0,0,0,0.05); /* padding around thumb */
    background-clip: padding-box;
  }
  ::-webkit-scrollbar-thumb:hover {
    background: rgba(150, 160, 190, 1);
    border: 2px solid rgba(0,0,0,0.05);
    background-clip: padding-box;
  }
`;
