import {
    FileText,
    Clock3,
    CircleCheck,
    IndianRupee,
    ArrowUpRight,
    Plus,
    ArrowRight,
} from "lucide-react";

function Dashboard() {
    const stats = [
        {
            label: "Total Invoices",
            value: "0",
            description: "All invoices created",
            icon: FileText,
        },
        {
            label: "Pending",
            value: "0",
            description: "Awaiting payment",
            icon: Clock3,
        },
        {
            label: "Paid",
            value: "0",
            description: "Successfully collected",
            icon: CircleCheck,
        },
        {
            label: "Total Revenue",
            value: "₹0",
            description: "From paid invoices",
            icon: IndianRupee,
        },
    ];

    return (
        <div className="max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
                <div>
                    <p className="text-sm font-medium text-green-600 mb-1">
                        Overview
                    </p>

                    <h1 className="text-3xl font-bold tracking-tight text-gray-900">
                        Dashboard
                    </h1>

                    <p className="text-gray-500 mt-1">
                        Keep track of your invoices and payments.
                    </p>
                </div>

                <button
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5
          bg-green-600 text-white rounded-lg font-medium
          hover:bg-green-700 transition-colors"
                >
                    <Plus size={18} />
                    Create Invoice
                </button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
                {stats.map((stat) => {
                    const Icon = stat.icon;

                    return (
                        <div
                            key={stat.label}
                            className="bg-white rounded-2xl border border-gray-200
              p-5 hover:border-gray-300 transition-colors"
                        >
                            <div className="flex items-start justify-between">
                                <div>
                                    <p className="text-sm font-medium text-gray-500">
                                        {stat.label}
                                    </p>

                                    <p className="text-3xl font-bold tracking-tight text-gray-900 mt-3">
                                        {stat.value}
                                    </p>

                                    <p className="text-xs text-gray-400 mt-2">
                                        {stat.description}
                                    </p>
                                </div>

                                <div className="w-10 h-10 rounded-xl bg-green-50 text-green-600 flex items-center justify-center">
                                    <Icon size={20} strokeWidth={2} />
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Main dashboard area */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 mt-6">
                {/* Revenue overview */}
                <div className="xl:col-span-2 bg-white border border-gray-200 rounded-2xl p-6">
                    <div className="flex items-center justify-between mb-6">
                        <div>
                            <h2 className="font-semibold text-gray-900">
                                Revenue overview
                            </h2>

                            <p className="text-sm text-gray-500 mt-1">
                                Your revenue performance
                            </p>
                        </div>

                        <button className="text-sm text-gray-500 hover:text-gray-900">
                            This month
                        </button>
                    </div>

                    <div className="h-64 flex items-center justify-center border border-dashed border-gray-200 rounded-xl">
                        <div className="text-center">
                            <p className="text-sm font-medium text-gray-600">
                                No revenue data yet
                            </p>

                            <p className="text-xs text-gray-400 mt-1">
                                Your revenue chart will appear here.
                            </p>
                        </div>
                    </div>
                </div>

                {/* Quick actions */}
                <div className="bg-white border border-gray-200 rounded-2xl p-6">
                    <h2 className="font-semibold text-gray-900">
                        Quick actions
                    </h2>

                    <p className="text-sm text-gray-500 mt-1 mb-5">
                        Get things done faster.
                    </p>

                    <div className="space-y-2">
                        <button className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-gray-50 transition-colors text-left">
                            <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-lg bg-green-50 text-green-600 flex items-center justify-center">
                                    <Plus size={18} />
                                </div>

                                <span className="text-sm font-medium text-gray-700">
                                    Create invoice
                                </span>
                            </div>

                            <ArrowRight size={16} className="text-gray-400" />
                        </button>

                        <button className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-gray-50 transition-colors text-left">
                            <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-lg bg-gray-100 text-gray-600 flex items-center justify-center">
                                    <FileText size={18} />
                                </div>

                                <span className="text-sm font-medium text-gray-700">
                                    View invoices
                                </span>
                            </div>

                            <ArrowRight size={16} className="text-gray-400" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Recent invoices */}
            <div className="bg-white border border-gray-200 rounded-2xl mt-6">
                <div className="flex items-center justify-between p-6 border-b border-gray-100">
                    <div>
                        <h2 className="font-semibold text-gray-900">
                            Recent invoices
                        </h2>

                        <p className="text-sm text-gray-500 mt-1">
                            Your latest invoices will appear here.
                        </p>
                    </div>

                    <button className="inline-flex items-center gap-1 text-sm font-medium text-green-600 hover:text-green-700">
                        View all
                        <ArrowUpRight size={16} />
                    </button>
                </div>

                <div className="py-16 text-center">
                    <div className="w-12 h-12 mx-auto rounded-xl bg-gray-50 flex items-center justify-center">
                        <FileText size={22} className="text-gray-400" />
                    </div>

                    <p className="font-medium text-gray-700 mt-4">
                        No invoices yet
                    </p>

                    <p className="text-sm text-gray-400 mt-1">
                        Create your first invoice to get started.
                    </p>

                    <button className="mt-4 text-sm font-medium text-green-600 hover:text-green-700">
                        Create your first invoice
                    </button>
                </div>
            </div>
        </div>
    );
}

export default Dashboard;