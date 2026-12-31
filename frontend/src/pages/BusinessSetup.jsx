import { useState } from "react";
import { createBusiness } from "../services/api";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Building2, Sparkles } from "lucide-react";
import { useToast } from "../components/ToastContext";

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
    const toast = useToast();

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
                toast.success(`${formData.business_name} is all set up!`, "Business created");
                navigate("/");
            }
        } catch (error) {
            setErrorMessage(error.message);
            toast.error(error.message || "Could not save business profile.", "Setup failed");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="vouchr-aurora-bg min-h-screen px-4 py-8 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-3xl vouchr-fade-up">
                {/* Brand & Heading */}
                <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <div className="mb-4 inline-flex items-center gap-2.5">
                            <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-2xl bg-ink shadow-md">
                                <img src="/vouchr-logo.svg" alt="Vouchr" className="h-7 w-7 object-contain" />
                            </div>
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/75 px-3 py-1 text-xs font-semibold text-ink shadow-sm backdrop-blur-md">
                                <Sparkles className="h-3.5 w-3.5 text-[#7c6cf0]" />
                                One-time setup
                            </span>
                        </div>

                        <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">
                            Set up your business
                        </h1>

                        <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
                            Add your business profile so every invoice carries your brand, tax ID, and preferred currency.
                        </p>
                    </div>
                </div>

                {/* Form Glass Card */}
                <div className="vouchr-shell rounded-[28px] p-6 sm:p-8">
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="vouchr-tint-peach flex items-center gap-3.5 rounded-2xl p-4">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/85 text-ink shadow-sm">
                                <Building2 className="h-5 w-5" />
                            </div>
                            <div>
                                <h2 className="text-sm font-semibold text-ink">
                                    Business information
                                </h2>
                                <p className="text-xs text-muted">
                                    Shown on the header of your generated invoices.
                                </p>
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="sm:col-span-2">
                                <label htmlFor="business_name" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">
                                    Business name *
                                </label>
                                <input
                                    id="business_name"
                                    name="business_name"
                                    value={formData.business_name}
                                    onChange={handleChange}
                                    placeholder="Your business name"
                                    required
                                    className="vouchr-input"
                                />
                            </div>

                            <div>
                                <label htmlFor="email" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">
                                    Business email
                                </label>
                                <input
                                    id="email"
                                    type="email"
                                    name="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    placeholder="business@example.com"
                                    className="vouchr-input"
                                />
                            </div>

                            <div>
                                <label htmlFor="phone" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">
                                    Phone
                                </label>
                                <input
                                    id="phone"
                                    name="phone"
                                    value={formData.phone}
                                    onChange={handleChange}
                                    placeholder="9876543210"
                                    className="vouchr-input"
                                />
                            </div>

                            <div className="sm:col-span-2">
                                <label htmlFor="address" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">
                                    Address
                                </label>
                                <textarea
                                    id="address"
                                    name="address"
                                    value={formData.address}
                                    onChange={handleChange}
                                    placeholder="Street address, building, area"
                                    rows={3}
                                    className="vouchr-input resize-none"
                                />
                            </div>

                            <div>
                                <label htmlFor="city" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">
                                    City
                                </label>
                                <input
                                    id="city"
                                    name="city"
                                    value={formData.city}
                                    onChange={handleChange}
                                    placeholder="Rajkot"
                                    className="vouchr-input"
                                />
                            </div>

                            <div>
                                <label htmlFor="state" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">
                                    State
                                </label>
                                <input
                                    id="state"
                                    name="state"
                                    value={formData.state}
                                    onChange={handleChange}
                                    placeholder="Gujarat"
                                    className="vouchr-input"
                                />
                            </div>

                            <div>
                                <label htmlFor="country" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">
                                    Country
                                </label>
                                <input
                                    id="country"
                                    name="country"
                                    value={formData.country}
                                    onChange={handleChange}
                                    placeholder="India"
                                    className="vouchr-input"
                                />
                            </div>

                            <div>
                                <label htmlFor="tax_number" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">
                                    GST / Tax number
                                </label>
                                <input
                                    id="tax_number"
                                    name="tax_number"
                                    value={formData.tax_number}
                                    onChange={handleChange}
                                    placeholder="Optional"
                                    className="vouchr-input"
                                />
                            </div>

                            <div>
                                <label htmlFor="currency" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">
                                    Currency
                                </label>
                                <select
                                    id="currency"
                                    name="currency"
                                    value={formData.currency}
                                    onChange={handleChange}
                                    className="vouchr-input"
                                >
                                    <option value="INR">INR — Indian Rupee</option>
                                    <option value="USD">USD — US Dollar</option>
                                    <option value="EUR">EUR — Euro</option>
                                    <option value="GBP">GBP — British Pound</option>
                                </select>
                            </div>

                            <div>
                                <label htmlFor="invoice_prefix" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">
                                    Invoice prefix
                                </label>
                                <input
                                    id="invoice_prefix"
                                    name="invoice_prefix"
                                    value={formData.invoice_prefix}
                                    onChange={handleChange}
                                    placeholder="INV"
                                    className="vouchr-input"
                                />
                            </div>
                        </div>

                        {errorMessage && (
                            <div className="rounded-2xl border border-[#f5c2cf] bg-[#fdecef] px-4 py-3 text-sm text-[#c81e45]">
                                {errorMessage}
                            </div>
                        )}

                        {successMessage && (
                            <div className="rounded-2xl border border-[#bce7d5] bg-[#e6f7ef] px-4 py-3 text-sm text-[#0f7d52]">
                                {successMessage}
                            </div>
                        )}

                        <div className="flex justify-end border-t border-ink/[0.06] pt-5">
                            <button
                                type="submit"
                                disabled={loading}
                                className="vouchr-btn-primary group px-7 py-3"
                            >
                                {loading ? "Saving..." : "Save & open workspace"}
                                {!loading && <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}

export default BusinessSetup;