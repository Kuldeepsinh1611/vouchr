import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
    AlertTriangle,
    Mic,
    MicOff,
    Radio,
    Send,
    Trash2,
    Volume2,
    VolumeX,
    X,
} from "lucide-react";
import { useVoiceAgent } from "../hooks/useVoiceAgent";

const STATUS_META = {
    idle: { label: "Ready", dot: "bg-[#9da2b0]", pill: "bg-[#f1f2f6] text-[#525866]" },
    wake_armed: { label: 'Listening for "Vouchi"', dot: "bg-[#129963] animate-pulse", pill: "bg-[#e6f7ef] text-[#0f7d52]" },
    listening: { label: "Listening...", dot: "bg-[#7c6cf0] animate-ping", pill: "bg-[#f1ecff] text-[#5538a8]" },
    thinking: { label: "Thinking...", dot: "bg-[#ea8a2e] animate-pulse", pill: "bg-[#fff1e4] text-[#b45309]" },
    speaking: { label: "Speaking...", dot: "bg-[#0f7d52] animate-pulse", pill: "bg-[#e6f7ef] text-[#0f7d52]" },
    error: { label: "Attention", dot: "bg-[#e11d48]", pill: "bg-[#fdecef] text-[#c81e45]" },
};

const QUICK_PROMPTS = [
    "Business summary",
    "Open invoices",
    "Show customers",
    "Show products",
];

/**
 * Sleek minimal glassmorphic gradient orb (no face) with animated audio rings.
 */
function VouchiOrbCore({ status, size = "lg" }) {
    const isSmall = size === "sm";
    const isListening = status === "listening";
    const isSpeaking = status === "speaking";
    const isThinking = status === "thinking";
    const isWakeArmed = status === "wake_armed";
    const isError = status === "error";

    const auraGradient = isError
        ? "conic-gradient(from 0deg, #fecdd3, #fda4af, #ffe4e6, #f43f5e, #fecdd3)"
        : isListening
            ? "conic-gradient(from 0deg, #c4b5fd, #a5b4fc, #f9a8d4, #67e8f9, #c4b5fd)"
            : isSpeaking
                ? "conic-gradient(from 0deg, #a7f3d0, #c4b5fd, #fed7aa, #99f6e4, #a7f3d0)"
                : "conic-gradient(from 0deg, #ddd6fe, #fbcfe8, #fed7aa, #bae6fd, #ddd6fe)";

    return (
        <div
            className={`relative flex items-center justify-center rounded-full ${isSmall ? "h-8 w-8" : "h-[60px] w-[60px]"
                }`}
        >
            {/* Outer Ambient Sonar Rings (large orb only) */}
            {!isSmall && isWakeArmed && (
                <span className="vouchi-pulse-ring-slow pointer-events-none absolute inset-0 rounded-full border border-[#7c6cf0]/45" />
            )}
            {!isSmall && isListening && (
                <>
                    <span className="vouchi-pulse-ring pointer-events-none absolute inset-0 rounded-full border-2 border-[#7c6cf0]/60" />
                    <span
                        className="vouchi-pulse-ring pointer-events-none absolute inset-0 rounded-full border border-[#ec4899]/40"
                        style={{ animationDelay: "0.7s" }}
                    />
                </>
            )}
            {!isSmall && isSpeaking && (
                <span className="vouchi-pulse-ring pointer-events-none absolute inset-0 rounded-full border-2 border-[#129963]/50" />
            )}

            {/* Outer Frosted Glass Shell */}
            <div
                className={`relative flex h-full w-full items-center justify-center overflow-hidden rounded-full border border-white/90 bg-white/40 backdrop-blur-xl transition-transform duration-300 ${isSmall
                        ? "shadow-sm"
                        : "shadow-[0_14px_34px_-10px_rgba(85,56,168,0.42),0_4px_12px_rgba(20,21,26,0.08),inset_0_1px_1px_rgba(255,255,255,0.95)]"
                    }`}
            >
                {/* Rotating Aurora Gradient Core */}
                <div
                    className={`absolute -inset-2 rounded-full blur-[6px] opacity-90 ${isListening || isThinking || isSpeaking
                            ? "vouchi-aurora-fast"
                            : "vouchi-aurora-spin"
                        }`}
                    style={{ background: auraGradient }}
                />

                {/* Translucent Inner Glass Lens */}
                <div className="absolute inset-[3px] rounded-full bg-gradient-to-br from-white/55 via-white/15 to-[#14151a]/10 backdrop-blur-[2px]" />

                {/* Top Specular Highlight */}
                <div className="pointer-events-none absolute left-2 right-2 top-1 h-[32%] rounded-full bg-gradient-to-b from-white/80 to-transparent blur-[1px]" />

                {/* Minimal Reactive Center Signal (no face) */}
                <div className="relative z-10 flex items-center justify-center">
                    {isSpeaking ? (
                        <div className={`flex items-center ${isSmall ? "gap-[2px]" : "gap-[3px]"}`}>
                            {[0, 0.18, 0.08, 0.28, 0.12].map((delay, idx) => (
                                <span
                                    key={idx}
                                    className={`vouchi-wave-bar rounded-full bg-white shadow-xs ${isSmall ? "h-3 w-[2px]" : "h-5 w-[3px]"
                                        }`}
                                    style={{ animationDelay: `${delay}s` }}
                                />
                            ))}
                        </div>
                    ) : isListening ? (
                        <div className={`flex items-center ${isSmall ? "gap-[2px]" : "gap-[3px]"}`}>
                            {[0.12, 0, 0.22].map((delay, idx) => (
                                <span
                                    key={idx}
                                    className={`vouchi-wave-bar rounded-full bg-white shadow-xs ${isSmall ? "h-3.5 w-[2px]" : "h-6 w-[3.5px]"
                                        }`}
                                    style={{ animationDelay: `${delay}s` }}
                                />
                            ))}
                        </div>
                    ) : isThinking ? (
                        <div className="flex items-center gap-[3px]">
                            {[0, 0.2, 0.4].map((delay, idx) => (
                                <span
                                    key={idx}
                                    className={`vouchi-dot rounded-full bg-white shadow-xs ${isSmall ? "h-1 w-1" : "h-1.5 w-1.5"
                                        }`}
                                    style={{ animationDelay: `${delay}s` }}
                                />
                            ))}
                        </div>
                    ) : (
                        <span
                            className={`rounded-full bg-white/95 shadow-[0_0_12px_rgba(255,255,255,0.9)] ${isSmall ? "h-2.5 w-2.5" : "h-4 w-4"
                                } ${isWakeArmed ? "animate-pulse" : ""}`}
                        />
                    )}
                </div>
            </div>
        </div>
    );
}

