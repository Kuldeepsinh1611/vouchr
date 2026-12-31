import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
    ArrowRight,
    CheckCircle2,
    LockKeyhole,
} from "lucide-react";
import { loginUser } from "../services/api";
import Loader from "../components/Loader";

function Login() {
    const [formData, setFormData] = useState({
        email: "",
        password: "",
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

            const response = await loginUser(formData);

            localStorage.setItem(
                "access_token",
                response?.data?.access_token
            );

            localStorage.setItem(
                "user",
                JSON.stringify(response?.data?.user)
            );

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

    if (loading) {
        return <Loader fullScreen />;
    }

    return (
        <div className="min-h-screen bg-cream px-4 py-6 sm:px-6 lg:px-8">
            <div className="mx-auto grid min-h-[calc(100vh-3rem)] max-w-6xl overflow-hidden rounded-3xl border border-border bg-white shadow-[0_24px_70px_rgba(17,17,17,0.08)] lg:grid-cols-2">

                {/* Brand Panel */}
                <div className="relative hidden overflow-hidden bg-ink p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-12">

                    <div className="relative z-10">
                        {/* Logo */}
                        <div className="mb-16 flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-yellow text-ink">
                                <span className="text-lg font-black">
                                    V
                                </span>
                            </div>

                            <span className="text-2xl font-bold tracking-tight">
                                Vouchr
                            </span>
                        </div>

                        <div className="max-w-md">
                            <p className="mb-5 text-xs font-bold uppercase tracking-[0.22em] text-yellow">
                                Simple. Professional. Yours.
                            </p>

                            <h1 className="text-5xl font-bold leading-[1.08] tracking-tight xl:text-[52px]">
                                Your business,
                                <br />
                                beautifully
                                <br />
                                organized.
                            </h1>

                            <p className="mt-7 max-w-sm text-base leading-7 text-white/60">
                                Create invoices, manage customers and
                                keep your business finances organized
                                from one simple workspace.
                            </p>
                        </div>
                    </div>

                    {/* Bottom message */}
                    <div className="relative z-10">
                        <div className="flex items-center gap-3 text-sm text-white/60">
                            <CheckCircle2 className="h-5 w-5 shrink-0 text-yellow" />

                            <span>
                                Everything you need to invoice with
                                confidence.
                            </span>
                        </div>
                    </div>

                    {/* Decorative shapes */}
                    <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full border-[40px] border-yellow/10" />

                    <div className="absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-yellow/5" />

                    <div className="absolute right-16 bottom-20 h-2 w-2 rounded-full bg-yellow/30" />
                    <div className="absolute right-28 bottom-32 h-1.5 w-1.5 rounded-full bg-yellow/20" />
                </div>

                {/* Form Section */}
                <div className="flex items-center justify-center p-6 sm:p-10 lg:p-14">
                    <div className="w-full max-w-md">

                        {/* Mobile Logo */}
                        <div className="mb-12 flex items-center gap-3 lg:hidden">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink text-yellow">
                                <span className="text-lg font-black">
                                    V
                                </span>
                            </div>

                            <span className="text-2xl font-bold tracking-tight text-ink">
                                Vouchr
                            </span>
                        </div>

                        {/* Heading */}
                        <div className="mb-8">
                            <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-yellow-light text-ink">
                                <LockKeyhole className="h-5 w-5" />
                            </div>

                            <h2 className="text-3xl font-bold tracking-tight text-ink">
                                Welcome back
                            </h2>

                            <p className="mt-2 text-sm leading-6 text-muted">
                                Sign in to continue managing your
                                business.
                            </p>
                        </div>

                        {/* Form */}
                        <form
                            onSubmit={handleSubmit}
                            className="space-y-5"
                        >
                            {/* Email */}
                            <div>
                                <label
                                    htmlFor="email"
                                    className="mb-2 block text-sm font-semibold text-ink"
                                >
                                    Email address
                                </label>

                                <input
                                    id="email"
                                    type="email"
                                    name="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    placeholder="you@example.com"
                                    className="w-full rounded-xl border border-border bg-cream px-4 py-3.5 text-sm text-ink outline-none transition placeholder:text-subtle focus:border-yellow-dark focus:bg-white focus:ring-4 focus:ring-yellow-light"
                                />
                            </div>

                            {/* Password */}
                            <div>
                                <label
                                    htmlFor="password"
                                    className="mb-2 block text-sm font-semibold text-ink"
                                >
                                    Password
                                </label>

                                <input
                                    id="password"
                                    type="password"
                                    name="password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    placeholder="Enter your password"
                                    className="w-full rounded-xl border border-border bg-cream px-4 py-3.5 text-sm text-ink outline-none transition placeholder:text-subtle focus:border-yellow-dark focus:bg-white focus:ring-4 focus:ring-yellow-light"
                                />
                            </div>

                            {/* Error */}
                            {errorMessage && (
                                <div className="rounded-xl border border-danger/20 bg-danger/5 px-4 py-3 text-sm leading-5 text-danger">
                                    {errorMessage}
                                </div>
                            )}

                            {/* Success */}
                            {successMessage && (
                                <div className="rounded-xl border border-success/20 bg-success/5 px-4 py-3 text-sm leading-5 text-success">
                                    {successMessage}
                                </div>
                            )}

                            {/* Submit */}
                            <button
                                type="submit"
                                disabled={loading}
                                className="group flex w-full items-center justify-center gap-2 rounded-xl bg-ink px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-dark disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {loading
                                    ? "Logging in..."
                                    : "Login"}

                                {!loading && (
                                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                                )}
                            </button>
                        </form>

                        {/* Register */}
                        <p className="mt-8 text-center text-sm text-muted">
                            Don't have an account?{" "}

                            <Link
                                to="/register"
                                className="font-semibold text-ink underline decoration-yellow decoration-2 underline-offset-4 transition hover:text-yellow-dark"
                            >
                                Create one
                            </Link>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Login;