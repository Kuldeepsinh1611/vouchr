import { useEffect, useState } from "react";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { useNavigate, useOutletContext, useParams } from "react-router-dom";
import { useToast } from "../../components/ToastContext";

import {
    createInvoice,
    getCustomers,
    getProducts,
    getInvoiceById,
    updateInvoice,
} from "../../services/api";
import { formatCurrency } from "../../utils/format";

function CreateInvoice() {
    const navigate = useNavigate();
    const toast = useToast();
    const { currency = "INR" } = useOutletContext() || {};
    const { id } = useParams();
    const isEditMode = Boolean(id);

    const [customers, setCustomers] = useState([]);
    const [products, setProducts] = useState([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const [customerId, setCustomerId] = useState("");
    const [issueDate, setIssueDate] = useState(
        new Date().toISOString().split("T")[0]
    );
    const [dueDate, setDueDate] = useState("");
    const [notes, setNotes] = useState("");
    const [terms, setTerms] = useState("");

    const [items, setItems] = useState([
        {
            product_id: "",
            description: "",
            quantity: 1,
            unit_price: 0,
            tax_rate: 0,
        },
    ]);

    useEffect(() => {
        const loadData = async () => {
            try {
                setLoading(true);
                setError("");

                const [customersResponse, productsResponse] =
                    await Promise.all([
                        getCustomers(),
                        getProducts(),
                    ]);

                setCustomers(customersResponse.data.customers || []);
                setProducts(productsResponse.data.products || []);

                if (isEditMode) {
                    const invoiceResponse = await getInvoiceById(id);
                    const invoice = invoiceResponse.data.invoice;

                    setCustomerId(String(invoice.customer_id));
                    setIssueDate(invoice.issue_date);
                    setDueDate(invoice.due_date || "");
                    setNotes(invoice.notes || "");
                    setTerms(invoice.terms || "");

                    setItems(
                        invoice.items.map((item) => ({
                            product_id: item.product_id || "",
                            description: item.description || "",
                            quantity: Number(item.quantity),
                            unit_price: Number(item.unit_price),
                            tax_rate: Number(item.tax_rate),
                        }))
                    );
                }
            } catch (error) {
                setError(error.message || "Failed to load invoice");
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, [id, isEditMode]);

    const updateItem = (index, field, value) => {
        setItems((currentItems) =>
            currentItems.map((item, itemIndex) =>
                itemIndex === index
                    ? { ...item, [field]: value }
                    : item
            )
        );
    };

    const addItem = () => {
        setItems((currentItems) => [
            ...currentItems,
            {
                product_id: "",
                description: "",
                quantity: 1,
                unit_price: 0,
                tax_rate: 0,
            },
        ]);
    };

    const removeItem = (index) => {
        if (items.length === 1) return;
        setItems((currentItems) =>
            currentItems.filter((_, itemIndex) => itemIndex !== index)
        );
    };

    const handleProductChange = (index, productId) => {
        const product = products.find(
            (item) => String(item.id) === String(productId)
        );

        if (!product) {
            updateItem(index, "product_id", "");
            return;
        }

        setItems((currentItems) =>
            currentItems.map((item, itemIndex) =>
                itemIndex === index
                    ? {
                        ...item,
                        product_id: product.id,
                        description: product.name,
                        unit_price: Number(product.price),
                        tax_rate: Number(product.tax_rate),
                    }
                    : item
            )
        );
    };

    const getItemSubtotal = (item) =>
        Number(item.quantity || 0) * Number(item.unit_price || 0);

    const getItemTax = (item) =>
        getItemSubtotal(item) * (Number(item.tax_rate || 0) / 100);

    const subtotal = items.reduce((total, item) => total + getItemSubtotal(item), 0);
    const taxAmount = items.reduce((total, item) => total + getItemTax(item), 0);
    const totalAmount = subtotal + taxAmount;

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");

        if (!customerId) {
            setError("Please select a customer");
            return;
        }
        if (!issueDate) {
            setError("Issue date is required");
            return;
        }

        for (const item of items) {
            if (!item.description.trim()) {
                setError("Every item needs a description");
                return;
            }
            if (Number(item.quantity) <= 0) {
                setError("Quantity must be greater than 0");
                return;
            }
            if (Number(item.unit_price) < 0) {
                setError("Unit price cannot be negative");
                return;
            }
            if (Number(item.tax_rate) < 0 || Number(item.tax_rate) > 100) {
                setError("Tax rate must be between 0 and 100");
                return;
            }
        }

        try {
            setSaving(true);
            const invoiceData = {
                customer_id: Number(customerId),
                issue_date: issueDate,
                due_date: dueDate || null,
                notes: notes || null,
                terms: terms || null,
                items: items.map((item) => ({
                    product_id: item.product_id ? Number(item.product_id) : null,
                    description: item.description,
                    quantity: Number(item.quantity),
                    unit_price: Number(item.unit_price),
                    tax_rate: Number(item.tax_rate),
                })),
            };

            if (isEditMode) {
                await updateInvoice(id, invoiceData);
                toast.success("Your invoice changes have been saved.", "Invoice updated");
                navigate(`/invoices/${id}`);
            } else {
                const res = await createInvoice(invoiceData);
                const invNum = res?.data?.invoice?.invoice_number;
                toast.success(
                    invNum ? `${invNum} created successfully.` : "New invoice created successfully.",
                    "Invoice created"
                );
                navigate("/invoices");
            }
        } catch (error) {
            const msg =
                error.message ||
                (isEditMode ? "Failed to update invoice" : "Failed to create invoice");
            setError(msg);
            toast.error(msg, isEditMode ? "Update failed" : "Create failed");
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="space-y-4">
                <div className="vouchr-card h-36 animate-pulse" />
                <div className="vouchr-card h-64 animate-pulse" />
            </div>
        );
    }

    return (
        <div className="w-full space-y-5 vouchr-fade-up">
            {/* Header */}
            <div className="flex items-center gap-3.5">
                <button
                    type="button"
                    onClick={() => navigate(isEditMode ? `/invoices/${id}` : "/invoices")}
                    className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/80 text-muted shadow-xs ring-1 ring-ink/[0.06] transition hover:bg-white hover:text-ink cursor-pointer"
                >
                    <ArrowLeft size={18} />
                </button>
                <div>
                    <h2 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
                        {isEditMode ? "Edit Invoice" : "Create Invoice"}
                    </h2>
                    <p className="text-xs text-muted">
                        {isEditMode ? "Update invoice details, line items, and terms." : "Build a GST-ready invoice for your customer."}
                    </p>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                {/* Left Column */}
                <div className="space-y-5 lg:col-span-8">
                    <div className="vouchr-card p-5 sm:p-6">
                        <h3 className="text-sm font-bold text-ink">Invoice Details</h3>
                        <div className="mt-4 grid gap-4 md:grid-cols-3">
                            <div>
                                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-muted">
                                    Customer *
                                </label>
                                <select
                                    value={customerId}
                                    onChange={(event) => setCustomerId(event.target.value)}
                                    className="vouchr-input"
                                >
                                    <option value="">Select customer</option>
                                    {customers.map((customer) => (
                                        <option key={customer.id} value={customer.id}>
                                            {customer.name}
                                            {customer.company_name ? ` — ${customer.company_name}` : ""}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-muted">
                                    Issue Date *
                                </label>
                                <input
                                    type="date"
                                    value={issueDate}
                                    onChange={(event) => setIssueDate(event.target.value)}
                                    className="vouchr-input"
                                />
                            </div>

                            <div>
                                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-muted">
                                    Due Date
                                </label>
                                <input
                                    type="date"
                                    value={dueDate}
                                    onChange={(event) => setDueDate(event.target.value)}
                                    className="vouchr-input"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Line Items */}
                    <div className="vouchr-card p-5 sm:p-6">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <h3 className="text-sm font-bold text-ink">Line Items</h3>
                                <p className="text-[11px] text-muted">Pick from your catalog or add a custom item.</p>
                            </div>
                            <button
                                type="button"
                                onClick={addItem}
                                className="vouchr-btn-secondary py-1.5 px-3.5 text-xs"
                            >
                                <Plus size={14} /> Add item
                            </button>
                        </div>

                        <div className="mt-5 space-y-3.5">
                            {items.map((item, index) => (
                                <div
                                    key={index}
                                    className="rounded-2xl border border-ink/[0.06] bg-[#faf8fc]/90 p-4"
                                >
                                    <div className="grid gap-3 md:grid-cols-12">
                                        <div className="md:col-span-4">
                                            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-subtle">
                                                Product
                                            </label>
                                            <select
                                                value={item.product_id}
                                                onChange={(e) => handleProductChange(index, e.target.value)}
                                                className="vouchr-input py-2 text-xs"
                                            >
                                                <option value="">Custom item</option>
                                                {products.map((product) => (
                                                    <option key={product.id} value={product.id}>
                                                        {product.name}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        <div className="md:col-span-8">
                                            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-subtle">
                                                Description
                                            </label>
                                            <input
                                                type="text"
                                                value={item.description}
                                                onChange={(e) => updateItem(index, "description", e.target.value)}
                                                placeholder="Item description"
                                                className="vouchr-input py-2 text-xs"
                                            />
                                        </div>

                                        <div className="md:col-span-3">
                                            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-subtle">
                                                Qty
                                            </label>
                                            <input
                                                type="number"
                                                min="0.01"
                                                step="0.01"
                                                value={item.quantity}
                                                onChange={(e) => updateItem(index, "quantity", e.target.value)}
                                                className="vouchr-input py-2 text-xs tabular-nums"
                                            />
                                        </div>

                                        <div className="md:col-span-4">
                                            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-subtle">
                                                Unit Price
                                            </label>
                                            <input
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                value={item.unit_price}
                                                onChange={(e) => updateItem(index, "unit_price", e.target.value)}
                                                className="vouchr-input py-2 text-xs tabular-nums"
                                            />
                                        </div>

                                        <div className="md:col-span-3">
                                            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-subtle">
                                                Tax %
                                            </label>
                                            <input
                                                type="number"
                                                min="0"
                                                max="100"
                                                step="0.01"
                                                value={item.tax_rate}
                                                onChange={(e) => updateItem(index, "tax_rate", e.target.value)}
                                                className="vouchr-input py-2 text-xs tabular-nums"
                                            />
                                        </div>

                                        <div className="flex items-end justify-end md:col-span-2">
                                            <button
                                                type="button"
                                                onClick={() => removeItem(index)}
                                                disabled={items.length === 1}
                                                className="flex h-9 w-9 items-center justify-center rounded-xl text-[#c81e45] transition hover:bg-[#fdecef] disabled:cursor-not-allowed disabled:opacity-30 cursor-pointer"
                                                title="Remove item"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </div>

                                    <div className="mt-3 flex items-center justify-end gap-2 border-t border-ink/[0.04] pt-2.5 text-xs">
                                        <span className="text-muted">Line total:</span>
                                        <span className="font-bold text-ink tabular-nums">
                                            {formatCurrency(getItemSubtotal(item) + getItemTax(item), currency)}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Additional Notes */}
                    <div className="vouchr-card p-5 sm:p-6">
                        <h3 className="text-sm font-bold text-ink">Additional Information</h3>
                        <div className="mt-4 grid gap-4 sm:grid-cols-2">
                            <div>
                                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-muted">
                                    Notes
                                </label>
                                <textarea
                                    rows="4"
                                    value={notes}
                                    onChange={(e) => setNotes(e.target.value)}
                                    placeholder="Thank you for your business..."
                                    className="vouchr-input resize-none"
                                />
                            </div>
                            <div>
                                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-muted">
                                    Terms & Conditions
                                </label>
                                <textarea
                                    rows="4"
                                    value={terms}
                                    onChange={(e) => setTerms(e.target.value)}
                                    placeholder="Payment due within 15 days..."
                                    className="vouchr-input resize-none"
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Sticky Summary */}
                <div className="lg:col-span-4">
                    <div className="vouchr-card vouchr-tint-peach sticky top-5 p-5 sm:p-6">
                        <h3 className="text-sm font-bold text-ink">Invoice Summary</h3>
                        <p className="text-[11px] text-muted">Live calculation across {items.length} item{items.length !== 1 ? "s" : ""}</p>

                        <div className="mt-5 space-y-3 text-sm">
                            <div className="flex justify-between">
                                <span className="text-muted">Subtotal</span>
                                <span className="font-semibold text-ink tabular-nums">{formatCurrency(subtotal, currency)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted">Tax</span>
                                <span className="font-semibold text-ink tabular-nums">{formatCurrency(taxAmount, currency)}</span>
                            </div>
                            <div className="border-t border-ink/[0.08] pt-4">
                                <div className="flex items-baseline justify-between">
                                    <span className="text-sm font-bold text-ink">Total due</span>
                                    <span className="text-2xl font-bold tracking-tight text-ink tabular-nums">
                                        {formatCurrency(totalAmount, currency)}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={saving}
                            className="vouchr-btn-primary mt-6 w-full py-3"
                        >
                            {saving
                                ? isEditMode ? "Updating Invoice..." : "Creating Invoice..."
                                : isEditMode ? "Update Invoice" : "Create Invoice"}
                        </button>

                        <button
                            type="button"
                            onClick={() => navigate(isEditMode ? `/invoices/${id}` : "/invoices")}
                            className="vouchr-btn-secondary mt-2.5 w-full py-2.5 text-xs"
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            </form>
        </div>
    );
}

export default CreateInvoice;