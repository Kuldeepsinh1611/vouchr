import { NavLink, Outlet } from "react-router-dom";
import { LayoutDashboard, FileText, Users, Settings, LogOut, Box } from "lucide-react";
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
        <div className="min-h-screen bg-gray-50 flex">
            {/* Sidebar */}
            <aside className="w-64 bg-white border-r min-h-screen flex flex-col">
                <div className="px-6 py-5 border-b">
                    <h1 className="text-2xl font-bold">Vouchr</h1>
                </div>

                <nav className="flex-1 p-4 space-y-1">
                    {navItems.map((item) => {
                        const Icon = item.icon;

                        return (
                            <NavLink
                                key={item.path}
                                to={item.path}
                                end={item.path === "/"}
                                className={({ isActive }) =>
                                    `flex items-center gap-3 px-4 py-3 rounded-lg ${isActive
                                        ? "bg-green-50 text-green-600"
                                        : "text-gray-600 hover:bg-gray-50"
                                    }`
                                }
                            >
                                <Icon size={20} />
                                <span>{item.label}</span>
                            </NavLink>
                        );
                    })}
                </nav>

                <div className="p-4 border-t">
                    <div className="mb-3 px-4">
                        <p className="font-medium">{user?.name}</p>
                        <p className="text-sm text-gray-500 truncate">
                            {user?.email}
                        </p>
                    </div>

                    <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-gray-600 hover:bg-gray-50"
                    >
                        <LogOut size={20} />
                        <span>Logout</span>
                    </button>
                </div>
            </aside>

            {/* Main content */}
            <main className="flex-1">
                <div className="p-6">
                    <Outlet />
                </div>
            </main>
        </div>
    );
}

export default DashboardLayout;