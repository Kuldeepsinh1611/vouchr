import { useEffect, useState } from "react";
import {
    Building2,
    Mail,
    MapPin,
    Pencil,
    Phone,
    Plus,
    Trash2,
    Users,
    X,
} from "lucide-react";

import {
    createCustomer,
    getCustomers,
    updateCustomer,
    deleteCustomer,
} from "../../services/api";
import Loader from "../../components/Loader";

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
    const [customers, setCustomers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [deletingId, setDeletingId] = useState(null);

    const [showForm, setShowForm] = useState(false);
    const [formData, setFormData] = useState(initialForm);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const loadCustomers = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getCustomers();

            setCustomers(response.data.customers || []);
        } catch (error) {
            setError(error.message || "Failed to load customers");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadCustomers();
    }, []);

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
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
            return;
        }

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            if (editingId) {
                const response = await updateCustomer(
                    editingId,
                    formData
                );

                setCustomers((prev) =>
                    prev.map((customer) =>
                        customer.id === editingId
                            ? response.data.customer
                            : customer
                    )
                );

                setSuccess("Customer updated successfully");
            } else {
                const response = await createCustomer(formData);

                setCustomers((prev) => [
                    response.data.customer,
                    ...prev,
                ]);

                setSuccess("Customer added successfully");
            }

            setFormData(initialForm);
            setEditingId(null);
            setShowForm(false);
        } catch (error) {
            setError(
                error.message ||
                `Failed to ${editingId ? "update" : "create"
                } customer`
            );
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this customer?"
        );

        if (!confirmed) {
            return;
        }

        try {
            setDeletingId(id);
            setError("");
            setSuccess("");

            await deleteCustomer(id);

            setCustomers((prev) =>
                prev.filter((customer) => customer.id !== id)
            );

            setSuccess("Customer deleted successfully");
        } catch (error) {
            setError(error.message || "Failed to delete customer");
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

    const inputClass =
        "w-full rounded-xl border border-border bg-cream px-4 py-3 text-sm text-ink outline-none transition placeholder:text-subtle focus:border-yellow-dark focus:bg-white focus:ring-4 focus:ring-yellow-light";

    const labelClass =
        "mb-2 block text-sm font-semibold text-ink";

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            {/* Header */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-ink text-yellow shadow-sm">
                        <Users size={21} />
                    </div>

                    <div>
                        <p className="mb-0.5 text-xs font-bold uppercase tracking-[0.16em] text-yellow-dark">
                            Contacts
                        </p>

                        <h1 className="text-2xl font-bold tracking-tight text-ink">
                            Customers
                        </h1>

                        <p className="mt-1 text-sm text-muted">
                            Manage your customers and their details.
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
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-dark"
                >
                    <Plus size={18} className="text-yellow" />
                    Add Customer
                </button>
            </div>

            {/* Messages */}
            {error && (
                <div className="rounded-xl border border-danger/20 bg-danger/5 px-4 py-3 text-sm leading-5 text-danger">
                    {error}
                </div>
            )}

            {success && (
                <div className="rounded-xl border border-success/20 bg-success/5 px-4 py-3 text-sm leading-5 text-success">
                    {success}
                </div>
            )}

            {/* Customer Form */}
            {showForm && (
                <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
                    <div className="h-1 bg-gradient-to-r from-yellow-dark via-yellow to-yellow-light" />

                    <div className="p-5 sm:p-6">
                        <div className="mb-6 flex items-start justify-between gap-4">
                            <div className="flex items-start gap-3">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-yellow-light text-ink">
                                    <Users size={19} />
                                </div>

                                <div>
                                    <h2 className="text-lg font-bold text-ink">
                                        {editingId
                                            ? "Edit Customer"
                                            : "Add Customer"}
                                    </h2>

                                    <p className="mt-1 text-sm text-muted">
                                        {editingId
                                            ? "Update your customer's information."
                                            : "Enter your customer's basic information."}
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={closeForm}
                                aria-label="Close form"
                                className="rounded-lg p-2 text-muted transition hover:bg-cream hover:text-ink"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit}>
                            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                                {/* Name */}
                                <div>
                                    <label
                                        htmlFor="customer-name"
                                        className={labelClass}
                                    >
                                        Name *
                                    </label>

                                    <input
                                        id="customer-name"
                                        type="text"
                                        name="name"
                                        value={formData.name}
                                        onChange={handleChange}
                                        placeholder="John Doe"
                                        className={inputClass}
                                    />
                                </div>

                                {/* Company */}
                                <div>
                                    <label
                                        htmlFor="customer-company"
                                        className={labelClass}
                                    >
                                        Company
                                    </label>

                                    <input
                                        id="customer-company"
                                        type="text"
                                        name="company_name"
                                        value={formData.company_name}
                                        onChange={handleChange}
                                        placeholder="Company name"
                                        className={inputClass}
                                    />
                                </div>

                                {/* Email */}
                                <div>
                                    <label
                                        htmlFor="customer-email"
                                        className={labelClass}
                                    >
                                        Email
                                    </label>

                                    <input
                                        id="customer-email"
                                        type="email"
                                        name="email"
                                        value={formData.email}
                                        onChange={handleChange}
                                        placeholder="john@example.com"
                                        className={inputClass}
                                    />
                                </div>

                                {/* Phone */}
                                <div>
                                    <label
                                        htmlFor="customer-phone"
                                        className={labelClass}
                                    >
                                        Phone
                                    </label>

                                    <input
                                        id="customer-phone"
                                        type="text"
                                        name="phone"
                                        value={formData.phone}
                                        onChange={handleChange}
                                        placeholder="9876543210"
                                        className={inputClass}
                                    />
                                </div>

                                {/* Address */}
                                <div className="md:col-span-2">
                                    <label
                                        htmlFor="customer-address"
                                        className={labelClass}
                                    >
                                        Address
                                    </label>

                                    <input
                                        id="customer-address"
                                        type="text"
                                        name="address"
                                        value={formData.address}
                                        onChange={handleChange}
                                        placeholder="Street address"
                                        className={inputClass}
                                    />
                                </div>

                                {/* City */}
                                <div>
                                    <label
                                        htmlFor="customer-city"
                                        className={labelClass}
                                    >
                                        City
                                    </label>

                                    <input
                                        id="customer-city"
                                        type="text"
                                        name="city"
                                        value={formData.city}
                                        onChange={handleChange}
                                        placeholder="City"
                                        className={inputClass}
                                    />
                                </div>

                                {/* State */}
                                <div>
                                    <label
                                        htmlFor="customer-state"
                                        className={labelClass}
                                    >
                                        State
                                    </label>

                                    <input
                                        id="customer-state"
                                        type="text"
                                        name="state"
                                        value={formData.state}
                                        onChange={handleChange}
                                        placeholder="State"
                                        className={inputClass}
                                    />
                                </div>

                                {/* Country */}
                                <div>
                                    <label
                                        htmlFor="customer-country"
                                        className={labelClass}
                                    >
                                        Country
                                    </label>

                                    <input
                                        id="customer-country"
                                        type="text"
                                        name="country"
                                        value={formData.country}
                                        onChange={handleChange}
                                        placeholder="Country"
                                        className={inputClass}
                                    />
                                </div>

                                {/* Tax Number */}
                                <div>
                                    <label
                                        htmlFor="customer-tax-number"
                                        className={labelClass}
                                    >
                                        Tax Number
                                    </label>

                                    <input
                                        id="customer-tax-number"
                                        type="text"
                                        name="tax_number"
                                        value={formData.tax_number}
                                        onChange={handleChange}
                                        placeholder="GST / Tax number"
                                        className={inputClass}
                                    />
                                </div>

                                {/* Notes */}
                                <div className="md:col-span-2">
                                    <label
                                        htmlFor="customer-notes"
                                        className={labelClass}
                                    >
                                        Notes
                                    </label>

                                    <textarea
                                        id="customer-notes"
                                        name="notes"
                                        value={formData.notes}
                                        onChange={handleChange}
                                        rows={3}
                                        placeholder="Additional notes..."
                                        className={`${inputClass} resize-none`}
                                    />
                                </div>
                            </div>

                            <div className="mt-7 flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:justify-end">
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
                                    className="rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-dark disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {saving
                                        ? "Saving..."
                                        : editingId
                                            ? "Update Customer"
                                            : "Save Customer"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Customer List */}
            <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
                <div className="flex flex-col gap-1 border-b border-border px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2 className="font-semibold text-ink">
                            All Customers
                        </h2>

                        <p className="mt-1 text-xs text-muted">
                            {customers.length} customer
                            {customers.length !== 1 ? "s" : ""}
                        </p>
                    </div>

                    {customers.length > 0 && (
                        <div className="hidden rounded-lg bg-cream px-3 py-1.5 text-xs font-medium text-muted sm:block">
                            Customer directory
                        </div>
                    )}
                </div>

                {loading ? (
                    <Loader fullScreen />
                ) : customers.length === 0 ? (
                    <div className="flex min-h-72 flex-col items-center justify-center px-6 text-center">
                        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-yellow-light text-ink">
                            <Users size={25} />
                        </div>

                        <h3 className="text-base font-semibold text-ink">
                            No customers yet
                        </h3>

                        <p className="mt-1 max-w-sm text-sm leading-6 text-muted">
                            Add your first customer to start creating
                            invoices for them.
                        </p>

                        <button
                            type="button"
                            onClick={() => {
                                setShowForm(true);
                                setEditingId(null);
                                setFormData(initialForm);
                                setError("");
                                setSuccess("");
                            }}
                            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-dark"
                        >
                            <Plus size={17} className="text-yellow" />
                            Add Customer
                        </button>
                    </div>
                ) : (
                    <div className="divide-y divide-border">
                        {customers.map((customer) => (
                            <div
                                key={customer.id}
                                className="flex flex-col gap-4 px-5 py-5 transition hover:bg-cream/50 sm:flex-row sm:items-center sm:justify-between"
                            >
                                <div className="flex min-w-0 items-start gap-4">
                                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-yellow-light font-bold text-ink">
                                        {customer.name
                                            ?.charAt(0)
                                            ?.toUpperCase()}
                                    </div>

                                    <div className="min-w-0">
                                        <h3 className="truncate font-semibold text-ink">
                                            {customer.name}
                                        </h3>

                                        {customer.company_name && (
                                            <div className="mt-1 flex items-center gap-1.5 text-sm text-muted">
                                                <Building2 size={14} />

                                                <span className="truncate">
                                                    {
                                                        customer.company_name
                                                    }
                                                </span>
                                            </div>
                                        )}

                                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted">
                                            {customer.email && (
                                                <span className="inline-flex items-center gap-1.5">
                                                    <Mail size={13} />
                                                    {customer.email}
                                                </span>
                                            )}

                                            {customer.phone && (
                                                <span className="inline-flex items-center gap-1.5">
                                                    <Phone size={13} />
                                                    {customer.phone}
                                                </span>
                                            )}

                                            {customer.city && (
                                                <span className="inline-flex items-center gap-1.5">
                                                    <MapPin size={13} />
                                                    {customer.city}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleEdit(customer)
                                        }
                                        title="Edit customer"
                                        className="rounded-lg border border-border p-2.5 text-muted transition hover:border-yellow hover:bg-yellow-light hover:text-ink"
                                    >
                                        <Pencil size={17} />
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleDelete(customer.id)
                                        }
                                        disabled={
                                            deletingId === customer.id
                                        }
                                        title="Delete customer"
                                        className="rounded-lg border border-danger/20 p-2.5 text-danger transition hover:bg-danger/5 disabled:cursor-not-allowed disabled:opacity-50"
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
    );
}

export default Customers;