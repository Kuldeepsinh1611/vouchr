import { useState } from "react";
import { Building2, Check, ArrowRight } from "lucide-react";
import { createBusiness } from "../services/api";
import { useNavigate } from "react-router-dom";
import Loader from "../components/Loader";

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

    const inputClass =
        "w-full rounded-xl border border-border bg-cream px-4 py-3 text-sm text-ink outline-none transition placeholder:text-subtle focus:border-yellow-dark focus:bg-white focus:ring-4 focus:ring-yellow-light";

    const labelClass =
        "mb-2 block text-sm font-semibold text-ink";

    if (loading) {
        return <Loader fullScreen />;
    }

    return (
        <div className="min-h-screen bg-cream px-4 py-8 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-4xl">

                {/* Header */}
                <div className="mb-8">
                    <div className="mb-5 flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-ink text-yellow shadow-sm">
                            <Building2 size={21} />
                        </div>

                        <div>
                            <p className="text-xs font-bold uppercase tracking-[0.18em] text-yellow-dark">
                                Welcome to Vouchr
                            </p>

                            <p className="mt-0.5 text-xs text-muted">
                                Business setup
                            </p>
                        </div>
                    </div>

                    <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">
                        Set up your business
                    </h1>

                    <p className="mt-3 max-w-xl text-sm leading-6 text-muted">
                        Add your business details once and we’ll use them
                        throughout your invoices and payment workflow.
                    </p>
                </div>

                {/* Form Card */}
                <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_16px_50px_rgba(17,17,17,0.07)]">

                    {/* Gold accent */}
                    <div className="h-1 bg-gradient-to-r from-yellow-dark via-yellow to-yellow-light" />

                    <form
                        onSubmit={handleSubmit}
                        className="p-6 sm:p-8 lg:p-10"
                    >
                        {/* Section heading */}
                        <div className="mb-7 flex items-start gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-yellow-light text-ink">
                                <Building2 size={18} />
                            </div>

                            <div>
                                <h2 className="text-lg font-semibold text-ink">
                                    Business information
                                </h2>

                                <p className="mt-1 text-sm text-muted">
                                    These details will appear on your
                                    invoices.
                                </p>
                            </div>
                        </div>

                        <div className="grid gap-5 sm:grid-cols-2">

                            {/* Business name */}
                            <div className="sm:col-span-2">
                                <label
                                    htmlFor="business_name"
                                    className={labelClass}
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
                                    className={inputClass}
                                />
                            </div>

                            {/* Email */}
                            <div>
                                <label
                                    htmlFor="email"
                                    className={labelClass}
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
                                    className={inputClass}
                                />
                            </div>

                            {/* Phone */}
                            <div>
                                <label
                                    htmlFor="phone"
                                    className={labelClass}
                                >
                                    Phone
                                </label>

                                <input
                                    id="phone"
                                    name="phone"
                                    value={formData.phone}
                                    onChange={handleChange}
                                    placeholder="9876543210"
                                    className={inputClass}
                                />
                            </div>

                            {/* Address */}
                            <div className="sm:col-span-2">
                                <label
                                    htmlFor="address"
                                    className={labelClass}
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
                                    className={`${inputClass} resize-none`}
                                />
                            </div>

                            {/* City */}
                            <div>
                                <label
                                    htmlFor="city"
                                    className={labelClass}
                                >
                                    City
                                </label>

                                <input
                                    id="city"
                                    name="city"
                                    value={formData.city}
                                    onChange={handleChange}
                                    placeholder="Rajkot"
                                    className={inputClass}
                                />
                            </div>

                            {/* State */}
                            <div>
                                <label
                                    htmlFor="state"
                                    className={labelClass}
                                >
                                    State
                                </label>

                                <input
                                    id="state"
                                    name="state"
                                    value={formData.state}
                                    onChange={handleChange}
                                    placeholder="Gujarat"
                                    className={inputClass}
                                />
                            </div>

                            {/* Country */}
                            <div>
                                <label
                                    htmlFor="country"
                                    className={labelClass}
                                >
                                    Country
                                </label>

                                <input
                                    id="country"
                                    name="country"
                                    value={formData.country}
                                    onChange={handleChange}
                                    placeholder="India"
                                    className={inputClass}
                                />
                            </div>

                            {/* Tax number */}
                            <div>
                                <label
                                    htmlFor="tax_number"
                                    className={labelClass}
                                >
                                    Tax number
                                </label>

                                <input
                                    id="tax_number"
                                    name="tax_number"
                                    value={formData.tax_number}
                                    onChange={handleChange}
                                    placeholder="Optional"
                                    className={inputClass}
                                />
                            </div>

                            {/* Currency */}
                            <div>
                                <label
                                    htmlFor="currency"
                                    className={labelClass}
                                >
                                    Currency
                                </label>

                                <select
                                    id="currency"
                                    name="currency"
                                    value={formData.currency}
                                    onChange={handleChange}
                                    className={inputClass}
                                >
                                    <option value="INR">
                                        INR — Indian Rupee
                                    </option>

                                    <option value="USD">
                                        USD — US Dollar
                                    </option>

                                    <option value="EUR">
                                        EUR — Euro
                                    </option>

                                    <option value="GBP">
                                        GBP — British Pound
                                    </option>
                                </select>
                            </div>

                            {/* Invoice prefix */}
                            <div>
                                <label
                                    htmlFor="invoice_prefix"
                                    className={labelClass}
                                >
                                    Invoice prefix
                                </label>

                                <input
                                    id="invoice_prefix"
                                    name="invoice_prefix"
                                    value={formData.invoice_prefix}
                                    onChange={handleChange}
                                    placeholder="INV"
                                    className={inputClass}
                                />

                                <p className="mt-1.5 text-xs text-subtle">
                                    Example: INV-001
                                </p>
                            </div>
                        </div>

                        {/* Messages */}
                        {errorMessage && (
                            <div className="mt-6 rounded-xl border border-danger/20 bg-danger/5 px-4 py-3 text-sm leading-5 text-danger">
                                {errorMessage}
                            </div>
                        )}

                        {successMessage && (
                            <div className="mt-6 flex items-start gap-2 rounded-xl border border-success/20 bg-success/5 px-4 py-3 text-sm leading-5 text-success">
                                <Check
                                    size={17}
                                    className="mt-0.5 shrink-0"
                                />

                                <span>{successMessage}</span>
                            </div>
                        )}

                        {/* Footer */}
                        <div className="mt-8 flex flex-col gap-4 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
                            <p className="text-xs leading-5 text-subtle">
                                You can update these details later from
                                Settings.
                            </p>

                            <button
                                type="submit"
                                disabled={loading}
                                className="group inline-flex items-center justify-center gap-2 rounded-xl bg-ink px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-dark disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {loading
                                    ? "Saving..."
                                    : "Save business"}

                                {!loading && (
                                    <ArrowRight
                                        size={16}
                                        className="text-yellow transition-transform group-hover:translate-x-0.5"
                                    />
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}

export default BusinessSetup;