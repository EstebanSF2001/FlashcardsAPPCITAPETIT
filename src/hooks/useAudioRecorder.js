import { useState, useRef, useCallback } from "react";

export function useAudioRecorder() {
    const [isRecording, setIsRecording] = useState(false);
    const [mediaRecorder, setMediaRecorder] = useState(null);
    const [pendingAudioBlob, setPendingAudioBlob] = useState(null);
    const [pendingAudioFile, setPendingAudioFile] = useState(null);
    const [previewAudioUrl, setPreviewAudioUrl] = useState(null);
    const recorderChunksRef = useRef([]);

    const stopRecording = useCallback(() => {
        try {
            if (mediaRecorder) {
                mediaRecorder.stop();
                mediaRecorder.stream?.getTracks?.().forEach((t) => t.stop());
            }
        } catch (err) {
            console.error("Error stopping recording:", err);
        }
        setMediaRecorder(null);
        setIsRecording(false);
    }, [mediaRecorder]);

    const toggleRecording = useCallback(async () => {
        if (isRecording) {
            stopRecording();
            return;
        }

        if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
            console.error("MediaDevices not available.");
            return;
        }

        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const recorder = new MediaRecorder(stream);
            recorderChunksRef.current = [];

            recorder.ondataavailable = (e) => {
                if (e?.data && e.data.size > 0) {
                    recorderChunksRef.current.push(e.data);
                }
            };

            recorder.onstop = () => {
                const blob = new Blob(recorderChunksRef.current, { type: "audio/webm" });
                setPendingAudioBlob(blob);
                const url = URL.createObjectURL(blob);
                setPreviewAudioUrl((prev) => {
                    if (prev) URL.revokeObjectURL(prev);
                    return url;
                });
            };

            recorder.start();
            setMediaRecorder(recorder);
            setIsRecording(true);
        } catch (err) {
            console.error("Error starting recording:", err);
            setIsRecording(false);
            setMediaRecorder(null);
        }
    }, [isRecording, stopRecording]);

    const handleSelectAudioFile = useCallback((event) => {
        const file = event?.target?.files?.[0];
        if (!file) {
            setPendingAudioFile(null);
            return;
        }
        setPendingAudioFile(file);
        setPendingAudioBlob(null);
        // Generate preview? Usually just name logic or URL.create if user wants playback.
        // App.jsx didn't preview file inputs, only recorded blobs.
    }, []);

    const resetAudioState = useCallback(() => {
        stopRecording();
        if (previewAudioUrl) {
            URL.revokeObjectURL(previewAudioUrl);
        }
        setPreviewAudioUrl(null);
        setPendingAudioBlob(null);
        setPendingAudioFile(null);
        recorderChunksRef.current = [];
    }, [stopRecording, previewAudioUrl]);

    return {
        isRecording,
        pendingAudioBlob,
        pendingAudioFile,
        previewAudioUrl,
        toggleRecording,
        stopRecording,
        handleSelectAudioFile,
        resetAudioState
    };
}
