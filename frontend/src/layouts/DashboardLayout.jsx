import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
    Box,
    FileText,
    LayoutDashboard,
    LogOut,
    Menu,
    Plus,
    Search,
    Settings,
    Users,
    X,
} from "lucide-react";
import { getCurrentUser, logout } from "../utils/auth";
import { getMyBusiness } from "../services/api";
import { useToast } from "../components/ToastContext";
import { getAvatarTone, getDaysLeftInQuarter, getGreeting, getInitials } from "../utils/format";
import VoiceAssistant from "../components/VoiceAssistant";

const NAV_ITEMS = [
    { label: "Overview", path: "/", icon: LayoutDashboard },
    { label: "Invoices", path: "/invoices", icon: FileText },
    { label: "Products", path: "/products", icon: Box },
    { label: "Customers", path: "/customers", icon: Users },
    { label: "Settings", path: "/settings", icon: Settings },
];

function DashboardLayout() {
    const user = getCurrentUser();
    const navigate = useNavigate();
    const location = useLocation();
    const toast = useToast();

    const [business, setBusiness] = useState(null);
    const [globalSearch, setGlobalSearch] = useState("");
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    useEffect(() => {
        getMyBusiness()
            .then((res) => setBusiness(res?.data?.business || null))
            .catch(() => setBusiness(null));
    }, []);

    useEffect(() => {
        setMobileMenuOpen(false);
    }, [location.pathname]);

    const handleLogout = () => {
        logout();
        toast.info("You have been signed out.", "Signed out");
        navigate("/login");
    };

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        const q = globalSearch.trim();
        if (!q) return;
        navigate(`/invoices?q=${encodeURIComponent(q)}`);
    };

    const firstName = user?.name?.split(" ")?.[0] || "there";
    const daysLeft = getDaysLeftInQuarter();
    const currency = business?.currency || "INR";

    return (
        <div className="vouchr-aurora-bg min-h-screen p-2.5 sm:p-4 lg:p-5">
            <div className="vouchr-shell flex min-h-[calc(100vh-1.25rem)] w-full flex-col overflow-clip rounded-[28px] sm:min-h-[calc(100vh-2rem)] lg:min-h-[calc(100vh-2.5rem)] lg:flex-row">
                {/* Desktop Slim Icon Sidebar Rail */}
                <aside className="no-print hidden w-[82px] shrink-0 flex-col items-center justify-between border-r border-ink/[0.06] bg-white/45 py-5 lg:sticky lg:top-5 lg:flex lg:h-[calc(100vh-2.5rem)] lg:self-start">
                    <div className="flex flex-col items-center gap-6">
                        {/* Brand Mark */}
                        <button
                            type="button"
                            onClick={() => navigate("/")}
                            aria-label="Vouchr Home"
                            className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-2xl bg-ink shadow-[0_8px_20px_-6px_rgba(20,21,26,0.45)] transition hover:scale-105 cursor-pointer"
                        >
                            <img src="/vouchr-logo.svg" alt="Vouchr" className="h-7 w-7 object-contain" />
                        </button>

                        {/* Vertical Nav Icons (hover label appears directly below icon) */}
                        <nav className="flex flex-col items-center gap-4">
                            {NAV_ITEMS.map((item) => {
                                const Icon = item.icon;
                                return (
                                    <NavLink
                                        key={item.path}
                                        to={item.path}
                                        end={item.path === "/"}
                                        aria-label={item.label}
                                        className={({ isActive }) =>
                                            `group relative flex h-11 w-11 items-center justify-center rounded-2xl transition-all duration-200 hover:z-40 ${isActive
                                                ? "bg-white text-ink shadow-[0_6px_16px_-6px_rgba(40,32,70,0.18)] ring-1 ring-ink/[0.05]"
                                                : "text-muted hover:bg-white/70 hover:text-ink"
                                            }`
                                        }
                                    >
                                        <Icon size={19} strokeWidth={1.9} />
                                        <span className="pointer-events-none absolute left-1/2 top-full z-50 mt-1.5 -translate-x-1/2 -translate-y-0.5 whitespace-nowrap rounded-lg bg-ink px-2 py-0.5 text-[10px] font-semibold text-white opacity-0 shadow-md transition-all duration-150 group-hover:translate-y-0 group-hover:opacity-100">
                                            {item.label}
                                        </span>
                                    </NavLink>
                                );
                            })}
                        </nav>
                    </div>

                    {/* Bottom Profile & Logout */}
                    <div className="flex flex-col items-center gap-4">
                        <button
                            type="button"
                            onClick={handleLogout}
                            aria-label="Sign out"
                            className="group relative flex h-10 w-10 items-center justify-center rounded-2xl text-muted transition hover:z-40 hover:bg-[#fdecef] hover:text-[#c81e45] cursor-pointer"
                        >
                            <LogOut size={18} strokeWidth={1.9} />
                            <span className="pointer-events-none absolute left-1/2 top-full z-50 mt-1.5 -translate-x-1/2 -translate-y-0.5 whitespace-nowrap rounded-lg bg-ink px-2 py-0.5 text-[10px] font-semibold text-white opacity-0 shadow-md transition-all duration-150 group-hover:translate-y-0 group-hover:opacity-100">
                                Logout
                            </span>
                        </button>

                        <button
                            type="button"
                            onClick={() => navigate("/settings")}
                            aria-label={`${user?.name || "Account"} — Settings`}
                            className={`group relative flex h-10 w-10 items-center justify-center rounded-full text-xs font-bold ring-2 ring-white shadow-sm transition hover:z-40 hover:scale-105 cursor-pointer ${getAvatarTone(
                                user?.name || user?.email
                            )}`}
                        >
                            {getInitials(user?.name || user?.email || "V")}
                            <span className="pointer-events-none absolute left-1/2 top-full z-50 mt-1.5 -translate-x-1/2 -translate-y-0.5 whitespace-nowrap rounded-lg bg-ink px-2 py-0.5 text-[10px] font-semibold text-white opacity-0 shadow-md transition-all duration-150 group-hover:translate-y-0 group-hover:opacity-100">
                                Profile
                            </span>
                        </button>
                    </div>
                </aside>

                {/* Mobile Drawer Overlay */}
                {mobileMenuOpen && (
                    <div className="no-print fixed inset-0 z-50 lg:hidden">
                        <div
                            className="absolute inset-0 bg-ink/20 backdrop-blur-xs"
                            onClick={() => setMobileMenuOpen(false)}
                        />
                        <div className="vouchr-shell absolute inset-y-3 left-3 flex w-68 flex-col justify-between rounded-[26px] p-5">
                            <div>
                                <div className="mb-6 flex items-center justify-between">
                                    <div className="flex items-center gap-2.5">
                                        <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-2xl bg-ink">
                                            <img src="/vouchr-logo.svg" alt="Vouchr" className="h-7 w-7 object-contain" />
                                        </div>
                                        <div>
                                            <p className="text-base font-bold text-ink">Vouchr</p>
                                            <p className="text-[11px] text-muted">{business?.business_name || "Workspace"}</p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setMobileMenuOpen(false)}
                                        className="rounded-xl p-2 text-muted hover:bg-white/80 hover:text-ink"
                                    >
                                        <X size={18} />
                                    </button>
                                </div>

                                <nav className="space-y-1.5">
                                    {NAV_ITEMS.map((item) => {
                                        const Icon = item.icon;
                                        return (
                                            <NavLink
                                                key={item.path}
                                                to={item.path}
                                                end={item.path === "/"}
                                                className={({ isActive }) =>
                                                    `flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold transition ${isActive
                                                        ? "bg-white text-ink shadow-sm"
                                                        : "text-muted hover:bg-white/60 hover:text-ink"
                                                    }`
                                                }
                                            >
                                                <Icon size={18} />
                                                <span>{item.label}</span>
                                            </NavLink>
                                        );
                                    })}
                                </nav>
                            </div>

                            <div className="border-t border-ink/[0.06] pt-4">
                                <div className="mb-3 flex items-center gap-3 px-1">
                                    <div className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold ${getAvatarTone(user?.name || "U")}`}>
                                        {getInitials(user?.name || "U")}
                                    </div>
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-semibold text-ink">{user?.name}</p>
                                        <p className="truncate text-xs text-muted">{user?.email}</p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    className="flex w-full items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-sm font-semibold text-[#c81e45] transition hover:bg-[#fdecef]"
                                >
                                    <LogOut size={16} />
                                    Sign out
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Main Content Area */}
                <div className="flex min-w-0 flex-1 flex-col">
                    {/* Top Greeting & Segmented Tab Bar (Signature "Good evening, Mamdisin" header) */}
                    <header className="no-print border-b border-ink/[0.05] px-4 pb-3.5 pt-4 sm:px-6 lg:px-8 lg:pt-5">
                        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                            {/* Left: Mobile Menu + Greeting */}
                            <div className="flex min-w-0 items-center gap-3">
                                <button
                                    type="button"
                                    onClick={() => setMobileMenuOpen(true)}
                                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/80 text-ink shadow-sm lg:hidden"
                                    aria-label="Open menu"
                                >
                                    <Menu size={19} />
                                </button>
                                <div className="min-w-0">
                                    <h1 className="truncate text-xl font-bold tracking-tight text-ink sm:text-[23px]">
                                        {getGreeting()}, {firstName}
                                    </h1>
                                    <p className="truncate text-xs font-medium text-subtle">
                                        {business?.business_name ? `${business.business_name} · ` : ""}
                                        {daysLeft} {daysLeft === 1 ? "day" : "days"} left in the quarter
                                    </p>
                                </div>
                            </div>

                            {/* Right: Global Search + Account Chip + Dark Pill Primary CTA */}
                            <div className="flex flex-nowrap items-center gap-2.5 shrink-0">
                                <form onSubmit={handleSearchSubmit} className="relative min-w-0 flex-1 sm:w-52 sm:flex-none">
                                    <Search
                                        size={15}
                                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-subtle"
                                    />
                                    <input
                                        type="text"
                                        value={globalSearch}
                                        onChange={(e) => setGlobalSearch(e.target.value)}
                                        placeholder="Search invoices, clients..."
                                        className="w-full rounded-full border border-ink/[0.06] bg-white/75 py-2 pl-9 pr-3.5 text-xs font-medium text-ink shadow-xs outline-none transition placeholder:text-subtle focus:border-ink/20 focus:bg-white focus:ring-4 focus:ring-[#c4b5fd]/25"
                                    />
                                </form>

                                <button
                                    type="button"
                                    onClick={() => navigate("/settings")}
                                    className="hidden shrink-0 items-center gap-2 rounded-full border border-ink/[0.06] bg-white/75 py-1 pl-1 pr-3 text-xs font-semibold text-ink shadow-xs transition hover:bg-white sm:inline-flex cursor-pointer"
                                >
                                    <span
                                        className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold ${getAvatarTone(
                                            user?.name || "V"
                                        )}`}
                                    >
                                        {getInitials(user?.name || "V")}
                                    </span>
                                    <span className="max-w-[96px] truncate">{firstName}</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => navigate("/invoices/create")}
                                    className="vouchr-btn-primary shrink-0 py-2 px-4 text-xs sm:text-[13px]"
                                >
                                    <Plus size={15} strokeWidth={2.4} />
                                    <span>New invoice</span>
                                </button>
                            </div>
                        </div>
                    </header>

                    {/* Routed Page Content */}
                    <main className="flex-1 overflow-y-auto px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
                        <Outlet context={{ business, user, currency, globalSearch }} />
                    </main>
                </div>
            </div>

            <VoiceAssistant />
        </div>
    );
}

export default DashboardLayout;