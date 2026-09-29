import { useState } from "react";
import { createBusiness } from "../services/api";
import { useNavigate } from "react-router-dom";

function BusinessSetup() {
    const [formData, setFormData] = useState({
        business_name: "",
        email: "",
        phone: "",
        address: "",
        city: "",
        state: "",
        country: "",
        tax_number: "",
        currency: "INR",
        invoice_prefix: "INV",
    });

    const navigate = useNavigate();

    const [loading, setLoading] = useState(false);
    const [successMessage, setSuccessMessage] = useState("");
    const [errorMessage, setErrorMessage] = useState("");

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        setSuccessMessage("");
        setErrorMessage("");

        try {
            setLoading(true);

            const response = await createBusiness(formData);

            setSuccessMessage(response.message);

            if (response.success) {
                navigate("/");
            }
        } catch (error) {
            setErrorMessage(error.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-cream px-4 py-8 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-3xl">
                <div className="mb-8">
                    <p className="mb-2 text-sm font-semibold uppercase tracking-[0.18em] text-yellow-dark">
                        Welcome to Vouchr
                    </p>

                    <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">
                        Set up your business
                    </h1>

                    <p className="mt-3 max-w-xl text-sm leading-6 text-muted">
                        Tell us a little about your business. You can update
                        these details later from Settings.
                    </p>
                </div>

                <div className="rounded-2xl border border-border bg-white p-6 shadow-[0_12px_40px_rgba(17,17,17,0.06)] sm:p-8">
                    <form onSubmit={handleSubmit} className="space-y-6">

                        <div>
                            <h2 className="text-lg font-semibold text-ink">
                                Business information
                            </h2>

                            <p className="mt-1 text-sm text-muted">
                                These details will appear on your invoices.
                            </p>
                        </div>

                        <div className="grid gap-5 sm:grid-cols-2">
                            <div className="sm:col-span-2">
                                <label
                                    htmlFor="business_name"
                                    className="mb-2 block text-sm font-semibold text-ink"
                                >
                                    Business name
                                </label>

                                <input
                                    id="business_name"
                                    name="business_name"
                                    value={formData.business_name}
                                    onChange={handleChange}
                                    placeholder="Your business name"
                                    required
                                    className="w-full rounded-xl border border-border bg-cream px-4 py-3 text-sm text-ink outline-none transition placeholder:text-subtle focus:border-yellow-dark focus:bg-white focus:ring-4 focus:ring-yellow-light"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="email"
                                    className="mb-2 block text-sm font-semibold text-ink"
                                >
                                    Business email
                                </label>

                                <input
                                    id="email"
                                    type="email"
                                    name="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    placeholder="business@example.com"
                                    className="w-full rounded-xl border border-border bg-cream px-4 py-3 text-sm text-ink outline-none transition placeholder:text-subtle focus:border-yellow-dark focus:bg-white focus:ring-4 focus:ring-yellow-light"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="phone"
                                    className="mb-2 block text-sm font-semibold text-ink"
                                >
                                    Phone
                                </label>

                                <input
                                    id="phone"
                                    name="phone"
                                    value={formData.phone}
                                    onChange={handleChange}
                                    placeholder="9876543210"
                                    className="w-full rounded-xl border border-border bg-cream px-4 py-3 text-sm text-ink outline-none transition placeholder:text-subtle focus:border-yellow-dark focus:bg-white focus:ring-4 focus:ring-yellow-light"
                                />
                            </div>

                            <div className="sm:col-span-2">
                                <label
                                    htmlFor="address"
                                    className="mb-2 block text-sm font-semibold text-ink"
                                >
                                    Address
                                </label>

                                <textarea
                                    id="address"
                                    name="address"
                                    value={formData.address}
                                    onChange={handleChange}
                                    placeholder="Business address"
                                    rows={3}
                                    className="w-full resize-none rounded-xl border border-border bg-cream px-4 py-3 text-sm text-ink outline-none transition placeholder:text-subtle focus:border-yellow-dark focus:bg-white focus:ring-4 focus:ring-yellow-light"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="city"
                                    className="mb-2 block text-sm font-semibold text-ink"
                                >
                                    City
                                </label>

                                <input
                                    id="city"
                                    name="city"
                                    value={formData.city}
                                    onChange={handleChange}
                                    placeholder="Rajkot"
                                    className="w-full rounded-xl border border-border bg-cream px-4 py-3 text-sm text-ink outline-none transition placeholder:text-subtle focus:border-yellow-dark focus:bg-white focus:ring-4 focus:ring-yellow-light"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="state"
                                    className="mb-2 block text-sm font-semibold text-ink"
                                >
                                    State
                                </label>

                                <input
                                    id="state"
                                    name="state"
                                    value={formData.state}
                                    onChange={handleChange}
                                    placeholder="Gujarat"
                                    className="w-full rounded-xl border border-border bg-cream px-4 py-3 text-sm text-ink outline-none transition placeholder:text-subtle focus:border-yellow-dark focus:bg-white focus:ring-4 focus:ring-yellow-light"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="country"
                                    className="mb-2 block text-sm font-semibold text-ink"
                                >
                                    Country
                                </label>

                                <input
                                    id="country"
                                    name="country"
                                    value={formData.country}
                                    onChange={handleChange}
                                    placeholder="India"
                                    className="w-full rounded-xl border border-border bg-cream px-4 py-3 text-sm text-ink outline-none transition placeholder:text-subtle focus:border-yellow-dark focus:bg-white focus:ring-4 focus:ring-yellow-light"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="tax_number"
                                    className="mb-2 block text-sm font-semibold text-ink"
                                >
                                    Tax number
                                </label>

                                <input
                                    id="tax_number"
                                    name="tax_number"
                                    value={formData.tax_number}
                                    onChange={handleChange}
                                    placeholder="Optional"
                                    className="w-full rounded-xl border border-border bg-cream px-4 py-3 text-sm text-ink outline-none transition placeholder:text-subtle focus:border-yellow-dark focus:bg-white focus:ring-4 focus:ring-yellow-light"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="currency"
                                    className="mb-2 block text-sm font-semibold text-ink"
                                >
                                    Currency
                                </label>

                                <select
                                    id="currency"
                                    name="currency"
                                    value={formData.currency}
                                    onChange={handleChange}
                                    className="w-full rounded-xl border border-border bg-cream px-4 py-3 text-sm text-ink outline-none transition focus:border-yellow-dark focus:bg-white focus:ring-4 focus:ring-yellow-light"
                                >
                                    <option value="INR">INR — Indian Rupee</option>
                                    <option value="USD">USD — US Dollar</option>
                                    <option value="EUR">EUR — Euro</option>
                                    <option value="GBP">GBP — British Pound</option>
                                </select>
                            </div>

                            <div>
                                <label
                                    htmlFor="invoice_prefix"
                                    className="mb-2 block text-sm font-semibold text-ink"
                                >
                                    Invoice prefix
                                </label>

                                <input
                                    id="invoice_prefix"
                                    name="invoice_prefix"
                                    value={formData.invoice_prefix}
                                    onChange={handleChange}
                                    placeholder="INV"
                                    className="w-full rounded-xl border border-border bg-cream px-4 py-3 text-sm text-ink outline-none transition placeholder:text-subtle focus:border-yellow-dark focus:bg-white focus:ring-4 focus:ring-yellow-light"
                                />
                            </div>
                        </div>

                        {errorMessage && (
                            <div className="rounded-xl border border-danger/20 bg-danger/5 px-4 py-3 text-sm text-danger">
                                {errorMessage}
                            </div>
                        )}

                        {successMessage && (
                            <div className="rounded-xl border border-success/20 bg-success/5 px-4 py-3 text-sm text-success">
                                {successMessage}
                            </div>
                        )}

                        <div className="flex justify-end border-t border-border pt-6">
                            <button
                                type="submit"
                                disabled={loading}
                                className="rounded-xl bg-ink px-6 py-3 text-sm font-semibold text-white transition hover:bg-dark disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {loading
                                    ? "Saving..."
                                    : "Save business"}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}

export default BusinessSetup;