import { useEffect, useState } from "react";
import {
    ArrowLeft,
    FileText,
    Plus,
    Trash2,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

import {
    createInvoice,
    getCustomers,
    getProducts,
    getInvoiceById,
    updateInvoice,
} from "../../services/api";
import Loader from "../../components/Loader";

function CreateInvoice() {
    const navigate = useNavigate();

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

                setCustomers(customersResponse.data.customers);
                setProducts(productsResponse.data.products);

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
                setError(
                    error.message || "Failed to load invoice"
                );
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
                    ? {
                        ...item,
                        [field]: value,
                    }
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
        if (items.length === 1) {
            return;
        }

        setItems((currentItems) =>
            currentItems.filter(
                (_, itemIndex) => itemIndex !== index
            )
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

    const getItemSubtotal = (item) => {
        return (
            Number(item.quantity || 0) *
            Number(item.unit_price || 0)
        );
    };

    const getItemTax = (item) => {
        return (
            getItemSubtotal(item) *
            (Number(item.tax_rate || 0) / 100)
        );
    };

    const subtotal = items.reduce(
        (total, item) => total + getItemSubtotal(item),
        0
    );

    const taxAmount = items.reduce(
        (total, item) => total + getItemTax(item),
        0
    );

    const totalAmount = subtotal + taxAmount;

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2,
        }).format(Number(amount || 0));
    };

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

            if (
                Number(item.tax_rate) < 0 ||
                Number(item.tax_rate) > 100
            ) {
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
                    product_id: item.product_id
                        ? Number(item.product_id)
                        : null,
                    description: item.description,
                    quantity: Number(item.quantity),
                    unit_price: Number(item.unit_price),
                    tax_rate: Number(item.tax_rate),
                })),
            };

            const response = isEditMode
                ? await updateInvoice(id, invoiceData)
                : await createInvoice(invoiceData);

            navigate(
                isEditMode ? `/invoices/${id}` : "/invoices"
            );
        } catch (error) {
            setError(
                error.message ||
                (isEditMode
                    ? "Failed to update invoice"
                    : "Failed to create invoice")
            );
        } finally {
            setSaving(false);
        }
    };

    const inputClass =
        "w-full rounded-xl border border-border bg-cream px-4 py-3 text-sm text-ink outline-none transition placeholder:text-subtle focus:border-yellow-dark focus:bg-white focus:ring-4 focus:ring-yellow-light";

    const labelClass =
        "mb-2 block text-sm font-semibold text-ink";

    const smallInputClass =
        "w-full rounded-xl border border-border bg-white px-3 py-2.5 text-sm text-ink outline-none transition placeholder:text-subtle focus:border-yellow-dark focus:ring-4 focus:ring-yellow-light";

    if (loading) {
        return <Loader fullScreen />;
    }

    return (
        <div className="mx-auto max-w-6xl space-y-6">
            {/* Header */}
            <div className="flex items-start gap-3 sm:items-center">
                <button
                    type="button"
                    onClick={() => navigate("/invoices")}
                    aria-label="Back to invoices"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-white text-muted shadow-sm transition hover:border-border-dark hover:bg-cream hover:text-ink"
                >
                    <ArrowLeft size={19} />
                </button>

                <div>
                    <p className="mb-0.5 text-xs font-bold uppercase tracking-[0.16em] text-yellow-dark">
                        Billing
                    </p>

                    <h1 className="text-2xl font-bold tracking-tight text-ink">
                        {isEditMode
                            ? "Edit Invoice"
                            : "Create Invoice"}
                    </h1>

                    <p className="mt-1 text-sm text-muted">
                        {isEditMode
                            ? "Update an invoice for your customer."
                            : "Create a new invoice for your customer."}
                    </p>
                </div>
            </div>

            {/* Error */}
            {error && (
                <div className="rounded-xl border border-danger/20 bg-danger/5 px-4 py-3 text-sm leading-5 text-danger">
                    {error}
                </div>
            )}

            <form
                onSubmit={handleSubmit}
                className="space-y-6"
            >
                {/* Invoice Details */}
                <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
                    <div className="h-1 bg-gradient-to-r from-yellow-dark via-yellow to-yellow-light" />

                    <div className="p-5 sm:p-6">
                        <div className="mb-6 flex items-start gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-yellow-light text-ink">
                                <FileText size={19} />
                            </div>

                            <div>
                                <h2 className="text-lg font-bold text-ink">
                                    Invoice Details
                                </h2>

                                <p className="mt-1 text-sm text-muted">
                                    Choose the customer and invoice
                                    dates.
                                </p>
                            </div>
                        </div>

                        <div className="grid gap-5 md:grid-cols-3">
                            <div>
                                <label
                                    htmlFor="invoice-customer"
                                    className={labelClass}
                                >
                                    Customer
                                </label>

                                <select
                                    id="invoice-customer"
                                    value={customerId}
                                    onChange={(event) =>
                                        setCustomerId(
                                            event.target.value
                                        )
                                    }
                                    className={inputClass}
                                >
                                    <option value="">
                                        Select customer
                                    </option>

                                    {customers.map((customer) => (
                                        <option
                                            key={customer.id}
                                            value={customer.id}
                                        >
                                            {customer.name}
                                            {customer.company_name
                                                ? ` - ${customer.company_name}`
                                                : ""}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label
                                    htmlFor="invoice-issue-date"
                                    className={labelClass}
                                >
                                    Issue Date
                                </label>

                                <input
                                    id="invoice-issue-date"
                                    type="date"
                                    value={issueDate}
                                    onChange={(event) =>
                                        setIssueDate(
                                            event.target.value
                                        )
                                    }
                                    className={inputClass}
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="invoice-due-date"
                                    className={labelClass}
                                >
                                    Due Date
                                </label>

                                <input
                                    id="invoice-due-date"
                                    type="date"
                                    value={dueDate}
                                    onChange={(event) =>
                                        setDueDate(
                                            event.target.value
                                        )
                                    }
                                    className={inputClass}
                                />
                            </div>
                        </div>
                    </div>
                </section>

                {/* Items */}
                <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
                    <div className="p-5 sm:p-6">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <h2 className="text-lg font-bold text-ink">
                                    Invoice Items
                                </h2>

                                <p className="mt-1 text-sm text-muted">
                                    Add products or custom invoice
                                    items.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={addItem}
                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-dark"
                            >
                                <Plus
                                    size={17}
                                    className="text-yellow"
                                />
                                Add Item
                            </button>
                        </div>

                        <div className="mt-6 space-y-4">
                            {items.map((item, index) => (
                                <div
                                    key={index}
                                    className="rounded-2xl border border-border bg-cream p-4 sm:p-5"
                                >
                                    <div className="mb-4 flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-yellow-light text-xs font-bold text-ink">
                                                {index + 1}
                                            </span>

                                            <span className="text-sm font-semibold text-ink">
                                                Item {index + 1}
                                            </span>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                removeItem(index)
                                            }
                                            disabled={
                                                items.length === 1
                                            }
                                            title="Remove item"
                                            className="rounded-lg border border-danger/20 p-2 text-danger transition hover:bg-danger/5 disabled:cursor-not-allowed disabled:opacity-30"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>

                                    <div className="grid gap-4 lg:grid-cols-[1.1fr_1.5fr_0.7fr_1fr_0.7fr]">
                                        <div>
                                            <label
                                                htmlFor={`product-${index}`}
                                                className="mb-2 block text-xs font-semibold text-muted"
                                            >
                                                Product
                                            </label>

                                            <select
                                                id={`product-${index}`}
                                                value={
                                                    item.product_id
                                                }
                                                onChange={(event) =>
                                                    handleProductChange(
                                                        index,
                                                        event.target
                                                            .value
                                                    )
                                                }
                                                className={smallInputClass}
                                            >
                                                <option value="">
                                                    Custom item
                                                </option>

                                                {products.map(
                                                    (product) => (
                                                        <option
                                                            key={
                                                                product.id
                                                            }
                                                            value={
                                                                product.id
                                                            }
                                                        >
                                                            {
                                                                product.name
                                                            }
                                                        </option>
                                                    )
                                                )}
                                            </select>
                                        </div>

                                        <div>
                                            <label
                                                htmlFor={`description-${index}`}
                                                className="mb-2 block text-xs font-semibold text-muted"
                                            >
                                                Description
                                            </label>

                                            <input
                                                id={`description-${index}`}
                                                type="text"
                                                value={
                                                    item.description
                                                }
                                                onChange={(event) =>
                                                    updateItem(
                                                        index,
                                                        "description",
                                                        event.target
                                                            .value
                                                    )
                                                }
                                                placeholder="Item description"
                                                className={smallInputClass}
                                            />
                                        </div>

                                        <div>
                                            <label
                                                htmlFor={`quantity-${index}`}
                                                className="mb-2 block text-xs font-semibold text-muted"
                                            >
                                                Quantity
                                            </label>

                                            <input
                                                id={`quantity-${index}`}
                                                type="number"
                                                min="0.01"
                                                step="0.01"
                                                value={
                                                    item.quantity
                                                }
                                                onChange={(event) =>
                                                    updateItem(
                                                        index,
                                                        "quantity",
                                                        event.target
                                                            .value
                                                    )
                                                }
                                                className={smallInputClass}
                                            />
                                        </div>

                                        <div>
                                            <label
                                                htmlFor={`price-${index}`}
                                                className="mb-2 block text-xs font-semibold text-muted"
                                            >
                                                Unit Price
                                            </label>

                                            <input
                                                id={`price-${index}`}
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                value={
                                                    item.unit_price
                                                }
                                                onChange={(event) =>
                                                    updateItem(
                                                        index,
                                                        "unit_price",
                                                        event.target
                                                            .value
                                                    )
                                                }
                                                className={smallInputClass}
                                            />
                                        </div>

                                        <div>
                                            <label
                                                htmlFor={`tax-${index}`}
                                                className="mb-2 block text-xs font-semibold text-muted"
                                            >
                                                Tax %
                                            </label>

                                            <input
                                                id={`tax-${index}`}
                                                type="number"
                                                min="0"
                                                max="100"
                                                step="0.01"
                                                value={
                                                    item.tax_rate
                                                }
                                                onChange={(event) =>
                                                    updateItem(
                                                        index,
                                                        "tax_rate",
                                                        event.target
                                                            .value
                                                    )
                                                }
                                                className={smallInputClass}
                                            />
                                        </div>
                                    </div>

                                    <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
                                        <span className="text-xs font-medium uppercase tracking-wide text-muted">
                                            Item Total
                                        </span>

                                        <span className="text-sm font-bold text-ink">
                                            {formatCurrency(
                                                getItemSubtotal(
                                                    item
                                                ) +
                                                getItemTax(
                                                    item
                                                )
                                            )}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Additional Information + Summary */}
                <div className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
                    {/* Additional Information */}
                    <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
                        <div className="p-5 sm:p-6">
                            <h2 className="text-lg font-bold text-ink">
                                Additional Information
                            </h2>

                            <p className="mt-1 text-sm text-muted">
                                Add optional notes and payment terms.
                            </p>

                            <div className="mt-6 space-y-5">
                                <div>
                                    <label
                                        htmlFor="invoice-notes"
                                        className={labelClass}
                                    >
                                        Notes
                                    </label>

                                    <textarea
                                        id="invoice-notes"
                                        rows="5"
                                        value={notes}
                                        onChange={(event) =>
                                            setNotes(
                                                event.target.value
                                            )
                                        }
                                        placeholder="Add a note for your customer..."
                                        className={`${inputClass} resize-none`}
                                    />
                                </div>

                                <div>
                                    <label
                                        htmlFor="invoice-terms"
                                        className={labelClass}
                                    >
                                        Terms & Conditions
                                    </label>

                                    <textarea
                                        id="invoice-terms"
                                        rows="5"
                                        value={terms}
                                        onChange={(event) =>
                                            setTerms(
                                                event.target.value
                                            )
                                        }
                                        placeholder="Payment terms, conditions..."
                                        className={`${inputClass} resize-none`}
                                    />
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Summary */}
                    <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
                        <div className="h-1 bg-yellow" />

                        <div className="p-5 sm:p-6">
                            <div>
                                <p className="text-xs font-bold uppercase tracking-[0.16em] text-yellow-dark">
                                    Invoice Summary
                                </p>

                                <h2 className="mt-1 text-lg font-bold text-ink">
                                    Total Amount
                                </h2>
                            </div>

                            <div className="mt-6 rounded-2xl bg-cream p-5">
                                <div className="space-y-4">
                                    <div className="flex justify-between text-sm">
                                        <span className="text-muted">
                                            Subtotal
                                        </span>

                                        <span className="font-medium text-ink">
                                            {formatCurrency(
                                                subtotal
                                            )}
                                        </span>
                                    </div>

                                    <div className="flex justify-between text-sm">
                                        <span className="text-muted">
                                            Tax
                                        </span>

                                        <span className="font-medium text-ink">
                                            {formatCurrency(
                                                taxAmount
                                            )}
                                        </span>
                                    </div>

                                    <div className="border-t border-border pt-4">
                                        <div className="flex items-end justify-between gap-4">
                                            <span className="text-base font-semibold text-ink">
                                                Total
                                            </span>

                                            <span className="text-2xl font-bold tracking-tight text-ink">
                                                {formatCurrency(
                                                    totalAmount
                                                )}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={saving}
                                className="mt-5 w-full rounded-xl bg-ink px-4 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-dark disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {saving
                                    ? isEditMode
                                        ? "Updating Invoice..."
                                        : "Creating Invoice..."
                                    : isEditMode
                                        ? "Update Invoice"
                                        : "Create Invoice"}
                            </button>

                            <p className="mt-3 text-center text-xs leading-5 text-muted">
                                Review the invoice details before
                                submitting.
                            </p>
                        </div>
                    </section>
                </div>
            </form>
        </div>
    );
}

export default CreateInvoice;