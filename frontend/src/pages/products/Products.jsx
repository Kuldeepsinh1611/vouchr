import { useEffect, useState } from "react";
import {
    Box,
    DollarSign,
    FileText,
    Pencil,
    Plus,
    Trash2,
    X,
} from "lucide-react";

import {
    createProduct,
    getProducts,
    updateProduct,
    deleteProduct,
} from "../../services/api";

const initialForm = {
    name: "",
    description: "",
    price: "",
    unit: "unit",
    tax_rate: "",
};

function Products() {
    const [products, setProducts] = useState([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [deletingId, setDeletingId] = useState(null);

    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);

    const [formData, setFormData] = useState(initialForm);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const loadProducts = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getProducts();

            setProducts(response.data.products || []);
        } catch (error) {
            setError(error.message || "Failed to load products");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadProducts();
    }, []);

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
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
            return;
        }

        if (
            formData.price === "" ||
            formData.price === null ||
            Number(formData.price) < 0
        ) {
            setError("Please enter a valid product price");
            return;
        }

        if (
            formData.tax_rate !== "" &&
            (Number(formData.tax_rate) < 0 ||
                Number(formData.tax_rate) > 100)
        ) {
            setError("Tax rate must be between 0 and 100");
            return;
        }

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            const payload = {
                ...formData,
                price: Number(formData.price),
                tax_rate:
                    formData.tax_rate === ""
                        ? 0
                        : Number(formData.tax_rate),
            };

            if (editingId) {
                const response = await updateProduct(
                    editingId,
                    payload
                );

                setProducts((prev) =>
                    prev.map((product) =>
                        product.id === editingId
                            ? response.data.product
                            : product
                    )
                );

                setSuccess("Product updated successfully");
            } else {
                const response = await createProduct(payload);

                setProducts((prev) => [
                    response.data.product,
                    ...prev,
                ]);

                setSuccess("Product added successfully");
            }

            setFormData(initialForm);
            setEditingId(null);
            setShowForm(false);
        } catch (error) {
            setError(
                error.message ||
                `Failed to ${editingId ? "update" : "create"
                } product`
            );
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this product?"
        );

        if (!confirmed) {
            return;
        }

        try {
            setDeletingId(id);
            setError("");
            setSuccess("");

            await deleteProduct(id);

            setProducts((prev) =>
                prev.filter((product) => product.id !== id)
            );

            setSuccess("Product deleted successfully");
        } catch (error) {
            setError(error.message || "Failed to delete product");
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

    const formatPrice = (price) => {
        return Number(price || 0).toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        });
    };

    return (
        <div className="min-h-full bg-cream">
            <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
                {/* Header */}
                <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-black text-yellow">
                            <Box size={21} />
                        </div>

                        <div>
                            <h1 className="text-2xl font-bold tracking-tight text-ink">
                                Products & Services
                            </h1>

                            <p className="mt-1 text-sm text-muted">
                                Manage the products and services you
                                bill your customers for.
                            </p>
                        </div>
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
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-black px-5 py-3 text-sm font-semibold text-white transition hover:bg-dark"
                    >
                        <Plus size={18} />
                        Add Product
                    </button>
                </div>

                {/* Messages */}
                {error && (
                    <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-danger">
                        {error}
                    </div>
                )}

                {success && (
                    <div className="mb-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-success">
                        {success}
                    </div>
                )}

                {/* Form */}
                {showForm && (
                    <div className="mb-6 rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
                        <div className="mb-5 flex items-center justify-between">
                            <div>
                                <h2 className="text-lg font-bold text-ink">
                                    {editingId
                                        ? "Edit Product"
                                        : "Add Product"}
                                </h2>

                                <p className="mt-1 text-sm text-muted">
                                    {editingId
                                        ? "Update your product or service information."
                                        : "Add something you sell or bill your customers for."}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={closeForm}
                                className="rounded-lg p-2 text-muted transition hover:bg-cream hover:text-ink"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit}>
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                {/* Name */}
                                <div>
                                    <label className="mb-1.5 block text-sm font-medium text-ink">
                                        Name *
                                    </label>

                                    <input
                                        type="text"
                                        name="name"
                                        value={formData.name}
                                        onChange={handleChange}
                                        placeholder="Website Development"
                                        className="w-full rounded-xl border border-border bg-cream px-4 py-3 text-sm text-ink outline-none transition placeholder:text-subtle focus:border-yellow focus:ring-2 focus:ring-yellow-light"
                                    />
                                </div>

                                {/* Unit */}
                                <div>
                                    <label className="mb-1.5 block text-sm font-medium text-ink">
                                        Unit
                                    </label>

                                    <input
                                        type="text"
                                        name="unit"
                                        value={formData.unit}
                                        onChange={handleChange}
                                        placeholder="unit"
                                        className="w-full rounded-xl border border-border bg-cream px-4 py-3 text-sm text-ink outline-none transition placeholder:text-subtle focus:border-yellow focus:ring-2 focus:ring-yellow-light"
                                    />
                                </div>

                                {/* Price */}
                                <div>
                                    <label className="mb-1.5 block text-sm font-medium text-ink">
                                        Price *
                                    </label>

                                    <div className="relative">
                                        <DollarSign
                                            size={17}
                                            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                                        />

                                        <input
                                            type="number"
                                            name="price"
                                            min="0"
                                            step="0.01"
                                            value={formData.price}
                                            onChange={handleChange}
                                            placeholder="0.00"
                                            className="w-full rounded-xl border border-border bg-cream py-3 pl-10 pr-4 text-sm text-ink outline-none transition placeholder:text-subtle focus:border-yellow focus:ring-2 focus:ring-yellow-light"
                                        />
                                    </div>
                                </div>

                                {/* Tax */}
                                <div>
                                    <label className="mb-1.5 block text-sm font-medium text-ink">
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
                                        className="w-full rounded-xl border border-border bg-cream px-4 py-3 text-sm text-ink outline-none transition placeholder:text-subtle focus:border-yellow focus:ring-2 focus:ring-yellow-light"
                                    />
                                </div>

                                {/* Description */}
                                <div className="md:col-span-2">
                                    <label className="mb-1.5 block text-sm font-medium text-ink">
                                        Description
                                    </label>

                                    <textarea
                                        name="description"
                                        value={formData.description}
                                        onChange={handleChange}
                                        rows={3}
                                        placeholder="Describe this product or service..."
                                        className="w-full resize-none rounded-xl border border-border bg-cream px-4 py-3 text-sm text-ink outline-none transition placeholder:text-subtle focus:border-yellow focus:ring-2 focus:ring-yellow-light"
                                    />
                                </div>
                            </div>

                            <div className="mt-5 flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={closeForm}
                                    className="rounded-xl border border-border px-5 py-3 text-sm font-semibold text-ink transition hover:bg-cream"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="rounded-xl bg-black px-5 py-3 text-sm font-semibold text-white transition hover:bg-dark disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {saving
                                        ? "Saving..."
                                        : editingId
                                            ? "Update Product"
                                            : "Save Product"}
                                </button>
                            </div>
                        </form>
                    </div>
                )}

                {/* Product List */}
                <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
                    <div className="border-b border-border px-5 py-4">
                        <h2 className="font-semibold text-ink">
                            All Products & Services
                        </h2>

                        <p className="mt-1 text-xs text-muted">
                            {products.length} item
                            {products.length !== 1 ? "s" : ""}
                        </p>
                    </div>

                    {loading ? (
                        <div className="flex min-h-60 items-center justify-center">
                            <p className="text-sm text-muted">
                                Loading products...
                            </p>
                        </div>
                    ) : products.length === 0 ? (
                        <div className="flex min-h-72 flex-col items-center justify-center px-6 text-center">
                            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-yellow-light text-ink">
                                <Box size={25} />
                            </div>

                            <h3 className="text-base font-semibold text-ink">
                                No products yet
                            </h3>

                            <p className="mt-1 max-w-sm text-sm text-muted">
                                Add your first product or service to use
                                it on invoices.
                            </p>

                            <button
                                type="button"
                                onClick={() => {
                                    setShowForm(true);
                                    setFormData(initialForm);
                                    setEditingId(null);
                                }}
                                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-black px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-dark"
                            >
                                <Plus size={17} />
                                Add Product
                            </button>
                        </div>
                    ) : (
                        <div className="divide-y divide-border">
                            {products.map((product) => (
                                <div
                                    key={product.id}
                                    className="flex flex-col gap-4 px-5 py-5 transition hover:bg-cream/50 sm:flex-row sm:items-center sm:justify-between"
                                >
                                    <div className="flex min-w-0 items-start gap-4">
                                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-yellow-light text-ink">
                                            <Box size={19} />
                                        </div>

                                        <div className="min-w-0">
                                            <h3 className="font-semibold text-ink">
                                                {product.name}
                                            </h3>

                                            {product.description && (
                                                <div className="mt-1 flex items-start gap-1.5 text-sm text-muted">
                                                    <FileText
                                                        size={14}
                                                        className="mt-0.5 shrink-0"
                                                    />

                                                    <span className="line-clamp-2">
                                                        {
                                                            product.description
                                                        }
                                                    </span>
                                                </div>
                                            )}

                                            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
                                                <span className="font-semibold text-ink">
                                                    ₹
                                                    {formatPrice(
                                                        product.price
                                                    )}
                                                </span>

                                                <span>
                                                    / {product.unit}
                                                </span>

                                                <span>
                                                    Tax:{" "}
                                                    {Number(
                                                        product.tax_rate || 0
                                                    )}
                                                    %
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex shrink-0 items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleEdit(product)
                                            }
                                            title="Edit product"
                                            className="rounded-lg border border-border p-2.5 text-muted transition hover:border-yellow hover:bg-yellow-light hover:text-ink"
                                        >
                                            <Pencil size={17} />
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleDelete(product.id)
                                            }
                                            disabled={
                                                deletingId === product.id
                                            }
                                            title="Delete product"
                                            className="rounded-lg border border-red-200 p-2.5 text-danger transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            <Trash2 size={17} />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default Products;