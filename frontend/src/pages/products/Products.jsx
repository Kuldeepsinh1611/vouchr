import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useOutletContext } from "react-router-dom";
import {
    Box,
    LayoutGrid,
    List,
    Pencil,
    Plus,
    Search,
    Sparkles,
    Trash2,
    X,
} from "lucide-react";

import {
    createProduct,
    getProducts,
    updateProduct,
    deleteProduct,
} from "../../services/api";
import { RoundedBarChart, Sparkline } from "../../components/Charts";
import ConfirmModal from "../../components/ConfirmModal";
import { useToast } from "../../components/ToastContext";
import { formatCompactCurrency, formatCurrency, getPastelBanner } from "../../utils/format";

const initialForm = {
    name: "",
    description: "",
    price: "",
    unit: "unit",
    tax_rate: "",
};

function Products() {
    const { currency = "INR" } = useOutletContext() || {};
    const toast = useToast();

    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [deletingId, setDeletingId] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);

    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [formData, setFormData] = useState(initialForm);
    const [viewMode, setViewMode] = useState("grid");
    const [searchTerm, setSearchTerm] = useState("");

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const loadProducts = async () => {
        try {
            setLoading(true);
            setError("");
            const response = await getProducts();
            setProducts(response.data.products || []);
        } catch (error) {
            const msg = error.message || "Failed to load products";
            setError(msg);
            toast.error(msg, "Load failed");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadProducts();

        const onDataChanged = (e) => {
            const entity = e?.detail?.entity;
            if (!entity || entity === "products") loadProducts();
        };
        window.addEventListener("vouchr:data-changed", onDataChanged);
        return () => window.removeEventListener("vouchr:data-changed", onDataChanged);
    }, []);

    const handleChange = (event) => {
        const { name, value } = event.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleEdit = (product) => {
        setEditingId(product.id);
        setFormData({
            name: product.name || "",
            description: product.description || "",
            price: product.price ?? "",
            unit: product.unit || "unit",
            tax_rate: product.tax_rate ?? "",
        });
        setShowForm(true);
        setError("");
        setSuccess("");
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (!formData.name.trim()) {
            setError("Product name is required");
            toast.warning("Product name is required.", "Missing field");
            return;
        }
        if (formData.price === "" || formData.price === null || Number(formData.price) < 0) {
            setError("Please enter a valid product price");
            toast.warning("Please enter a valid product price.", "Invalid price");
            return;
        }
        if (formData.tax_rate !== "" && (Number(formData.tax_rate) < 0 || Number(formData.tax_rate) > 100)) {
            setError("Tax rate must be between 0 and 100");
            toast.warning("Tax rate must be between 0 and 100.", "Invalid tax rate");
            return;
        }

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            const payload = {
                ...formData,
                price: Number(formData.price),
                tax_rate: formData.tax_rate === "" ? 0 : Number(formData.tax_rate),
            };

            if (editingId) {
                const response = await updateProduct(editingId, payload);
                setProducts((prev) =>
                    prev.map((p) => (p.id === editingId ? response.data.product : p))
                );
                setSuccess("Product updated successfully");
                toast.success(`${formData.name.trim()} has been updated.`, "Product updated");
            } else {
                const response = await createProduct(payload);
                setProducts((prev) => [response.data.product, ...prev]);
                setSuccess("Product added successfully");
                toast.success(`${formData.name.trim()} added to your catalog.`, "Product created");
            }

            setFormData(initialForm);
            setEditingId(null);
            setShowForm(false);
        } catch (error) {
            const msg = error.message || `Failed to ${editingId ? "update" : "create"} product`;
            setError(msg);
            toast.error(msg, editingId ? "Update failed" : "Create failed");
        } finally {
            setSaving(false);
        }
    };

    const requestDelete = (product) => {
        setDeleteTarget(product);
    };

    const confirmDelete = async () => {
        if (!deleteTarget) return;
        const target = deleteTarget;

        try {
            setDeletingId(target.id);
            setError("");
            setSuccess("");
            await deleteProduct(target.id);
            setProducts((prev) => prev.filter((p) => p.id !== target.id));
            setSuccess("Product deleted successfully");
            toast.success(`${target.name} has been removed.`, "Product deleted");
            setDeleteTarget(null);
        } catch (error) {
            const msg = error.message || "Failed to delete product";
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

    const filteredProducts = useMemo(() => {
        const q = searchTerm.trim().toLowerCase();
        if (!q) return products;
        return products.filter(
            (p) =>
                String(p.name || "").toLowerCase().includes(q) ||
                String(p.description || "").toLowerCase().includes(q) ||
                String(p.unit || "").toLowerCase().includes(q)
        );
    }, [products, searchTerm]);

    const insights = useMemo(() => {
        const avgPrice = products.length
            ? products.reduce((s, p) => s + Number(p.price || 0), 0) / products.length
            : 0;
        const avgTax = products.length
            ? products.reduce((s, p) => s + Number(p.tax_rate || 0), 0) / products.length
            : 0;
        const maxPrice = Math.max(...products.map((p) => Number(p.price || 0)), 1);

        const bars = products.slice(0, 8).map((p) => ({
            label: p.name.length > 10 ? `${p.name.slice(0, 9)}…` : p.name,
            value: Number(p.price || 0),
        }));

        const taxBuckets = [0, 5, 12, 18, 28].map((rate) => ({
            rate,
            count: products.filter((p) => Math.round(Number(p.tax_rate || 0)) === rate).length,
        }));

        return { avgPrice, avgTax, maxPrice, bars, taxBuckets };
    }, [products]);

    if (loading) {
        return (
            <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {[0, 1, 2, 3].map((i) => <div key={i} className="vouchr-card h-64 animate-pulse" />)}
                </div>
                <div className="vouchr-card h-56 animate-pulse" />
            </div>
        );
    }

    return (
        <div className="space-y-5 vouchr-fade-up">
            {/* Header */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
                        Products & Services
                    </h2>
                    <p className="text-xs text-muted">
                        {products.length} catalog item{products.length !== 1 ? "s" : ""} · avg price {formatCompactCurrency(insights.avgPrice, currency)} · avg tax {insights.avgTax.toFixed(1)}%
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <div className="relative w-full sm:w-52">
                        <Search size={14} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-subtle" />
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Search catalog..."
                            className="vouchr-input rounded-full py-2 pl-9 text-xs"
                        />
                    </div>

                    <div className="inline-flex rounded-full border border-ink/[0.06] bg-white/75 p-0.5">
                        <button
                            type="button"
                            onClick={() => setViewMode("grid")}
                            className={`rounded-full p-1.5 transition cursor-pointer ${viewMode === "grid" ? "bg-ink text-white" : "text-muted hover:text-ink"}`}
                            title="Grid view"
                        >
                            <LayoutGrid size={14} />
                        </button>
                        <button
                            type="button"
                            onClick={() => setViewMode("list")}
                            className={`rounded-full p-1.5 transition cursor-pointer ${viewMode === "list" ? "bg-ink text-white" : "text-muted hover:text-ink"}`}
                            title="List view"
                        >
                            <List size={14} />
                        </button>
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
                        Add Product
                    </button>
                </div>
            </div>

            {/* {error && (
                <div className="rounded-2xl border border-[#f5c2cf] bg-[#fdecef] px-4 py-3 text-xs font-medium text-[#c81e45]">
                    {error}
                </div>
            )}
            {success && (
                <div className="rounded-2xl border border-[#bce7d5] bg-[#e6f7ef] px-4 py-3 text-xs font-medium text-[#0f7d52]">
                    {success}
                </div>
            )} */}

            {/* Add/Edit Modal (Portaled to document.body so blur covers entire layout) */}
            {showForm &&
                createPortal(
                    <div
                        className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/30 p-4 backdrop-blur-md"
                        onClick={(e) => {
                            if (e.target === e.currentTarget) closeForm();
                        }}
                    >
                        <div className="vouchr-shell vouchr-fade-up max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[28px] p-6 sm:p-7">
                            <div className="mb-5 flex items-center justify-between">
                                <div>
                                    <h3 className="text-lg font-bold text-ink">
                                        {editingId ? "Edit Product" : "Add Product"}
                                    </h3>
                                    <p className="text-xs text-muted">
                                        {editingId ? "Update pricing, unit, or tax rate." : "Add a billable product or service."}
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
                                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                                    <div className="sm:col-span-2">
                                        <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-muted">
                                            Name *
                                        </label>
                                        <input
                                            type="text"
                                            name="name"
                                            value={formData.name}
                                            onChange={handleChange}
                                            placeholder="Website Development"
                                            className="vouchr-input"
                                        />
                                    </div>
                                    <div>
                                        <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-muted">
                                            Price *
                                        </label>
                                        <input
                                            type="number"
                                            name="price"
                                            min="0"
                                            step="0.01"
                                            value={formData.price}
                                            onChange={handleChange}
                                            placeholder="0.00"
                                            className="vouchr-input tabular-nums"
                                        />
                                    </div>
                                    <div>
                                        <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-muted">
                                            Unit
                                        </label>
                                        <input
                                            type="text"
                                            name="unit"
                                            value={formData.unit}
                                            onChange={handleChange}
                                            placeholder="unit / hr / project"
                                            className="vouchr-input"
                                        />
                                    </div>
                                    <div className="sm:col-span-2">
                                        <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-muted">
                                            Tax Rate (%)
                                        </label>
                                        <input
                                            type="number"
                                            name="tax_rate"
                                            min="0"
                                            max="100"
                                            step="0.01"
                                            value={formData.tax_rate}
                                            onChange={handleChange}
                                            placeholder="18"
                                            className="vouchr-input tabular-nums"
                                        />
                                    </div>
                                    <div className="sm:col-span-2">
                                        <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-muted">
                                            Description
                                        </label>
                                        <textarea
                                            name="description"
                                            value={formData.description}
                                            onChange={handleChange}
                                            rows={3}
                                            placeholder="Describe this product or service..."
                                            className="vouchr-input resize-none"
                                        />
                                    </div>
                                </div>

                                <div className="flex justify-end gap-2.5 pt-2">
                                    <button type="button" onClick={closeForm} className="vouchr-btn-secondary text-xs">
                                        Cancel
                                    </button>
                                    <button type="submit" disabled={saving} className="vouchr-btn-primary text-xs">
                                        {saving ? "Saving..." : editingId ? "Update Product" : "Save Product"}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>,
                    document.body
                )}

            {/* Empty State */}
            {filteredProducts.length === 0 ? (
                <div className="vouchr-card px-6 py-16 text-center">
                    <div className="mx-auto flex h-13 w-13 items-center justify-center rounded-2xl bg-[#f3eefe] text-[#5538a8]">
                        <Box size={24} />
                    </div>
                    <h3 className="mt-4 text-base font-bold text-ink">
                        {products.length === 0 ? "No products yet" : "No matching products"}
                    </h3>
                    <p className="mx-auto mt-1 max-w-sm text-xs text-muted">
                        Add reusable products and services to auto-fill prices and tax rates on invoices.
                    </p>
                    {products.length === 0 && (
                        <button
                            type="button"
                            onClick={() => {
                                setShowForm(true);
                                setFormData(initialForm);
                                setEditingId(null);
                            }}
                            className="vouchr-btn-primary mt-5 text-xs"
                        >
                            <Plus size={14} /> Add first product
                        </button>
                    )}
                </div>
            ) : viewMode === "grid" ? (
                /* Starloom-style 4-column Pastel Product Cards */
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {filteredProducts.map((product, idx) => {
                        const pricePct = Math.max((Number(product.price || 0) / insights.maxPrice) * 100, 12);
                        const taxVal = Number(product.tax_rate || 0);
                        return (
                            <div
                                key={product.id}
                                className="vouchr-card vouchr-card-hover group flex flex-col overflow-hidden"
                            >
                                {/* Pastel Banner Header */}
                                <div className={`relative flex h-28 items-center justify-center bg-gradient-to-br ${getPastelBanner(idx)} p-4`}>
                                    <span className="absolute left-3 top-3 rounded-full bg-white/80 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-ink backdrop-blur-xs">
                                        {product.unit || "unit"}
                                    </span>
                                    <span className="absolute right-3 top-3 rounded-full bg-ink/85 px-2.5 py-0.5 text-[10px] font-semibold text-white">
                                        GST {taxVal}%
                                    </span>
                                    <div className="flex h-13 w-13 items-center justify-center rounded-2xl bg-white/85 text-ink shadow-md backdrop-blur-sm transition-transform duration-300 group-hover:scale-105">
                                        <Box size={23} strokeWidth={1.8} />
                                    </div>
                                </div>

                                <div className="flex flex-1 flex-col justify-between p-4">
                                    <div>
                                        <div className="flex items-start justify-between gap-2">
                                            <h3 className="line-clamp-1 text-sm font-bold text-ink">
                                                {product.name}
                                            </h3>
                                            <span className="shrink-0 text-sm font-bold text-ink tabular-nums">
                                                {formatCompactCurrency(product.price, currency)}
                                            </span>
                                        </div>
                                        <p className="mt-1 line-clamp-2 min-h-[32px] text-[11px] leading-relaxed text-muted">
                                            {product.description || "Ready to add directly to any customer invoice."}
                                        </p>
                                    </div>

                                    <div className="mt-4 space-y-3">
                                        <div>
                                            <div className="mb-1 flex items-center justify-between text-[10px] font-medium text-subtle">
                                                <span>Relative price tier</span>
                                                <span className="tabular-nums">{formatCurrency(product.price, currency, 0)}</span>
                                            </div>
                                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink/[0.06]">
                                                <div
                                                    className="h-full rounded-full bg-ink transition-all duration-500"
                                                    style={{ width: `${pricePct}%` }}
                                                />
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between border-t border-ink/[0.05] pt-3">
                                            <div className="w-20">
                                                <Sparkline
                                                    data={[idx + 2, idx + 4, idx + 3, idx + 6, idx + 5, idx + 8]}
                                                    color="#7c6cf0"
                                                    height={22}
                                                    showDot={false}
                                                />
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => handleEdit(product)}
                                                    className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f4f2f7] text-muted transition hover:bg-ink hover:text-white cursor-pointer"
                                                    title="Edit product"
                                                >
                                                    <Pencil size={13} />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => requestDelete(product)}
                                                    disabled={deletingId === product.id}
                                                    className="flex h-8 w-8 items-center justify-center rounded-full bg-[#fdecef] text-[#c81e45] transition hover:bg-[#c81e45] hover:text-white disabled:opacity-50 cursor-pointer"
                                                    title="Delete product"
                                                >
                                                    <Trash2 size={13} />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : (
                <div className="vouchr-card overflow-hidden">
                    <div className="divide-y divide-ink/[0.05]">
                        {filteredProducts.map((product, idx) => (
                            <div
                                key={product.id}
                                className="flex flex-col gap-3 px-5 py-4 transition hover:bg-white/75 sm:flex-row sm:items-center sm:justify-between"
                            >
                                <div className="flex min-w-0 items-center gap-3.5">
                                    <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${getPastelBanner(idx)} text-ink`}>
                                        <Box size={18} />
                                    </div>
                                    <div className="min-w-0">
                                        <h3 className="truncate text-sm font-bold text-ink">{product.name}</h3>
                                        <p className="truncate text-xs text-muted">{product.description || "Billable item"}</p>
                                    </div>
                                </div>
                                <div className="flex items-center justify-between gap-4 sm:justify-end">
                                    <div className="flex items-center gap-2">
                                        <span className="rounded-full bg-[#f4f2f7] px-2.5 py-1 text-[11px] font-semibold text-muted">
                                            GST {Number(product.tax_rate || 0)}%
                                        </span>
                                        <span className="text-sm font-bold text-ink tabular-nums">
                                            {formatCurrency(product.price, currency)}
                                            <span className="text-[11px] font-normal text-muted"> / {product.unit}</span>
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() => handleEdit(product)}
                                            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f4f2f7] text-muted transition hover:bg-ink hover:text-white cursor-pointer"
                                        >
                                            <Pencil size={13} />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => requestDelete(product)}
                                            disabled={deletingId === product.id}
                                            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#fdecef] text-[#c81e45] transition hover:bg-[#c81e45] hover:text-white cursor-pointer"
                                        >
                                            <Trash2 size={13} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Bottom Insights Row (Starloom Products style) */}
            {products.length > 0 && (
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                    <div className="vouchr-card p-5 sm:p-6 lg:col-span-7">
                        <div className="mb-4 flex items-center justify-between">
                            <div>
                                <h3 className="text-sm font-bold text-ink">Pricing overview</h3>
                                <p className="text-[11px] text-muted">Base price comparison across catalog items</p>
                            </div>
                            <span className="text-xs font-bold text-ink tabular-nums">
                                Avg {formatCompactCurrency(insights.avgPrice, currency)}
                            </span>
                        </div>
                        <RoundedBarChart
                            data={insights.bars}
                            height={150}
                            formatValue={(v) => formatCompactCurrency(v, currency)}
                        />
                    </div>

                    <div className="vouchr-card vouchr-tint-lavender flex flex-col justify-between p-5 sm:p-6 lg:col-span-5">
                        <div className="flex items-start justify-between">
                            <div>
                                <h3 className="text-sm font-bold text-ink">Tax tier mix</h3>
                                <p className="text-[11px] text-muted">Catalog items grouped by GST slab</p>
                            </div>
                            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-white/80 text-[#5538a8]">
                                <Sparkles size={14} />
                            </span>
                        </div>
                        <div className="mt-4 space-y-2.5">
                            {insights.taxBuckets.map((b) => {
                                const pct = products.length ? Math.round((b.count / products.length) * 100) : 0;
                                return (
                                    <div key={b.rate} className="flex items-center gap-3 text-xs">
                                        <span className="w-14 shrink-0 font-semibold text-ink tabular-nums">{b.rate}% GST</span>
                                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/75">
                                            <div
                                                className="h-full rounded-full bg-[#6d28d9] transition-all duration-500"
                                                style={{ width: `${pct}%` }}
                                            />
                                        </div>
                                        <span className="w-10 text-right font-semibold text-muted tabular-nums">{b.count}</span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}

            <ConfirmModal
                open={Boolean(deleteTarget)}
                title="Delete product?"
                description="This item will be removed from your catalog. Previous invoices keep their saved line items."
                itemName={deleteTarget ? `${deleteTarget.name} · GST ${Number(deleteTarget.tax_rate || 0)}%` : ""}
                confirmLabel="Delete product"
                loading={Boolean(deletingId)}
                onConfirm={confirmDelete}
                onCancel={() => setDeleteTarget(null)}
            />
        </div>
    );
}

export default Products;