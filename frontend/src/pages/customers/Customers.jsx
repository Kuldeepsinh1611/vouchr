import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useOutletContext } from "react-router-dom";
import {
    Building2,
    Mail,
    MapPin,
    Pencil,
    Phone,
    Plus,
    Search,
    Trash2,
    Users,
    X,
} from "lucide-react";

import {
    createCustomer,
    getCustomers,
    updateCustomer,
    deleteCustomer,
    getInvoices,
} from "../../services/api";
import { MiniBars } from "../../components/Charts";
import ConfirmModal from "../../components/ConfirmModal";
import { useToast } from "../../components/ToastContext";
import { formatCompactCurrency, getAvatarTone, getInitials } from "../../utils/format";

const initialForm = {
    name: "",
    email: "",
    phone: "",
    company_name: "",
    address: "",
    city: "",
    state: "",
    country: "",
    tax_number: "",
    notes: "",
};

function Customers() {
    const { currency = "INR" } = useOutletContext() || {};
    const toast = useToast();

    const [customers, setCustomers] = useState([]);
    const [invoices, setInvoices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [deletingId, setDeletingId] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);

    const [showForm, setShowForm] = useState(false);
    const [formData, setFormData] = useState(initialForm);
    const [searchTerm, setSearchTerm] = useState("");

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const loadData = async () => {
        try {
            setLoading(true);
            setError("");
            const [custRes, invRes] = await Promise.allSettled([
                getCustomers(),
                getInvoices(),
            ]);
            if (custRes.status === "fulfilled") {
                setCustomers(custRes.value?.data?.customers || []);
            } else {
                const msg = custRes.reason?.message || "Failed to load customers";
                setError(msg);
                toast.error(msg, "Load failed");
            }
            if (invRes.status === "fulfilled") {
                setInvoices(invRes.value?.data?.invoices || []);
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();

        const onDataChanged = (e) => {
            const entity = e?.detail?.entity;
            if (!entity || ["customers", "invoices"].includes(entity)) loadData();
        };
        window.addEventListener("vouchr:data-changed", onDataChanged);
        return () => window.removeEventListener("vouchr:data-changed", onDataChanged);
    }, []);

    const handleChange = (event) => {
        const { name, value } = event.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleEdit = (customer) => {
        setEditingId(customer.id);
        setFormData({
            name: customer.name || "",
            email: customer.email || "",
            phone: customer.phone || "",
            company_name: customer.company_name || "",
            address: customer.address || "",
            city: customer.city || "",
            state: customer.state || "",
            country: customer.country || "",
            tax_number: customer.tax_number || "",
            notes: customer.notes || "",
        });
        setShowForm(true);
        setError("");
        setSuccess("");
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (!formData.name.trim()) {
            setError("Customer name is required");
            toast.warning("Customer name is required.", "Missing field");
            return;
        }

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            if (editingId) {
                const response = await updateCustomer(editingId, formData);
                setCustomers((prev) =>
                    prev.map((c) => (c.id === editingId ? response.data.customer : c))
                );
                setSuccess("Customer updated successfully");
                toast.success(`${formData.name.trim()} has been updated.`, "Customer updated");
            } else {
                const response = await createCustomer(formData);
                setCustomers((prev) => [response.data.customer, ...prev]);
                setSuccess("Customer added successfully");
                toast.success(`${formData.name.trim()} added to your directory.`, "Customer created");
            }

            setFormData(initialForm);
            setEditingId(null);
            setShowForm(false);
        } catch (error) {
            const msg = error.message || `Failed to ${editingId ? "update" : "create"} customer`;
            setError(msg);
            toast.error(msg, editingId ? "Update failed" : "Create failed");
        } finally {
            setSaving(false);
        }
    };

    const requestDelete = (customer) => {
        setDeleteTarget(customer);
    };

    const confirmDelete = async () => {
        if (!deleteTarget) return;
        const target = deleteTarget;

        try {
            setDeletingId(target.id);
            setError("");
            setSuccess("");
            await deleteCustomer(target.id);
            setCustomers((prev) => prev.filter((c) => c.id !== target.id));
            setSuccess("Customer deleted successfully");
            toast.success(`${target.name} has been removed.`, "Customer deleted");
            setDeleteTarget(null);
        } catch (error) {
            const msg = error.message || "Failed to delete customer";
            setError(msg);
            toast.error(msg, "Delete failed");
        } finally {
            setDeletingId(null);
        }
    };

    const closeForm = () => {
        setShowForm(false);
        setEditingId(null);
        setFormData(initialForm);
        setError("");
    };

    const stats = useMemo(() => {
        const byCustomer = new Map();
        invoices.forEach((inv) => {
            if (inv.status === "cancelled") return;
            const prev = byCustomer.get(inv.customer_id) || { total: 0, count: 0 };
            prev.total += Number(inv.total_amount || 0);
            prev.count += 1;
            byCustomer.set(inv.customer_id, prev);
        });

        const withInvoices = byCustomer.size;
        const citiesMap = new Map();
        customers.forEach((c) => {
            const city = (c.city || "Unspecified").trim();
            citiesMap.set(city, (citiesMap.get(city) || 0) + 1);
        });
        const topCities = Array.from(citiesMap.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5);
        const withTax = customers.filter((c) => c.tax_number).length;
        const repeatCount = Array.from(byCustomer.values()).filter((v) => v.count > 1).length;

        const topRevenue = customers
            .map((c) => ({
                ...c,
                billed: byCustomer.get(c.id)?.total || 0,
                invCount: byCustomer.get(c.id)?.count || 0,
            }))
            .sort((a, b) => b.billed - a.billed)
            .slice(0, 5);
        const maxBilled = Math.max(...topRevenue.map((c) => c.billed), 1);

        return { byCustomer, withInvoices, citiesCount: citiesMap.size, topCities, withTax, repeatCount, topRevenue, maxBilled };
    }, [customers, invoices]);

    const filteredCustomers = useMemo(() => {
        const q = searchTerm.trim().toLowerCase();
        if (!q) return customers;
        return customers.filter(
            (c) =>
                String(c.name || "").toLowerCase().includes(q) ||
                String(c.company_name || "").toLowerCase().includes(q) ||
                String(c.email || "").toLowerCase().includes(q) ||
                String(c.city || "").toLowerCase().includes(q)
        );
    }, [customers, searchTerm]);

    if (loading) {
        return (
            <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    {[0, 1, 2, 3].map((i) => <div key={i} className="vouchr-card h-24 animate-pulse" />)}
                </div>
                <div className="vouchr-card h-72 animate-pulse" />
            </div>
        );
    }

    return (
        <div className="space-y-5 vouchr-fade-up">
            {/* Header */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
                        Customers
                    </h2>
                    <p className="text-xs text-muted">
                        Client directory, billing volume, and city distribution.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <div className="relative w-full sm:w-56">
                        <Search size={14} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-subtle" />
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Search customers..."
                            className="vouchr-input rounded-full py-2 pl-9 text-xs"
                        />
                    </div>
                    <button
                        type="button"
                        onClick={() => {
                            setShowForm(true);
                            setEditingId(null);
                            setFormData(initialForm);
                            setError("");
                            setSuccess("");
                        }}
                        className="vouchr-btn-primary py-2 px-4 text-xs sm:text-sm"
                    >
                        <Plus size={15} />
                        Add Customer
                    </button>
                </div>
            </div>

            {error && (
                <div className="rounded-2xl border border-[#f5c2cf] bg-[#fdecef] px-4 py-3 text-xs font-medium text-[#c81e45]">
                    {error}
                </div>
            )}
            {success && (
                <div className="rounded-2xl border border-[#bce7d5] bg-[#e6f7ef] px-4 py-3 text-xs font-medium text-[#0f7d52]">
                    {success}
                </div>
            )}

            {/* KPI Strip (inspired by Starloom Users) */}
            <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
                <div className="vouchr-card vouchr-tint-sky flex items-end justify-between p-4">
                    <div>
                        <p className="text-[11px] font-semibold text-muted">Total clients</p>
                        <p className="mt-2 text-2xl font-bold text-ink tabular-nums">{customers.length}</p>
                    </div>
                    <MiniBars data={[3, 4, 6, 5, 7, 9]} color="#1d5fbf" height={26} />
                </div>
                <div className="vouchr-card vouchr-tint-mint flex items-end justify-between p-4">
                    <div>
                        <p className="text-[11px] font-semibold text-muted">Active billing</p>
                        <p className="mt-2 text-2xl font-bold text-ink tabular-nums">{stats.withInvoices}</p>
                    </div>
                    <MiniBars data={[2, 5, 4, 7, 6, 8]} color="#0f7d52" height={26} />
                </div>
                <div className="vouchr-card vouchr-tint-lavender flex items-end justify-between p-4">
                    <div>
                        <p className="text-[11px] font-semibold text-muted">Cities</p>
                        <p className="mt-2 text-2xl font-bold text-ink tabular-nums">{stats.citiesCount}</p>
                    </div>
                    <MiniBars data={[2, 3, 4, 3, 5, 6]} color="#6d28d9" height={26} />
                </div>
                <div className="vouchr-card vouchr-tint-peach flex items-end justify-between p-4">
                    <div>
                        <p className="text-[11px] font-semibold text-muted">GST registered</p>
                        <p className="mt-2 text-2xl font-bold text-ink tabular-nums">{stats.withTax}</p>
                    </div>
                    <MiniBars data={[4, 3, 6, 5, 8, 7]} color="#b45309" height={26} />
                </div>
            </div>

            {/* Visual Insight Row */}
            {customers.length > 0 && (
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                    <div className="vouchr-card p-5 lg:col-span-7">
                        <div className="mb-4 flex items-center justify-between">
                            <div>
                                <h3 className="text-sm font-bold text-ink">Top customers by revenue</h3>
                                <p className="text-[11px] text-muted">Total billed volume per client</p>
                            </div>
                        </div>
                        <div className="space-y-3">
                            {stats.topRevenue.map((c, idx) => {
                                const pct = c.billed > 0 ? Math.max((c.billed / stats.maxBilled) * 100, 8) : 0;
                                return (
                                    <div key={c.id} className="flex items-center gap-3">
                                        <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${getAvatarTone(c.name)}`}>
                                            {getInitials(c.name)}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div className="mb-1 flex items-center justify-between text-xs">
                                                <span className="truncate font-semibold text-ink">
                                                    {c.name}
                                                    {c.company_name && <span className="font-normal text-muted"> · {c.company_name}</span>}
                                                </span>
                                                <span className="shrink-0 font-bold text-ink tabular-nums">
                                                    {formatCompactCurrency(c.billed, currency)}
                                                </span>
                                            </div>
                                            <div className="h-2 w-full overflow-hidden rounded-full bg-ink/[0.06]">
                                                <div
                                                    className="h-full rounded-full transition-all duration-500"
                                                    style={{
                                                        width: `${pct}%`,
                                                        background: idx === 0 ? "#14151a" : "linear-gradient(90deg, #93a8f8, #c4b5fd)",
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <div className="vouchr-card vouchr-tint-blush p-5 lg:col-span-5">
                        <div className="mb-4">
                            <h3 className="text-sm font-bold text-ink">Top cities</h3>
                            <p className="text-[11px] text-muted">Where your customers are located</p>
                        </div>
                        <div className="space-y-3">
                            {stats.topCities.map(([city, count]) => {
                                const pct = Math.max((count / Math.max(customers.length, 1)) * 100, 10);
                                return (
                                    <div key={city} className="space-y-1">
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="flex items-center gap-1.5 font-semibold text-ink">
                                                <MapPin size={12} className="text-[#9d2769]" />
                                                {city}
                                            </span>
                                            <span className="font-bold text-ink tabular-nums">
                                                {count} <span className="font-normal text-muted">({Math.round((count / customers.length) * 100)}%)</span>
                                            </span>
                                        </div>
                                        <div className="h-2 w-full overflow-hidden rounded-full bg-white/75">
                                            <div className="h-full rounded-full bg-[#db2777]/70 transition-all duration-500" style={{ width: `${pct}%` }} />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}

            {/* Add/Edit Modal (Portaled to document.body so blur covers entire layout) */}
            {showForm &&
                createPortal(
                    <div
                        className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/30 p-4 backdrop-blur-md"
                        onClick={(e) => {
                            if (e.target === e.currentTarget) closeForm();
                        }}
                    >
                        <div className="vouchr-shell vouchr-fade-up max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[28px] p-6 sm:p-7">
                            <div className="mb-5 flex items-center justify-between">
                                <div>
                                    <h3 className="text-lg font-bold text-ink">
                                        {editingId ? "Edit Customer" : "Add Customer"}
                                    </h3>
                                    <p className="text-xs text-muted">
                                        {editingId ? "Update contact and tax details." : "Enter your customer's billing details."}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={closeForm}
                                    className="flex h-9 w-9 items-center justify-center rounded-full bg-white/80 text-muted transition hover:text-ink cursor-pointer"
                                >
                                    <X size={18} />
                                </button>
                            </div>

                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                                    <div>
                                        <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-muted">Name *</label>
                                        <input type="text" name="name" value={formData.name} onChange={handleChange} placeholder="Aarav Mehta" className="vouchr-input" />
                                    </div>
                                    <div>
                                        <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-muted">Company</label>
                                        <input type="text" name="company_name" value={formData.company_name} onChange={handleChange} placeholder="Company name" className="vouchr-input" />
                                    </div>
                                    <div>
                                        <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-muted">Email</label>
                                        <input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="name@company.com" className="vouchr-input" />
                                    </div>
                                    <div>
                                        <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-muted">Phone</label>
                                        <input type="text" name="phone" value={formData.phone} onChange={handleChange} placeholder="9876543210" className="vouchr-input" />
                                    </div>
                                    <div className="md:col-span-2">
                                        <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-muted">Address</label>
                                        <input type="text" name="address" value={formData.address} onChange={handleChange} placeholder="Street address" className="vouchr-input" />
                                    </div>
                                    <div>
                                        <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-muted">City</label>
                                        <input type="text" name="city" value={formData.city} onChange={handleChange} placeholder="City" className="vouchr-input" />
                                    </div>
                                    <div>
                                        <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-muted">State</label>
                                        <input type="text" name="state" value={formData.state} onChange={handleChange} placeholder="State" className="vouchr-input" />
                                    </div>
                                    <div>
                                        <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-muted">Country</label>
                                        <input type="text" name="country" value={formData.country} onChange={handleChange} placeholder="India" className="vouchr-input" />
                                    </div>
                                    <div>
                                        <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-muted">GST / Tax Number</label>
                                        <input type="text" name="tax_number" value={formData.tax_number} onChange={handleChange} placeholder="Optional" className="vouchr-input" />
                                    </div>
                                    <div className="md:col-span-2">
                                        <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-muted">Notes</label>
                                        <textarea name="notes" value={formData.notes} onChange={handleChange} rows={2} placeholder="Additional notes..." className="vouchr-input resize-none" />
                                    </div>
                                </div>

                                <div className="flex justify-end gap-2.5 pt-2">
                                    <button type="button" onClick={closeForm} className="vouchr-btn-secondary text-xs">Cancel</button>
                                    <button type="submit" disabled={saving} className="vouchr-btn-primary text-xs">
                                        {saving ? "Saving..." : editingId ? "Update Customer" : "Save Customer"}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>,
                    document.body
                )}

            {/* Customer List Card */}
            <div className="vouchr-card overflow-hidden">
                <div className="flex items-center justify-between border-b border-ink/[0.05] px-5 py-4">
                    <div>
                        <h3 className="text-sm font-bold text-ink">All Customers</h3>
                        <p className="text-[11px] text-muted">{filteredCustomers.length} shown</p>
                    </div>
                </div>

                {filteredCustomers.length === 0 ? (
                    <div className="px-6 py-16 text-center">
                        <div className="mx-auto flex h-13 w-13 items-center justify-center rounded-2xl bg-[#f3eefe] text-[#5538a8]">
                            <Users size={24} />
                        </div>
                        <h3 className="mt-4 text-base font-bold text-ink">
                            {customers.length === 0 ? "No customers yet" : "No matching customers"}
                        </h3>
                        <p className="mx-auto mt-1 max-w-sm text-xs text-muted">
                            Add your first customer to start issuing invoices.
                        </p>
                        {customers.length === 0 && (
                            <button type="button" onClick={() => setShowForm(true)} className="vouchr-btn-primary mt-5 text-xs">
                                <Plus size={14} /> Add Customer
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="divide-y divide-ink/[0.05]">
                        {filteredCustomers.map((customer) => {
                            const info = stats.byCustomer.get(customer.id);
                            return (
                                <div
                                    key={customer.id}
                                    className="flex flex-col gap-3 px-5 py-4 transition hover:bg-white/75 sm:flex-row sm:items-center sm:justify-between"
                                >
                                    <div className="flex min-w-0 items-start gap-3.5">
                                        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-sm font-bold ${getAvatarTone(customer.name)}`}>
                                            {getInitials(customer.name)}
                                        </div>
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h4 className="truncate text-sm font-bold text-ink">{customer.name}</h4>
                                                {info?.count > 0 && (
                                                    <span className="rounded-full bg-[#e6f7ef] px-2 py-0.5 text-[10px] font-semibold text-[#0f7d52]">
                                                        {info.count} inv · {formatCompactCurrency(info.total, currency)}
                                                    </span>
                                                )}
                                            </div>
                                            {customer.company_name && (
                                                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
                                                    <Building2 size={12} /> {customer.company_name}
                                                </p>
                                            )}
                                            <div className="mt-1.5 flex flex-wrap gap-x-3.5 gap-y-1 text-[11px] text-subtle">
                                                {customer.email && (
                                                    <span className="inline-flex items-center gap-1"><Mail size={11} /> {customer.email}</span>
                                                )}
                                                {customer.phone && (
                                                    <span className="inline-flex items-center gap-1"><Phone size={11} /> {customer.phone}</span>
                                                )}
                                                {customer.city && (
                                                    <span className="inline-flex items-center gap-1"><MapPin size={11} /> {customer.city}</span>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex shrink-0 items-center gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() => handleEdit(customer)}
                                            title="Edit customer"
                                            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f4f2f7] text-muted transition hover:bg-ink hover:text-white cursor-pointer"
                                        >
                                            <Pencil size={13} />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => requestDelete(customer)}
                                            disabled={deletingId === customer.id}
                                            title="Delete customer"
                                            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#fdecef] text-[#c81e45] transition hover:bg-[#c81e45] hover:text-white disabled:opacity-50 cursor-pointer"
                                        >
                                            <Trash2 size={13} />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            <ConfirmModal
                open={Boolean(deleteTarget)}
                title="Delete customer?"
                description="This customer will be removed from your directory. Existing invoices won't be erased."
                itemName={deleteTarget ? `${deleteTarget.name}${deleteTarget.company_name ? ` · ${deleteTarget.company_name}` : ""}` : ""}
                confirmLabel="Delete customer"
                loading={Boolean(deletingId)}
                onConfirm={confirmDelete}
                onCancel={() => setDeleteTarget(null)}
            />
        </div>
    );
}

export default Customers;