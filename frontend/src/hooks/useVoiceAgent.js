import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
    cancelAssistantAction,
    confirmAssistantAction,
    sendAssistantMessage,
} from "../services/api";
import { useToast } from "../components/ToastContext";

const WAKE_REGEX =
    /\b(?:hey|ok|okay|hi|hello)?\s*(?:vouchi|vouchy|vouchie|vauchi|vouch\s*e|vouchr|voucher|bauchi|bouchi)\b[,.:!?]?\s*(.*)/i;

const getSpeechRecognitionCtor = () => {
    if (typeof window === "undefined") return null;
    return window.SpeechRecognition || window.webkitSpeechRecognition || null;
};

const playChime = (type = "wake") => {
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        const now = ctx.currentTime;

        if (type === "wake") {
            osc.frequency.setValueAtTime(523.25, now);
            osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.14);
        } else {
            osc.frequency.setValueAtTime(440, now);
            osc.frequency.exponentialRampToValueAtTime(349.23, now + 0.12);
        }

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.08, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.2);
        setTimeout(() => ctx.close().catch(() => { }), 300);
    } catch {
        // Ignore audio context errors when autoplay is blocked
    }
};

const pickBestVoice = (lang) => {
    if (typeof window === "undefined" || !window.speechSynthesis) return null;
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return null;

    if (lang === "hi-IN") {
        return (
            voices.find((v) => v.lang.toLowerCase() === "hi-in") ||
            voices.find((v) => v.lang.toLowerCase().startsWith("hi")) ||
            voices.find((v) => v.lang.toLowerCase() === "en-in") ||
            voices[0]
        );
    }

    return (
        voices.find((v) => v.lang.toLowerCase() === "en-in") ||
        voices.find((v) => v.lang.toLowerCase().startsWith("en-") && /google|female|samantha|aria/i.test(v.name)) ||
        voices.find((v) => v.lang.toLowerCase().startsWith("en")) ||
        voices[0]
    );
};

