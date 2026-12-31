import { useState } from "react";
import { ArrowRight, Eye, EyeOff, UserPlus } from "lucide-react";
import { registerUser } from "../services/api";
import AuthShell from "../components/AuthShell";
import Loader from "../components/Loader";
import { useToast } from "../components/ToastContext";

function Register() {
    const toast = useToast();
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        password: "",
    });
    const [showPassword, setShowPassword] = useState(false);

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

            const response = await registerUser(formData);

            setSuccessMessage(response.message);
            toast.success(response.message || "Your account is ready. Please sign in.", "Account created");

            setFormData({
                name: "",
                email: "",
                password: "",
            });
        } catch (error) {
            setErrorMessage(error.message);
            toast.error(error.message || "Could not create account.", "Registration failed");
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            {loading && <Loader fullScreen />}
            <AuthShell mode="register">
                {({ onSwitchMode }) => (
                    <div className="vouchr-fade-up">
                        <div className="mb-7">
                            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#fce7f3] text-[#9d2769]">
                                <UserPlus className="h-5 w-5" />
                            </div>

                            <h2 className="text-3xl font-bold tracking-tight text-ink">
                                Create your account
                            </h2>

                            <p className="mt-1.5 text-sm leading-6 text-muted">
                                Start organizing invoices, clients, and revenue with Vouchr.
                            </p>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label
                                    htmlFor="name"
                                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted"
                                >
                                    Full name
                                </label>

                                <input
                                    id="name"
                                    type="text"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    placeholder="Enter your full name"
                                    autoComplete="name"
                                    required
                                    className="vouchr-input"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="email"
                                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted"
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
                                    autoComplete="email"
                                    required
                                    className="vouchr-input"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="password"
                                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted"
                                >
                                    Password
                                </label>

                                <div className="relative">
                                    <input
                                        id="password"
                                        type={showPassword ? "text" : "password"}
                                        name="password"
                                        value={formData.password}
                                        onChange={handleChange}
                                        placeholder="Create a strong password"
                                        autoComplete="new-password"
                                        required
                                        className="vouchr-input pr-11"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword((prev) => !prev)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-subtle transition hover:text-ink cursor-pointer"
                                        aria-label={showPassword ? "Hide password" : "Show password"}
                                    >
                                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                    </button>
                                </div>
                            </div>

                            {/* {errorMessage && (
                                <div className="rounded-2xl border border-[#f5c2cf] bg-[#fdecef] px-4 py-3 text-xs font-medium text-[#c81e45]">
                                    {errorMessage}
                                </div>
                            )}

                            {successMessage && (
                                <div className="rounded-2xl border border-[#bce7d5] bg-[#e6f7ef] px-4 py-3 text-xs font-medium text-[#0f7d52]">
                                    {successMessage}
                                </div>
                            )} */}

                            <button
                                type="submit"
                                disabled={loading}
                                className="vouchr-btn-primary group mt-2 w-full py-3.5"
                            >
                                {loading ? "Creating account..." : "Create account"}
                                {!loading && (
                                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                                )}
                            </button>
                        </form>

                        <p className="mt-7 text-center text-sm text-muted">
                            Already have an account?{" "}
                            <button
                                type="button"
                                onClick={() => onSwitchMode("login")}
                                className="font-semibold text-ink underline decoration-[#f9a8d4] decoration-2 underline-offset-4 transition hover:text-[#9d2769] cursor-pointer"
                            >
                                Sign in
                            </button>
                        </p>
                    </div>
                )}
            </AuthShell>
        </>
    );
}

export default Register;