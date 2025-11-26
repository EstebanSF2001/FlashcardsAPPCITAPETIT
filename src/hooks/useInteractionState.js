import { useCallback, useMemo, useReducer } from "react";

const createInitialInteractionState = () => ({
  writtenAnswer: "",
  showOfficialBack: false,
  showCloze: false,
  clozeInputs: [],
  clozeChecked: false,
  showHint: false,
  initialsAnswer: "",
  choiceOptions: [],
  choiceSelectedId: null,
  choiceAnswered: false,
  reorderChunks: [],
  reorderAnswer: [],
  reorderUserOrder: [],
  reorderChecked: false,
  answerMood: "neutral",
  hasGradedCurrent: false,
  autoScore: null,
  autoScoreDetail: null,
  autoRecommendation: null,
  listWrittenAnswer: "",
  shuffledListItems: [],
  listSlotsInputs: [],
  listSlotsChecked: false,
  mixedOptions: [],
  mixedSelected: new Set(),
  mixedChecked: false,
  listFeedback: null,
});

function interactionReducer(state, action) {
  switch (action.type) {
    case "set": {
      const nextValue =
        typeof action.value === "function"
          ? action.value(state[action.key])
          : action.value;
      return { ...state, [action.key]: nextValue };
    }
    case "merge": {
      const payload = action.payload || {};
      const resolved = Object.entries(payload).reduce((acc, [key, value]) => {
        acc[key] = typeof value === "function" ? value(state[key]) : value;
        return acc;
      }, {});
      return { ...state, ...resolved };
    }
    case "reset":
      return createInitialInteractionState();
    default:
      return state;
  }
}

export default function useInteractionState() {
  const [state, dispatch] = useReducer(
    interactionReducer,
    undefined,
    createInitialInteractionState
  );

  const updateInteraction = useCallback(
    (payload) => dispatch({ type: "merge", payload }),
    []
  );

  const resetInteraction = useCallback(
    () => dispatch({ type: "reset" }),
    []
  );

  const setters = useMemo(
    () => ({
      setWrittenAnswer: (value) =>
        dispatch({ type: "set", key: "writtenAnswer", value }),
      setShowOfficialBack: (value) =>
        dispatch({ type: "set", key: "showOfficialBack", value }),
      setShowCloze: (value) =>
        dispatch({ type: "set", key: "showCloze", value }),
      setClozeInputs: (value) =>
        dispatch({ type: "set", key: "clozeInputs", value }),
      setClozeChecked: (value) =>
        dispatch({ type: "set", key: "clozeChecked", value }),
      setShowHint: (value) =>
        dispatch({ type: "set", key: "showHint", value }),
      setInitialsAnswer: (value) =>
        dispatch({ type: "set", key: "initialsAnswer", value }),
      setChoiceOptions: (value) =>
        dispatch({ type: "set", key: "choiceOptions", value }),
      setChoiceSelectedId: (value) =>
        dispatch({ type: "set", key: "choiceSelectedId", value }),
      setChoiceAnswered: (value) =>
        dispatch({ type: "set", key: "choiceAnswered", value }),
      setReorderChunks: (value) =>
        dispatch({ type: "set", key: "reorderChunks", value }),
      setReorderAnswer: (value) =>
        dispatch({ type: "set", key: "reorderAnswer", value }),
      setReorderUserOrder: (value) =>
        dispatch({ type: "set", key: "reorderUserOrder", value }),
      setReorderChecked: (value) =>
        dispatch({ type: "set", key: "reorderChecked", value }),
      setAnswerMood: (value) =>
        dispatch({ type: "set", key: "answerMood", value }),
      setHasGradedCurrent: (value) =>
        dispatch({ type: "set", key: "hasGradedCurrent", value }),
      setAutoScore: (value) =>
        dispatch({ type: "set", key: "autoScore", value }),
      setAutoScoreDetail: (value) =>
        dispatch({ type: "set", key: "autoScoreDetail", value }),
      setAutoRecommendation: (value) =>
        dispatch({ type: "set", key: "autoRecommendation", value }),
      setListWrittenAnswer: (value) =>
        dispatch({ type: "set", key: "listWrittenAnswer", value }),
      setShuffledListItems: (value) =>
        dispatch({ type: "set", key: "shuffledListItems", value }),
      setListSlotsInputs: (value) =>
        dispatch({ type: "set", key: "listSlotsInputs", value }),
      setListSlotsChecked: (value) =>
        dispatch({ type: "set", key: "listSlotsChecked", value }),
      setMixedOptions: (value) =>
        dispatch({ type: "set", key: "mixedOptions", value }),
      setMixedSelected: (value) =>
        dispatch({ type: "set", key: "mixedSelected", value }),
      setMixedChecked: (value) =>
        dispatch({ type: "set", key: "mixedChecked", value }),
      setListFeedback: (value) =>
        dispatch({ type: "set", key: "listFeedback", value }),
    }),
    []
  );

  return { ...state, ...setters, updateInteraction, resetInteraction };
}
