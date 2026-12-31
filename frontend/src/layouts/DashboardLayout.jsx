import { NavLink, Outlet } from "react-router-dom";
import {
    Box,
    FileText,
    LayoutDashboard,
    LogOut,
    Settings,
    Users,
} from "lucide-react";
import { getCurrentUser, logout } from "../utils/auth";

function DashboardLayout() {
    const user = getCurrentUser();

    const handleLogout = () => {
        logout();
        window.location.href = "/login";
    };

    const navItems = [
        {
            label: "Dashboard",
            path: "/",
            icon: LayoutDashboard,
        },
        {
            label: "Invoices",
            path: "/invoices",
            icon: FileText,
        },
        {
            label: "Products",
            path: "/products",
            icon: Box,
        },
        {
            label: "Customers",
            path: "/customers",
            icon: Users,
        },
        {
            label: "Settings",
            path: "/settings",
            icon: Settings,
        },
    ];

    return (
        <div className="flex h-screen overflow-hidden bg-cream">
            {/* Sidebar */}
            <aside className="flex h-screen w-64 shrink-0 flex-col border-r border-border bg-white">
                {/* Brand */}
                <div className="shrink-0 border-b border-border px-6 py-5">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-ink shadow-sm">
                            <img
                                src="/vouchr-logo.svg"
                                alt="Vouchr"
                                className="h-7 w-7 object-contain"
                            />
                        </div>

                        <div>
                            <h1 className="text-xl font-bold tracking-tight text-ink">
                                Vouchr
                            </h1>

                            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-yellow-dark">
                                Invoicing
                            </p>
                        </div>
                    </div>
                </div>

                {/* Navigation */}
                <nav className="flex-1 overflow-y-auto p-4">
                    <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-subtle">
                        Workspace
                    </p>

                    <div className="space-y-1">
                        {navItems.map((item) => {
                            const Icon = item.icon;

                            return (
                                <NavLink
                                    key={item.path}
                                    to={item.path}
                                    end={item.path === "/"}
                                    className={({ isActive }) =>
                                        `group flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition ${isActive
                                            ? "bg-ink text-white shadow-sm"
                                            : "text-muted hover:bg-cream hover:text-ink"
                                        }`
                                    }
                                >
                                    {({ isActive }) => (
                                        <>
                                            <span
                                                className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${isActive
                                                    ? "bg-yellow text-ink"
                                                    : "bg-cream text-muted group-hover:bg-yellow-light group-hover:text-ink"
                                                    }`}
                                            >
                                                <Icon size={17} />
                                            </span>

                                            <span>{item.label}</span>
                                        </>
                                    )}
                                </NavLink>
                            );
                        })}
                    </div>
                </nav>

                {/* User / Logout */}
                <div className="shrink-0 border-t border-border p-4">
                    <div className="mb-3 rounded-xl bg-cream p-3">
                        <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-yellow text-sm font-bold text-ink">
                                {user?.name
                                    ?.charAt(0)
                                    ?.toUpperCase() || "U"}
                            </div>

                            <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-ink">
                                    {user?.name}
                                </p>

                                <p className="truncate text-xs text-muted">
                                    {user?.email}
                                </p>
                            </div>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium text-muted transition hover:bg-danger/5 hover:text-danger"
                    >
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-cream">
                            <LogOut size={17} />
                        </span>

                        <span>Logout</span>
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="min-h-0 min-w-0 flex-1 overflow-y-auto">
                <div className="p-5 sm:p-6 lg:p-8">
                    <Outlet />
                </div>
            </main>
        </div>
    );
}

export default DashboardLayout;