export function useVoiceAgent() {
    const navigate = useNavigate();
    const location = useLocation();
    const toast = useToast();

    const speechSupported = Boolean(getSpeechRecognitionCtor());

    const [isOpen, setIsOpen] = useState(false);
    // idle | wake_armed | listening | thinking | speaking | error
    const [status, setStatus] = useState("idle");
    const [lang, setLang] = useState("en-IN");
    const [muted, setMuted] = useState(false);
    const [wakeWordEnabled, setWakeWordEnabled] = useState(false);
    const [liveTranscript, setLiveTranscript] = useState("");
    const [messages, setMessages] = useState([
        {
            id: "welcome",
            role: "assistant",
            text: "Hi, I'm Vouchi. Click the orb or enable wake word and say \"Hey Vouchi\" to navigate, manage customers, products, or send invoices.",
            timestamp: Date.now(),
        },
    ]);
    const [pendingConfirmation, setPendingConfirmation] = useState(null);
    const [errorMessage, setErrorMessage] = useState("");

    const recognitionRef = useRef(null);
    const modeRef = useRef("none"); // "none" | "wake" | "command"
    const wakeEnabledRef = useRef(false);
    const mutedRef = useRef(false);
    const langRef = useRef("en-IN");
    const locationRef = useRef(location.pathname);
    const messagesRef = useRef(messages);
    const commandBufferRef = useRef("");
    const silenceTimerRef = useRef(null);
    const mountedRef = useRef(true);
    const busyRef = useRef(false);

    useEffect(() => {
        wakeEnabledRef.current = wakeWordEnabled;
    }, [wakeWordEnabled]);

    useEffect(() => {
        mutedRef.current = muted;
    }, [muted]);

    useEffect(() => {
        langRef.current = lang;
    }, [lang]);

    useEffect(() => {
        locationRef.current = location.pathname;
    }, [location.pathname]);

    useEffect(() => {
        messagesRef.current = messages;
    }, [messages]);

    const clearSilenceTimer = useCallback(() => {
        if (silenceTimerRef.current) {
            clearTimeout(silenceTimerRef.current);
            silenceTimerRef.current = null;
        }
    }, []);

    const stopRecognition = useCallback(() => {
        clearSilenceTimer();
        modeRef.current = "none";
        const rec = recognitionRef.current;
        recognitionRef.current = null;
        if (rec) {
            try {
                rec.onresult = null;
                rec.onerror = null;
                rec.onend = null;
                rec.abort();
            } catch {
                // Safe ignore
            }
        }
    }, [clearSilenceTimer]);

    const stopSpeaking = useCallback(() => {
        if (typeof window !== "undefined" && window.speechSynthesis) {
            try {
                window.speechSynthesis.cancel();
            } catch {
                // Safe ignore
            }
        }
    }, []);

    const startWakeListenerRef = useRef(() => { });
    const startCommandListenerRef = useRef(() => { });
    const sendMessageRef = useRef(async () => { });

    const applyClientActions = useCallback(
        (actions = []) => {
            if (!Array.isArray(actions)) return;
            for (const action of actions) {
                if (action.type === "NAVIGATE" && action.path) {
                    navigate(action.path);
                } else if (action.type === "REFRESH" && action.entity) {
                    window.dispatchEvent(
                        new CustomEvent("vouchr:data-changed", {
                            detail: { entity: action.entity },
                        })
                    );
                } else if (action.type === "TOAST") {
                    const fn = toast[action.variant] || toast.info;
                    fn(action.message, action.title || "Vouchi");
                } else if (action.type === "COPY_TEXT" && action.text) {
                    navigator.clipboard
                        ?.writeText(action.text)
                        .then(() => {
                            toast.success(action.label || "Copied to clipboard.", "Vouchi");
                        })
                        .catch(() => { });
                }
            }
        },
        [navigate, toast]
    );

    const speakText = useCallback(
        (text) => {
            if (
                mutedRef.current ||
                !text ||
                typeof window === "undefined" ||
                !window.speechSynthesis
            ) {
                if (mountedRef.current) {
                    if (wakeEnabledRef.current) {
                        setStatus("wake_armed");
                        setTimeout(() => startWakeListenerRef.current(), 250);
                    } else {
                        setStatus("idle");
                    }
                }
                return;
            }

            stopRecognition();
            stopSpeaking();

            const cleanText = String(text).replace(/[*_`#]+/g, "").trim();
            const utterance = new SpeechSynthesisUtterance(cleanText);
            utterance.lang = langRef.current;
            utterance.rate = 1.03;
            utterance.pitch = 1.02;

            const voice = pickBestVoice(langRef.current);
            if (voice) utterance.voice = voice;

            setStatus("speaking");

            utterance.onend = () => {
                if (!mountedRef.current) return;
                if (wakeEnabledRef.current) {
                    setStatus("wake_armed");
                    setTimeout(() => startWakeListenerRef.current(), 250);
                } else {
                    setStatus("idle");
                }
            };

            utterance.onerror = () => {
                if (!mountedRef.current) return;
                if (wakeEnabledRef.current) {
                    setStatus("wake_armed");
                    setTimeout(() => startWakeListenerRef.current(), 250);
                } else {
                    setStatus("idle");
                }
            };

            try {
                window.speechSynthesis.speak(utterance);
            } catch {
                setStatus(wakeEnabledRef.current ? "wake_armed" : "idle");
            }
        },
        [stopRecognition, stopSpeaking]
    );

    const appendMessage = useCallback((role, text) => {
        const msg = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            role,
            text,
            timestamp: Date.now(),
        };
        setMessages((prev) => [...prev.slice(-29), msg]);
        return msg;
    }, []);

    const sendMessage = useCallback(
        async (rawText) => {
            const text = String(rawText || "").trim();
            if (!text || busyRef.current) return;

            stopRecognition();
            stopSpeaking();
            busyRef.current = true;
            setErrorMessage("");
            setLiveTranscript("");
            setIsOpen(true);
            setStatus("thinking");

            const history = messagesRef.current
                .filter((m) => m.id !== "welcome")
                .slice(-10)
                .map((m) => ({ role: m.role, text: m.text }));

            appendMessage("user", text);

            try {
                const res = await sendAssistantMessage({
                    message: text,
                    history,
                    currentPath: locationRef.current,
                });

                const reply = res?.data?.reply || "Done.";
                const actions = res?.data?.clientActions || [];
                const pending = res?.data?.pendingConfirmation || null;

                appendMessage("assistant", reply);
                setPendingConfirmation(pending);
                applyClientActions(actions);
                busyRef.current = false;
                speakText(reply);
            } catch (err) {
                const msg = err.message || "Vouchi could not reach the server.";
                setErrorMessage(msg);
                appendMessage("assistant", msg);
                busyRef.current = false;
                setStatus("error");
                setTimeout(() => {
                    if (!mountedRef.current) return;
                    if (wakeEnabledRef.current) {
                        setStatus("wake_armed");
                        startWakeListenerRef.current();
                    } else {
                        setStatus("idle");
                    }
                }, 2600);
            }
        },
        [appendMessage, applyClientActions, speakText, stopRecognition, stopSpeaking]
    );

    useEffect(() => {
        sendMessageRef.current = sendMessage;
    }, [sendMessage]);

    const handleConfirmAction = useCallback(async () => {
        if (!pendingConfirmation?.id || busyRef.current) return;
        busyRef.current = true;
        setStatus("thinking");
        try {
            const res = await confirmAssistantAction(pendingConfirmation.id);
            const reply = res?.data?.reply || "Confirmed.";
            setPendingConfirmation(null);
            appendMessage("assistant", reply);
            applyClientActions(res?.data?.clientActions || []);
            busyRef.current = false;
            speakText(reply);
        } catch (err) {
            const msg = err.message || "Failed to confirm action.";
            setPendingConfirmation(null);
            appendMessage("assistant", msg);
            busyRef.current = false;
            setStatus("error");
        }
    }, [appendMessage, applyClientActions, pendingConfirmation, speakText]);

    const handleCancelAction = useCallback(async () => {
        if (!pendingConfirmation?.id || busyRef.current) return;
        busyRef.current = true;
        try {
            const res = await cancelAssistantAction(pendingConfirmation.id);
            const reply = res?.data?.reply || "Cancelled.";
            setPendingConfirmation(null);
            appendMessage("assistant", reply);
            busyRef.current = false;
            speakText(reply);
        } catch {
            setPendingConfirmation(null);
            busyRef.current = false;
            setStatus(wakeEnabledRef.current ? "wake_armed" : "idle");
        }
    }, [appendMessage, pendingConfirmation, speakText]);

    const startCommandListener = useCallback(() => {
        const Ctor = getSpeechRecognitionCtor();
        if (!Ctor) {
            setErrorMessage("Voice recognition requires Chrome or Edge. You can still type below.");
            setStatus("error");
            return;
        }

        stopRecognition();
        stopSpeaking();
        setErrorMessage("");
        setLiveTranscript("");
        commandBufferRef.current = "";
        setIsOpen(true);

        const rec = new Ctor();
        rec.lang = langRef.current;
        rec.continuous = true;
        rec.interimResults = true;
        rec.maxAlternatives = 1;

        modeRef.current = "command";
        recognitionRef.current = rec;
        setStatus("listening");

        rec.onresult = (event) => {
            if (modeRef.current !== "command") return;
            let finalPart = "";
            let interimPart = "";

            for (let i = 0; i < event.results.length; i++) {
                const res = event.results[i];
                const transcript = res[0]?.transcript || "";
                if (res.isFinal) {
                    finalPart += transcript + " ";
                } else {
                    interimPart += transcript;
                }
            }

            const combined = `${finalPart}${interimPart}`.trim();
            commandBufferRef.current = combined;
            setLiveTranscript(combined);

            clearSilenceTimer();
            const delay = finalPart.trim() ? 1000 : 1800;
            silenceTimerRef.current = setTimeout(() => {
                const toSend = commandBufferRef.current.trim();
                if (toSend) {
                    sendMessageRef.current(toSend);
                } else {
                    stopRecognition();
                    if (wakeEnabledRef.current) {
                        setStatus("wake_armed");
                        startWakeListenerRef.current();
                    } else {
                        setStatus("idle");
                    }
                }
            }, delay);
        };

        rec.onerror = (event) => {
            if (event.error === "aborted" || event.error === "no-speech") return;
            if (event.error === "not-allowed") {
                setErrorMessage("Microphone permission denied. Please allow mic access in your browser.");
                setWakeWordEnabled(false);
            } else {
                setErrorMessage(`Voice error: ${event.error}`);
            }
            stopRecognition();
            setStatus("error");
        };

        rec.onend = () => {
            if (modeRef.current !== "command") return;
            const pendingText = commandBufferRef.current.trim();
            if (pendingText && !busyRef.current) {
                sendMessageRef.current(pendingText);
                return;
            }
            modeRef.current = "none";
            if (wakeEnabledRef.current && !busyRef.current) {
                setStatus("wake_armed");
                setTimeout(() => startWakeListenerRef.current(), 250);
            } else if (!busyRef.current) {
                setStatus("idle");
            }
        };

        try {
            rec.start();
        } catch {
            setStatus("idle");
        }
    }, [clearSilenceTimer, stopRecognition, stopSpeaking]);

    const startWakeListener = useCallback(() => {
        const Ctor = getSpeechRecognitionCtor();
        if (!Ctor || !wakeEnabledRef.current || busyRef.current) return;
        if (modeRef.current === "command" || modeRef.current === "wake") return;

        const rec = new Ctor();
        rec.lang = langRef.current;
        rec.continuous = true;
        rec.interimResults = true;
        rec.maxAlternatives = 1;

        modeRef.current = "wake";
        recognitionRef.current = rec;
        setStatus("wake_armed");

        rec.onresult = (event) => {
            if (modeRef.current !== "wake") return;
            let text = "";
            for (let i = event.resultIndex; i < event.results.length; i++) {
                text += event.results[i][0]?.transcript || "";
            }

            const match = text.match(WAKE_REGEX);
            if (match) {
                const remainder = (match[1] || "").trim();
                stopRecognition();
                playChime("wake");
                setIsOpen(true);

                if (remainder.length > 3) {
                    setLiveTranscript(remainder);
                    sendMessageRef.current(remainder);
                } else {
                    startCommandListenerRef.current();
                }
            }
        };

        rec.onerror = (event) => {
            if (event.error === "not-allowed") {
                setWakeWordEnabled(false);
                setErrorMessage("Microphone permission denied. Wake word turned off.");
                stopRecognition();
                setStatus("error");
            }
        };

        rec.onend = () => {
            if (modeRef.current === "wake") {
                modeRef.current = "none";
                recognitionRef.current = null;
                if (wakeEnabledRef.current && mountedRef.current && !busyRef.current) {
                    setTimeout(() => startWakeListenerRef.current(), 350);
                }
            }
        };

        try {
            rec.start();
        } catch {
            modeRef.current = "none";
        }
    }, [stopRecognition]);

    useEffect(() => {
        startWakeListenerRef.current = startWakeListener;
    }, [startWakeListener]);

    useEffect(() => {
        startCommandListenerRef.current = startCommandListener;
    }, [startCommandListener]);

    useEffect(() => {
        mountedRef.current = true;
        return () => {
            mountedRef.current = false;
            stopRecognition();
            stopSpeaking();
        };
    }, [stopRecognition, stopSpeaking]);

    const toggleWakeWord = useCallback(() => {
        if (!speechSupported) {
            toast.warning("Wake word requires Chrome or Edge.", "Not supported");
            return;
        }
        setWakeWordEnabled((prev) => {
            const next = !prev;
            wakeEnabledRef.current = next;
            if (next) {
                playChime("wake");
                toast.info('Say "Hey Vouchi" anytime to activate.', "Wake word ON");
                if (modeRef.current !== "command" && !busyRef.current) {
                    startWakeListenerRef.current();
                }
            } else {
                playChime("sleep");
                if (modeRef.current === "wake") {
                    stopRecognition();
                    setStatus("idle");
                }
                toast.info("Wake word listening paused.", "Wake word OFF");
            }
            return next;
        });
    }, [speechSupported, stopRecognition, toast]);

    const handleOrbClick = useCallback(() => {
        setIsOpen(true);

        if (status === "speaking") {
            stopSpeaking();
            startCommandListener();
            return;
        }

        if (status === "listening") {
            const pending = commandBufferRef.current.trim();
            if (pending) {
                sendMessage(pending);
            } else {
                stopRecognition();
                if (wakeWordEnabled) {
                    setStatus("wake_armed");
                    startWakeListener();
                } else {
                    setStatus("idle");
                }
            }
            return;
        }

        if (speechSupported) {
            playChime("wake");
            startCommandListener();
        }
    }, [
        sendMessage,
        speechSupported,
        startCommandListener,
        startWakeListener,
        status,
        stopRecognition,
        stopSpeaking,
        wakeWordEnabled,
    ]);

    const closePanel = useCallback(() => {
        setIsOpen(false);
        if (status === "listening") {
            stopRecognition();
            if (wakeWordEnabled) {
                setStatus("wake_armed");
                startWakeListener();
            } else {
                setStatus("idle");
            }
        }
    }, [startWakeListener, status, stopRecognition, wakeWordEnabled]);

    const clearChat = useCallback(() => {
        setMessages([
            {
                id: "welcome",
                role: "assistant",
                text: "Cleared! What can I help you with in Vouchr?",
                timestamp: Date.now(),
            },
        ]);
        setPendingConfirmation(null);
        setLiveTranscript("");
        setErrorMessage("");
    }, []);

    return {
        isOpen,
        setIsOpen,
        closePanel,
        status,
        lang,
        setLang,
        muted,
        setMuted: (val) => {
            setMuted((prev) => {
                const next = typeof val === "function" ? val(prev) : val;
                if (next) stopSpeaking();
                return next;
            });
        },
        wakeWordEnabled,
        toggleWakeWord,
        liveTranscript,
        messages,
        pendingConfirmation,
        errorMessage,
        speechSupported,
        handleOrbClick,
        sendMessage,
        handleConfirmAction,
        handleCancelAction,
        clearChat,
        startCommandListener,
    };
}