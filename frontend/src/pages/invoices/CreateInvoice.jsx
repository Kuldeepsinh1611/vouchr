import { useEffect, useState } from "react";
import {
    ArrowLeft,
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
            }

            const response = isEditMode ?
                await updateInvoice(id, invoiceData) :
                await createInvoice(invoiceData);

            navigate(isEditMode ? `/invoices/${id}` : "/invoices");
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

    if (loading) {
        return (
            <div className="flex min-h-[400px] items-center justify-center">
                <p className="text-sm text-muted">
                    Loading...
                </p>
            </div>
        );
    }

    return (
        <div className="mx-auto max-w-6xl space-y-6">
            <div className="flex items-center gap-4">
                <button
                    type="button"
                    onClick={() => navigate("/invoices")}
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-white text-muted transition hover:text-ink"
                >
                    <ArrowLeft size={18} />
                </button>

                <div>
                    <h1 className="text-2xl font-bold text-ink">
                        {isEditMode ? "Edit Invoice" : "Create Invoice"}
                    </h1>

                    <p className="mt-1 text-sm text-muted">
                        {isEditMode ? "Update an invoice for your customer." : "Create a new invoice for your customer."}
                    </p>
                </div>
            </div>

            {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-danger">
                    {error}
                </div>
            )}

            <form
                onSubmit={handleSubmit}
                className="space-y-6"
            >
                <div className="rounded-2xl border border-border bg-white p-6">
                    <h2 className="text-base font-semibold text-ink">
                        Invoice Details
                    </h2>

                    <div className="mt-5 grid gap-5 md:grid-cols-3">
                        <div>
                            <label className="mb-2 block text-sm font-medium text-ink">
                                Customer
                            </label>

                            <select
                                value={customerId}
                                onChange={(event) =>
                                    setCustomerId(
                                        event.target.value
                                    )
                                }
                                className="w-full rounded-xl border border-border bg-white px-3 py-2.5 text-sm outline-none focus:border-ink"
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
                            <label className="mb-2 block text-sm font-medium text-ink">
                                Issue Date
                            </label>

                            <input
                                type="date"
                                value={issueDate}
                                onChange={(event) =>
                                    setIssueDate(
                                        event.target.value
                                    )
                                }
                                className="w-full rounded-xl border border-border bg-white px-3 py-2.5 text-sm outline-none focus:border-ink"
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-medium text-ink">
                                Due Date
                            </label>

                            <input
                                type="date"
                                value={dueDate}
                                onChange={(event) =>
                                    setDueDate(
                                        event.target.value
                                    )
                                }
                                className="w-full rounded-xl border border-border bg-white px-3 py-2.5 text-sm outline-none focus:border-ink"
                            />
                        </div>
                    </div>
                </div>

                <div className="rounded-2xl border border-border bg-white p-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-base font-semibold text-ink">
                                Items
                            </h2>

                            <p className="mt-1 text-sm text-muted">
                                Add products or custom invoice items.
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={addItem}
                            className="flex items-center gap-2 rounded-xl bg-yellow px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-yellow-dark"
                        >
                            <Plus size={17} />
                            Add Item
                        </button>
                    </div>

                    <div className="mt-6 space-y-4">
                        {items.map((item, index) => (
                            <div
                                key={index}
                                className="rounded-xl border border-border bg-cream p-4"
                            >
                                <div className="grid gap-4 lg:grid-cols-[1.2fr_1.5fr_0.7fr_1fr_0.7fr_auto]">
                                    <div>
                                        <label className="mb-2 block text-xs font-medium text-muted">
                                            Product
                                        </label>

                                        <select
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
                                            className="w-full rounded-lg border border-border bg-white px-3 py-2 text-sm outline-none focus:border-ink"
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
                                        <label className="mb-2 block text-xs font-medium text-muted">
                                            Description
                                        </label>

                                        <input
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
                                            className="w-full rounded-lg border border-border bg-white px-3 py-2 text-sm outline-none focus:border-ink"
                                        />
                                    </div>

                                    <div>
                                        <label className="mb-2 block text-xs font-medium text-muted">
                                            Quantity
                                        </label>

                                        <input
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
                                            className="w-full rounded-lg border border-border bg-white px-3 py-2 text-sm outline-none focus:border-ink"
                                        />
                                    </div>

                                    <div>
                                        <label className="mb-2 block text-xs font-medium text-muted">
                                            Unit Price
                                        </label>

                                        <input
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
                                            className="w-full rounded-lg border border-border bg-white px-3 py-2 text-sm outline-none focus:border-ink"
                                        />
                                    </div>

                                    <div>
                                        <label className="mb-2 block text-xs font-medium text-muted">
                                            Tax %
                                        </label>

                                        <input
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
                                            className="w-full rounded-lg border border-border bg-white px-3 py-2 text-sm outline-none focus:border-ink"
                                        />
                                    </div>

                                    <div className="flex items-end">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                removeItem(index)
                                            }
                                            disabled={
                                                items.length === 1
                                            }
                                            className="flex h-9 w-9 items-center justify-center rounded-lg text-danger transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-30"
                                        >
                                            <Trash2 size={17} />
                                        </button>
                                    </div>
                                </div>

                                <div className="mt-3 flex justify-end text-sm">
                                    <span className="text-muted">
                                        Item total:
                                    </span>

                                    <span className="ml-2 font-semibold text-ink">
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

                <div className="grid gap-6 lg:grid-cols-2">
                    <div className="rounded-2xl border border-border bg-white p-6">
                        <h2 className="text-base font-semibold text-ink">
                            Additional Information
                        </h2>

                        <div className="mt-5 space-y-5">
                            <div>
                                <label className="mb-2 block text-sm font-medium text-ink">
                                    Notes
                                </label>

                                <textarea
                                    rows="4"
                                    value={notes}
                                    onChange={(event) =>
                                        setNotes(
                                            event.target.value
                                        )
                                    }
                                    placeholder="Add a note for your customer..."
                                    className="w-full resize-none rounded-xl border border-border bg-white px-3 py-2.5 text-sm outline-none focus:border-ink"
                                />
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium text-ink">
                                    Terms & Conditions
                                </label>

                                <textarea
                                    rows="4"
                                    value={terms}
                                    onChange={(event) =>
                                        setTerms(
                                            event.target.value
                                        )
                                    }
                                    placeholder="Payment terms, conditions..."
                                    className="w-full resize-none rounded-xl border border-border bg-white px-3 py-2.5 text-sm outline-none focus:border-ink"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-border bg-white p-6">
                        <h2 className="text-base font-semibold text-ink">
                            Summary
                        </h2>

                        <div className="mt-5 space-y-4">
                            <div className="flex justify-between text-sm">
                                <span className="text-muted">
                                    Subtotal
                                </span>

                                <span className="font-medium text-ink">
                                    {formatCurrency(subtotal)}
                                </span>
                            </div>

                            <div className="flex justify-between text-sm">
                                <span className="text-muted">
                                    Tax
                                </span>

                                <span className="font-medium text-ink">
                                    {formatCurrency(taxAmount)}
                                </span>
                            </div>

                            <div className="border-t border-border pt-4">
                                <div className="flex justify-between">
                                    <span className="text-base font-semibold text-ink">
                                        Total
                                    </span>

                                    <span className="text-xl font-bold text-ink">
                                        {formatCurrency(
                                            totalAmount
                                        )}
                                    </span>
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={saving}
                                className="mt-4 w-full rounded-xl bg-ink px-4 py-3 text-sm font-semibold text-white transition hover:bg-dark disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {saving
                                    ? isEditMode ? "Updating Invoice..." : "Creating Invoice..."
                                    : isEditMode ? "Update Invoice" : "Create Invoice"}

                            </button>
                        </div>
                    </div>
                </div>
            </form>
        </div>
    );
}

export default CreateInvoice;