import { useState, useEffect, useRef, useCallback } from 'react';
import { createModel } from "vosk-browser";

// Singleton cache for the model promise
let globalModelPromise = null;

export const useVoskBrowser = () => {
    const [text, setText] = useState('');
    const [isLoaded, setIsLoaded] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const [error, setError] = useState(null);

    const modelRef = useRef(null);
    const recognizerRef = useRef(null);
    const audioContextRef = useRef(null);
    const mediaStreamRef = useRef(null);
    const processorRef = useRef(null);
    const sourceRef = useRef(null);

    useEffect(() => {
        const loadModel = async () => {
            try {
                if (!globalModelPromise) {
                    console.log("Loading Vosk Model (Singleton)...");

                    // Use absolute URLs for robustness in both Dev (http) and Prod (file)
                    const modelUrl = new URL('model-es.tar.gz', window.location.href).href;
                    const workerUrl = new URL('vosk/vosk.js', window.location.href).href;

                    console.log("Vosk Paths (Absolute):", { modelUrl, workerUrl });

                    globalModelPromise = createModel(modelUrl, {
                        logLevel: 0,
                        workerUrl: workerUrl
                    });
                } else {
                    console.log("Using cached Vosk Model...");
                }

                const model = await globalModelPromise;
                modelRef.current = model;

                // Creamos el reconocedor con sampleRate 16000
                const recognizer = new model.KaldiRecognizer(16000);

                // Diccionario de correcciones fonéticas para Derecho Civil Chileno
                // Basado en Munoz_2020.pdf
                const COMMON_ERRORS = {
                    // --- Errores de separación de palabras ---
                    "percibi ble": "percibible",
                    "irretro activ": "irretroactiv",
                    "inamo vili": "inamovili",
                    "responsa bilidad": "responsabilidad",
                    "fidei comiso": "fideicomiso",
                    "usu fructo": "usufructo",
                    "usu capio": "usucapio",
                    "sub inscrip": "subinscrip",
                    "reivindica toria": "reivindicatoria",
                    "co propiedad": "copropiedad",
                    "anti cresis": "anticresis",

                    // --- Términos Latinos (Los que más fallan) ---
                    "a contrario censo": "a contrario sensu", // [cite: 4300]
                    "a contrario sensu": "a contrario sensu",
                    "ipso yure": "ipso iure", // [cite: 5790]
                    "ipso facto": "ipso facto", // [cite: 5784]
                    "intuitu personae": "intuitu personae", // [cite: 5767]
                    "intuitu persone": "intuitu personae",
                    "res perit creditori": "res perit creditori", // [cite: 6409]
                    "res perit debitori": "res perit debitori", // [cite: 6411]
                    "non bis in idem": "non bis in idem",
                    "erga omnes": "erga omnes", // [cite: 5422]
                    "animus novandi": "animus novandi", // [cite: 4502]
                    "animus domini": "animus domini",
                    "corpus": "corpus", // [cite: 4977]
                    "habeas corpus": "habeas corpus",

                    // --- Conceptos Jurídicos Complejos ---
                    "ab intestato": "abintestato", // [cite: 6537]
                    "avin testato": "abintestato",
                    "nuda propiedad": "nuda propiedad", // [cite: 6069]
                    "muda propiedad": "nuda propiedad",
                    "legitima rigorosa": "legítima rigorosa", // [cite: 5847]
                    "cuarta de mejoras": "cuarta de mejoras", // [cite: 5069]
                    "accion pauliana": "acción pauliana", // [cite: 4348]
                    "accion oblicua": "acción oblicua", // [cite: 4343]
                    "beneficio de excusión": "beneficio de excusión", // [cite: 4614]
                    "beneficio de excusa": "beneficio de excusión",
                    "estipulacion a favor de otro": "estipulación a favor de otro", // [cite: 5466]
                    "purga de la mora": "purga de la mora", // [cite: 5995]
                    "acreedor valista": "acreedor valista", // [cite: 5066]
                    "balista": "valista",
                    "título traslaticio": "título traslaticio", // [cite: 6586]
                    "título translaticio": "título traslaticio",

                    // --- Correcciones Generales ---
                    "codigo civil": "Código Civil",
                    "articulo": "artículo",
                    "inciso": "inciso"
                };

                const correctTranscript = (rawText) => {
                    let corrected = rawText;
                    Object.keys(COMMON_ERRORS).forEach(error => {
                        const regex = new RegExp(error, 'gi');
                        corrected = corrected.replace(regex, COMMON_ERRORS[error]);
                    });
                    return corrected;
                };

                // ... inside hook ...

                // Configurar listeners de eventos
                recognizer.on("result", (message) => {
                    if (message.result && message.result.text) {
                        const finalChunk = correctTranscript(message.result.text);
                        setText(prev => {
                            const newText = prev ? prev + " " + finalChunk : finalChunk;
                            return newText;
                        });
                    }
                });

                recognizer.on("partialresult", (message) => {
                    // Opcional: manejar resultados parciales
                });

                recognizerRef.current = recognizer;
                setIsLoaded(true);
                console.log("✅ Model loaded");

            } catch (err) {
                console.error("❌ Model failed", err);
                setError(err);
                // Si falla, limpiar la promesa global para permitir reintento
                globalModelPromise = null;
            }
        };

        loadModel();

        return () => {
            // Cleanup al desmontar el componente

            // 1. Liberar el reconocedor (importante para evitar fugas de memoria en el worker)
            if (recognizerRef.current) {
                recognizerRef.current.remove();
                recognizerRef.current = null;
            }

            // 2. Detener y limpiar recursos de audio si quedaron activos
            if (mediaStreamRef.current) {
                mediaStreamRef.current.getTracks().forEach(track => track.stop());
                mediaStreamRef.current = null;
            }
            if (processorRef.current) {
                processorRef.current.disconnect();
                processorRef.current = null;
            }
            if (sourceRef.current) {
                sourceRef.current.disconnect();
                sourceRef.current = null;
            }
            if (audioContextRef.current) {
                // Suspender/Cerrar contexto es buena práctica
                audioContextRef.current.close().catch(console.error);
                audioContextRef.current = null;
            }
        };
    }, []);

    const start = useCallback(async () => {
        if (!isLoaded || !modelRef.current) {
            console.warn("Vosk model not loaded yet.");
            return;
        }

        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true,
                    channelCount: 1,
                    sampleRate: 16000
                },
                video: false
            });

            mediaStreamRef.current = stream;

            // Handle microphone disconnection or stop
            stream.getAudioTracks()[0].onended = () => {
                stop();
            };

            const audioContext = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 16000 });
            audioContextRef.current = audioContext;

            // Ensure context is running (sometimes it starts suspended)
            if (audioContext.state === 'suspended') {
                await audioContext.resume();
            }

            const source = audioContext.createMediaStreamSource(stream);
            sourceRef.current = source;

            // Buffer size 4096 como solicitado
            const processor = audioContext.createScriptProcessor(4096, 1, 1);
            processorRef.current = processor;

            processor.onaudioprocess = (event) => {
                if (!recognizerRef.current) return;

                // const inputData = event.inputBuffer.getChannelData(0);

                // Enviamos el audio al reconocedor
                // acceptWaveform viaja al worker
                try {
                    // Importante: vosk-browser espera que el audioContext tenga el mismo sampleRate
                    // o manejar el envio del buffer apropiadamente.
                    recognizerRef.current.acceptWaveform(event.inputBuffer);
                } catch (e) {
                    console.error("Error recognizing audio:", e);
                }
            };

            source.connect(processor);
            // Conectar a destination es necesario en algunos navegadores para que dispare el evento,
            // pero no copiamos el input al output buffer, así que debería ser silencioso.
            processor.connect(audioContext.destination);

            setIsListening(true);
            setError(null); // Clear previous errors on success
            console.log("🎤 Listening started");

        } catch (err) {
            console.error("Error starting microphone:", err);
            let msg = "Error al acceder al micrófono.";
            if (err.name === "NotAllowedError") {
                msg = "Permiso de micrófono denegado.";
            } else if (err.name === "NotFoundError") {
                msg = "No se detectó ningún micrófono.";
            }
            setError(msg);
        }
    }, [isLoaded]);

    const stop = useCallback(() => {
        console.log("🛑 Stopping listening...");
        setIsListening(false);

        // Detener tracks del micrófono para apagar la "luz roja"
        if (mediaStreamRef.current) {
            mediaStreamRef.current.getTracks().forEach(track => {
                track.stop();
            });
            mediaStreamRef.current = null;
        }

        // Desconectar nodos de audio
        if (processorRef.current) {
            processorRef.current.disconnect();
            processorRef.current = null;
        }

        if (sourceRef.current) {
            sourceRef.current.disconnect();
            sourceRef.current = null;
        }

        if (audioContextRef.current) {
            audioContextRef.current.close();
            audioContextRef.current = null;
        }
    }, []);

    const reset = useCallback(() => {
        setText("");
    }, []);

    return { text, isLoaded, isListening, start, stop, reset, error };
};
