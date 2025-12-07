import { useState, useCallback } from "react";

const PROCESS_DEF_KEY = "flashcards-processes";
const PROCESS_PROGRESS_KEY = "flashcards-process-progress";

export function useProcessManager() {
    // 1. Process Definitions
    const [processes, setProcesses] = useState(() => {
        if (typeof window === "undefined") return [];
        try {
            const raw = window.localStorage.getItem(PROCESS_DEF_KEY);
            return raw ? JSON.parse(raw) : [];
        } catch (e) {
            console.error("Error loading processes:", e);
            return [];
        }
    });

    const saveProcesses = (newProcesses) => {
        setProcesses(newProcesses);
        if (typeof window !== "undefined") {
            window.localStorage.setItem(PROCESS_DEF_KEY, JSON.stringify(newProcesses));
        }
    };

    // 2. Process Progress (Unlocked/Completed Nodes)
    const [processProgress, setProcessProgress] = useState(() => {
        if (typeof window === "undefined") return {};
        try {
            const raw = window.localStorage.getItem(PROCESS_PROGRESS_KEY);
            return raw ? JSON.parse(raw) : {};
        } catch (e) {
            console.error("Error loading process progress:", e);
            return {};
        }
    });

    const handleSaveProcess = useCallback((proc) => {
        saveProcesses([...processes, proc]);
    }, [processes]);

    const handleDeleteProcess = useCallback((id) => {
        const next = processes.filter(p => p.id !== id);
        saveProcesses(next);
        // Optional: Clean up progress for deleted process?
        // Let's keep it simple and safe.
    }, [processes]);

    const handleProcessComplete = useCallback((processId, nodeId, rating) => {
        if (rating < 3) return; // Only unlock if passed

        setProcessProgress(prev => {
            const currentProgress = prev[processId] || [];
            if (currentProgress.includes(nodeId)) return prev;

            const nextProgress = [...currentProgress, nodeId];
            const next = { ...prev, [processId]: nextProgress };

            if (typeof window !== "undefined") {
                window.localStorage.setItem(PROCESS_PROGRESS_KEY, JSON.stringify(next));
            }
            return next;
        });
    }, []);

    const handleProcessReset = useCallback((processId) => {
        setProcessProgress(prev => {
            const next = { ...prev };
            delete next[processId];
            if (typeof window !== "undefined") {
                window.localStorage.setItem(PROCESS_PROGRESS_KEY, JSON.stringify(next));
            }
            return next;
        });
    }, []);

    return {
        processes,
        processProgress,
        handleSaveProcess,
        handleDeleteProcess,
        handleProcessComplete,
        handleProcessReset
    };
}
