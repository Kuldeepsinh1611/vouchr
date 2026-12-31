export const formatCurrency = (amount, currency = "INR", maximumFractionDigits = 2) => {
    const locale = currency === "INR" ? "en-IN" : "en-US";
    try {
        return new Intl.NumberFormat(locale, {
            style: "currency",
            currency,
            maximumFractionDigits,
        }).format(Number(amount || 0));
    } catch {
        return `₹${Number(amount || 0).toLocaleString("en-IN", { maximumFractionDigits })}`;
    }
};

export const formatCompactCurrency = (amount, currency = "INR") => {
    const num = Number(amount || 0);
    const symbol = currency === "USD" ? "$" : currency === "EUR" ? "€" : currency === "GBP" ? "£" : "₹";

    if (num >= 10000000) return `${symbol}${(num / 10000000).toFixed(2)}Cr`;
    if (num >= 100000) return `${symbol}${(num / 100000).toFixed(1)}L`;
    if (num >= 1000) return `${symbol}${(num / 1000).toFixed(1)}K`;
    return `${symbol}${num.toFixed(0)}`;
};

export const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
};

export const formatShortDate = (dateStr) => {
    if (!dateStr) return "—";
    const date = new Date(dateStr);
    if (Number.isNaN(date.getTime())) return dateStr;
    return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
};

export const getTodayLabel = () => {
    return new Date().toLocaleDateString("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "long",
    });
};

export const getDaysLeftInQuarter = () => {
    const now = new Date();
    const quarterEndMonth = Math.floor(now.getMonth() / 3) * 3 + 3;
    const end = new Date(now.getFullYear(), quarterEndMonth, 0);
    const diff = Math.ceil((end - now) / (1000 * 60 * 60 * 24));
    return Math.max(diff, 0);
};

export const STATUS_STYLES = {
    paid: {
        label: "Paid",
        bg: "bg-[#e6f7ef]",
        text: "text-[#0f7d52]",
        dot: "bg-[#129963]",
        bar: "#129963",
        hex: "#129963",
    },
    pending: {
        label: "Pending",
        bg: "bg-[#fff1e4]",
        text: "text-[#b45309]",
        dot: "bg-[#ea8a2e]",
        bar: "#ea8a2e",
        hex: "#ea8a2e",
    },
    sent: {
        label: "Sent",
        bg: "bg-[#eaf3fe]",
        text: "text-[#1d5fbf]",
        dot: "bg-[#3b82f6]",
        bar: "#3b82f6",
        hex: "#3b82f6",
    },
    draft: {
        label: "Draft",
        bg: "bg-[#f1f2f6]",
        text: "text-[#525866]",
        dot: "bg-[#9da2b0]",
        bar: "#9da2b0",
        hex: "#9da2b0",
    },
    overdue: {
        label: "Overdue",
        bg: "bg-[#fdecef]",
        text: "text-[#c81e45]",
        dot: "bg-[#e11d48]",
        bar: "#e11d48",
        hex: "#e11d48",
    },
    cancelled: {
        label: "Cancelled",
        bg: "bg-[#f3eef8]",
        text: "text-[#6b5b7b]",
        dot: "bg-[#a78bfa]",
        bar: "#a78bfa",
        hex: "#a78bfa",
    },
};

export const getStatusStyle = (status) => {
    return STATUS_STYLES[String(status || "draft").toLowerCase()] || STATUS_STYLES.draft;
};

const AVATAR_TONES = [
    "bg-[#fbe9df] text-[#9a4a24]",
    "bg-[#e8e3fd] text-[#5538a8]",
    "bg-[#fce4f1] text-[#9d2769]",
    "bg-[#e1f5ee] text-[#0d6b47]",
    "bg-[#e3eefe] text-[#1e4e9b]",
    "bg-[#fdf2d9] text-[#8f600f]",
];

export const getAvatarTone = (seed = "") => {
    let hash = 0;
    const str = String(seed);
    for (let i = 0; i < str.length; i++) {
        hash = (hash * 31 + str.charCodeAt(i)) | 0;
    }
    return AVATAR_TONES[Math.abs(hash) % AVATAR_TONES.length];
};

export const getInitials = (name = "?") => {
    const parts = String(name || "?").trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0] || ""}${parts[parts.length - 1][0] || ""}`.toUpperCase();
};

const CARD_TINTS = [
    "from-[#fff6ec] via-[#fee9d7] to-[#fff4ec]",
    "from-[#f5f0ff] via-[#e7e0fe] to-[#f4f1ff]",
    "from-[#fff0f7] via-[#fce0ef] to-[#f7eafa]",
    "from-[#edf9f4] via-[#daf1e7] to-[#eef8f6]",
    "from-[#eef5ff] via-[#dceafe] to-[#eef4ff]",
];

export const getPastelBanner = (index = 0) => {
    return CARD_TINTS[Math.abs(index) % CARD_TINTS.length];
};