export default function VoiceAssistant() {
    const {
        isOpen,
        setIsOpen,
        closePanel,
        status,
        lang,
        setLang,
        muted,
        setMuted,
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
    } = useVoiceAgent();

    const [inputText, setInputText] = useState("");
    const scrollRef = useRef(null);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages, liveTranscript, pendingConfirmation, isOpen]);

    const handleSubmit = (e) => {
        e.preventDefault();
        const trimmed = inputText.trim();
        if (!trimmed) return;
        setInputText("");
        sendMessage(trimmed);
    };

    if (typeof document === "undefined") return null;

    const statusMeta = STATUS_META[status] || STATUS_META.idle;
    const showQuickPrompts = messages.length <= 2 && !pendingConfirmation && status !== "listening";

    return createPortal(
        <div className="no-print pointer-events-none fixed bottom-5 right-5 z-[130] flex flex-col items-end gap-3">
            {/* Expandable Frosted Transcript Panel */}
            {isOpen && (
                <div className="vouchr-shell vouchr-modal-in pointer-events-auto flex h-[470px] max-h-[calc(100vh-7.5rem)] w-[calc(100vw-2.5rem)] max-w-[370px] flex-col overflow-hidden rounded-[26px]">
                    {/* Header */}
                    <div className="flex items-center justify-between gap-2 border-b border-ink/[0.06] bg-white/60 px-4 py-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                            <VouchiOrbCore status={status} size="sm" />
                            <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                    <h3 className="text-sm font-bold tracking-tight text-ink">Vouchi</h3>
                                    <span
                                        className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusMeta.pill}`}
                                    >
                                        <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dot}`} />
                                        {statusMeta.label}
                                    </span>
                                </div>
                                <p className="truncate text-[10px] text-subtle">
                                    {wakeWordEnabled ? 'Wake word ON · say "Hey Vouchi"' : "Click orb or mic to talk"}
                                </p>
                            </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                            <button
                                type="button"
                                onClick={clearChat}
                                title="Clear conversation"
                                className="flex h-7 w-7 items-center justify-center rounded-full text-subtle transition hover:bg-ink/[0.06] hover:text-ink cursor-pointer"
                            >
                                <Trash2 size={13} />
                            </button>
                            <button
                                type="button"
                                onClick={closePanel}
                                title="Minimize"
                                className="flex h-7 w-7 items-center justify-center rounded-full text-subtle transition hover:bg-ink/[0.06] hover:text-ink cursor-pointer"
                            >
                                <X size={15} />
                            </button>
                        </div>
                    </div>

                    {/* Controls Bar: EN/HI Toggle · Wake Word · Voice Mute */}
                    <div className="flex items-center justify-between gap-2 border-b border-ink/[0.05] bg-white/40 px-4 py-2">
                        <div className="inline-flex rounded-full border border-ink/[0.07] bg-white/75 p-0.5 text-[10px] font-bold">
                            <button
                                type="button"
                                onClick={() => setLang("en-IN")}
                                className={`rounded-full px-2.5 py-0.5 transition cursor-pointer ${lang === "en-IN" ? "bg-ink text-white" : "text-muted hover:text-ink"
                                    }`}
                            >
                                EN
                            </button>
                            <button
                                type="button"
                                onClick={() => setLang("hi-IN")}
                                className={`rounded-full px-2.5 py-0.5 transition cursor-pointer ${lang === "hi-IN" ? "bg-ink text-white" : "text-muted hover:text-ink"
                                    }`}
                            >
                                HI
                            </button>
                        </div>

                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                onClick={toggleWakeWord}
                                title='Toggle passive "Hey Vouchi" wake word listening'
                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold transition cursor-pointer ${wakeWordEnabled
                                        ? "bg-[#e6f7ef] text-[#0f7d52] ring-1 ring-[#129963]/25"
                                        : "bg-white/75 text-muted hover:bg-white hover:text-ink border border-ink/[0.06]"
                                    }`}
                            >
                                <Radio size={11} />
                                {wakeWordEnabled ? "Wake ON" : "Wake OFF"}
                            </button>

                            <button
                                type="button"
                                onClick={() => setMuted((m) => !m)}
                                title={muted ? "Unmute Vouchi voice" : "Mute Vouchi voice"}
                                className={`inline-flex h-6 w-6 items-center justify-center rounded-full border border-ink/[0.06] transition cursor-pointer ${muted
                                        ? "bg-[#fdecef] text-[#c81e45]"
                                        : "bg-white/75 text-ink hover:bg-white"
                                    }`}
                            >
                                {muted ? <VolumeX size={12} /> : <Volume2 size={12} />}
                            </button>
                        </div>
                    </div>

                    {/* Conversation Transcript Log */}
                    <div
                        ref={scrollRef}
                        className="flex-1 space-y-2.5 overflow-y-auto px-4 py-3"
                    >
                        {messages.map((msg) => {
                            const isUser = msg.role === "user";
                            return (
                                <div
                                    key={msg.id}
                                    className={`flex ${isUser ? "justify-end" : "justify-start"}`}
                                >
                                    <div
                                        className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-xs ${isUser
                                                ? "rounded-br-md bg-ink text-white"
                                                : "rounded-bl-md border border-white/90 bg-white/85 text-ink"
                                            }`}
                                    >
                                        {!isUser && (
                                            <p className="mb-0.5 text-[9px] font-bold uppercase tracking-wider text-[#5538a8]">
                                                Vouchi
                                            </p>
                                        )}
                                        <p className="whitespace-pre-wrap">{msg.text}</p>
                                    </div>
                                </div>
                            );
                        })}

                        {/* Live Spoken Transcript Bubble */}
                        {(status === "listening" || liveTranscript) && (
                            <div className="flex justify-end">
                                <div className="max-w-[85%] rounded-2xl rounded-br-md border border-[#7c6cf0]/25 bg-[#f1ecff]/90 px-3.5 py-2 text-xs text-[#3b257d]">
                                    <p className="mb-0.5 text-[9px] font-bold uppercase tracking-wider text-[#5538a8]">
                                        You said (live)
                                    </p>
                                    <p className="italic">
                                        {liveTranscript || "Listening... speak now"}
                                    </p>
                                </div>
                            </div>
                        )}

                        {/* Thinking Bubble */}
                        {status === "thinking" && (
                            <div className="flex justify-start">
                                <div className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-white/90 bg-white/85 px-4 py-3 shadow-xs">
                                    {[0, 0.18, 0.36].map((delay, i) => (
                                        <span
                                            key={i}
                                            className="vouchi-dot h-1.5 w-1.5 rounded-full bg-[#7c6cf0]"
                                            style={{ animationDelay: `${delay}s` }}
                                        />
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Delete / Cancel Confirmation Card */}
                        {pendingConfirmation && (
                            <div className="rounded-2xl border border-[#fbd5b0] bg-[#fff8ef]/95 p-3.5 shadow-sm">
                                <div className="flex items-start gap-2.5">
                                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#fff1e4] text-[#b45309]">
                                        <AlertTriangle size={14} />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="text-[11px] font-bold text-ink">
                                            Confirm action
                                        </p>
                                        <p className="mt-0.5 text-[11px] leading-snug text-muted">
                                            {pendingConfirmation.summary}
                                        </p>
                                        <div className="mt-2.5 flex items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={handleConfirmAction}
                                                className="rounded-full bg-[#c81e45] px-3.5 py-1 text-[11px] font-semibold text-white transition hover:bg-[#a61738] cursor-pointer"
                                            >
                                                Confirm
                                            </button>
                                            <button
                                                type="button"
                                                onClick={handleCancelAction}
                                                className="rounded-full border border-ink/[0.1] bg-white px-3 py-1 text-[11px] font-semibold text-ink transition hover:bg-[#f4f2f7] cursor-pointer"
                                            >
                                                Cancel
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {errorMessage && status === "error" && (
                            <div className="rounded-xl border border-[#f5c2cf] bg-[#fdecef] px-3 py-2 text-[11px] font-medium text-[#c81e45]">
                                {errorMessage}
                            </div>
                        )}

                        {showQuickPrompts && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                                {QUICK_PROMPTS.map((prompt) => (
                                    <button
                                        key={prompt}
                                        type="button"
                                        onClick={() => sendMessage(prompt)}
                                        className="rounded-full border border-ink/[0.08] bg-white/75 px-3 py-1 text-[10px] font-semibold text-ink transition hover:bg-white cursor-pointer"
                                    >
                                        {prompt}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Input + Mic Bar */}
                    <form
                        onSubmit={handleSubmit}
                        className="flex items-center gap-2 border-t border-ink/[0.06] bg-white/70 px-3 py-2.5"
                    >
                        <button
                            type="button"
                            onClick={status === "listening" ? handleOrbClick : startCommandListener}
                            disabled={!speechSupported}
                            title={
                                speechSupported
                                    ? status === "listening"
                                        ? "Stop & send"
                                        : "Start speaking"
                                    : "Voice requires Chrome or Edge"
                            }
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition cursor-pointer disabled:opacity-40 ${status === "listening"
                                    ? "bg-[#7c6cf0] text-white shadow-md"
                                    : "bg-[#f1ecff] text-[#5538a8] hover:bg-[#e5dcff]"
                                }`}
                        >
                            {status === "listening" ? <MicOff size={15} /> : <Mic size={15} />}
                        </button>

                        <input
                            type="text"
                            value={inputText}
                            onChange={(e) => setInputText(e.target.value)}
                            placeholder={
                                speechSupported
                                    ? 'Type or say "Hey Vouchi"...'
                                    : "Type a command for Vouchi..."
                            }
                            className="min-w-0 flex-1 rounded-full border border-ink/[0.08] bg-white/90 px-3.5 py-2 text-xs text-ink outline-none placeholder:text-subtle focus:border-[#7c6cf0]/50 focus:ring-2 focus:ring-[#c4b5fd]/30"
                        />

                        <button
                            type="submit"
                            disabled={!inputText.trim() || status === "thinking"}
                            title="Send message"
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink text-white transition hover:bg-[#252730] disabled:opacity-40 cursor-pointer"
                        >
                            <Send size={14} />
                        </button>
                    </form>
                </div>
            )}

            {/* Floating Bottom-Right Sleek Orb Button */}
            <div className="pointer-events-auto flex items-center gap-2.5">
                {!isOpen && (status === "listening" || status === "speaking") && (
                    <button
                        type="button"
                        onClick={() => setIsOpen(true)}
                        className="vouchr-card max-w-[230px] truncate px-3.5 py-2 text-xs font-medium text-ink shadow-md cursor-pointer"
                    >
                        {status === "listening"
                            ? liveTranscript || "Listening..."
                            : "Vouchi is speaking..."}
                    </button>
                )}

                <button
                    type="button"
                    onClick={handleOrbClick}
                    aria-label="Open Vouchi Voice Assistant"
                    title={
                        status === "listening"
                            ? "Click to finish & send"
                            : status === "speaking"
                                ? "Click to interrupt & speak"
                                : 'Vouchi — Click to talk (or say "Hey Vouchi")'
                    }
                    className={`group relative rounded-full outline-none transition-transform duration-200 hover:scale-105 active:scale-95 cursor-pointer ${status === "idle" ? "vouchi-orb-float" : ""
                        }`}
                >
                    <VouchiOrbCore status={status} size="lg" />
                </button>
            </div>
        </div>,
        document.body
    );
}