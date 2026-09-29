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

    return (
        <div className="min-h-full bg-cream">
            <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
                {/* Header */}
                <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-black text-yellow">
                                <Users size={21} />
                            </div>

                            <div>
                                <h1 className="text-2xl font-bold tracking-tight text-ink">
                                    Customers
                                </h1>

                                <p className="mt-1 text-sm text-muted">
                                    Manage your customers and their details.
                                </p>
                            </div>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={() => {
                            setShowForm(true);
                            setError("");
                            setSuccess("");
                        }}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-black px-5 py-3 text-sm font-semibold text-white transition hover:bg-dark"
                    >
                        <Plus size={18} />
                        Add Customer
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

                {/* Customer Form */}
                {showForm && (
                    <div className="mb-6 rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
                        <div className="mb-5 flex items-center justify-between">
                            <div>
                                <h2 className="text-lg font-bold text-ink">
                                    {editingId ? "Edit Customer" : "Add Customer"}
                                </h2>

                                <p className="mt-1 text-sm text-muted">
                                    {editingId
                                        ? "Update your customer's information."
                                        : "Enter your customer's basic information."}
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
                                <div>
                                    <label className="mb-1.5 block text-sm font-medium text-ink">
                                        Name *
                                    </label>

                                    <input
                                        type="text"
                                        name="name"
                                        value={formData.name}
                                        onChange={handleChange}
                                        placeholder="John Doe"
                                        className="w-full rounded-xl border border-border bg-cream px-4 py-3 text-sm text-ink outline-none transition placeholder:text-subtle focus:border-yellow focus:ring-2 focus:ring-yellow-light"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1.5 block text-sm font-medium text-ink">
                                        Company
                                    </label>

                                    <input
                                        type="text"
                                        name="company_name"
                                        value={formData.company_name}
                                        onChange={handleChange}
                                        placeholder="Company name"
                                        className="w-full rounded-xl border border-border bg-cream px-4 py-3 text-sm text-ink outline-none transition placeholder:text-subtle focus:border-yellow focus:ring-2 focus:ring-yellow-light"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1.5 block text-sm font-medium text-ink">
                                        Email
                                    </label>

                                    <input
                                        type="email"
                                        name="email"
                                        value={formData.email}
                                        onChange={handleChange}
                                        placeholder="john@example.com"
                                        className="w-full rounded-xl border border-border bg-cream px-4 py-3 text-sm text-ink outline-none transition placeholder:text-subtle focus:border-yellow focus:ring-2 focus:ring-yellow-light"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1.5 block text-sm font-medium text-ink">
                                        Phone
                                    </label>

                                    <input
                                        type="text"
                                        name="phone"
                                        value={formData.phone}
                                        onChange={handleChange}
                                        placeholder="9876543210"
                                        className="w-full rounded-xl border border-border bg-cream px-4 py-3 text-sm text-ink outline-none transition placeholder:text-subtle focus:border-yellow focus:ring-2 focus:ring-yellow-light"
                                    />
                                </div>

                                <div className="md:col-span-2">
                                    <label className="mb-1.5 block text-sm font-medium text-ink">
                                        Address
                                    </label>

                                    <input
                                        type="text"
                                        name="address"
                                        value={formData.address}
                                        onChange={handleChange}
                                        placeholder="Street address"
                                        className="w-full rounded-xl border border-border bg-cream px-4 py-3 text-sm text-ink outline-none transition placeholder:text-subtle focus:border-yellow focus:ring-2 focus:ring-yellow-light"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1.5 block text-sm font-medium text-ink">
                                        City
                                    </label>

                                    <input
                                        type="text"
                                        name="city"
                                        value={formData.city}
                                        onChange={handleChange}
                                        placeholder="City"
                                        className="w-full rounded-xl border border-border bg-cream px-4 py-3 text-sm text-ink outline-none transition placeholder:text-subtle focus:border-yellow focus:ring-2 focus:ring-yellow-light"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1.5 block text-sm font-medium text-ink">
                                        State
                                    </label>

                                    <input
                                        type="text"
                                        name="state"
                                        value={formData.state}
                                        onChange={handleChange}
                                        placeholder="State"
                                        className="w-full rounded-xl border border-border bg-cream px-4 py-3 text-sm text-ink outline-none transition placeholder:text-subtle focus:border-yellow focus:ring-2 focus:ring-yellow-light"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1.5 block text-sm font-medium text-ink">
                                        Country
                                    </label>

                                    <input
                                        type="text"
                                        name="country"
                                        value={formData.country}
                                        onChange={handleChange}
                                        placeholder="Country"
                                        className="w-full rounded-xl border border-border bg-cream px-4 py-3 text-sm text-ink outline-none transition placeholder:text-subtle focus:border-yellow focus:ring-2 focus:ring-yellow-light"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1.5 block text-sm font-medium text-ink">
                                        Tax Number
                                    </label>

                                    <input
                                        type="text"
                                        name="tax_number"
                                        value={formData.tax_number}
                                        onChange={handleChange}
                                        placeholder="GST / Tax number"
                                        className="w-full rounded-xl border border-border bg-cream px-4 py-3 text-sm text-ink outline-none transition placeholder:text-subtle focus:border-yellow focus:ring-2 focus:ring-yellow-light"
                                    />
                                </div>

                                <div className="md:col-span-2">
                                    <label className="mb-1.5 block text-sm font-medium text-ink">
                                        Notes
                                    </label>

                                    <textarea
                                        name="notes"
                                        value={formData.notes}
                                        onChange={handleChange}
                                        rows={3}
                                        placeholder="Additional notes..."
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
                                            ? "Update Customer"
                                            : "Save Customer"}
                                </button>
                            </div>
                        </form>
                    </div>
                )}

                {/* Customer List */}
                <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
                    <div className="border-b border-border px-5 py-4">
                        <h2 className="font-semibold text-ink">
                            All Customers
                        </h2>

                        <p className="mt-1 text-xs text-muted">
                            {customers.length} customer
                            {customers.length !== 1 ? "s" : ""}
                        </p>
                    </div>

                    {loading ? (
                        <div className="flex min-h-60 items-center justify-center">
                            <p className="text-sm text-muted">
                                Loading customers...
                            </p>
                        </div>
                    ) : customers.length === 0 ? (
                        <div className="flex min-h-72 flex-col items-center justify-center px-6 text-center">
                            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-yellow-light text-ink">
                                <Users size={25} />
                            </div>

                            <h3 className="text-base font-semibold text-ink">
                                No customers yet
                            </h3>

                            <p className="mt-1 max-w-sm text-sm text-muted">
                                Add your first customer to start creating
                                invoices for them.
                            </p>

                            <button
                                type="button"
                                onClick={() => setShowForm(true)}
                                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-black px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-dark"
                            >
                                <Plus size={17} />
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

                                    <div className="flex shrink-0 items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => handleEdit(customer)}
                                            title="Edit coming next"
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

export default Customers;