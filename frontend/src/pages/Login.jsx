import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, LockKeyhole } from "lucide-react";
import { loginUser } from "../services/api";
import AuthShell from "../components/AuthShell";
import Loader from "../components/Loader";
import { useToast } from "../components/ToastContext";

function Login() {
    const [formData, setFormData] = useState({
        email: "",
        password: "",
    });
    const [showPassword, setShowPassword] = useState(false);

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
                toast.success(
                    response?.data?.user?.name
                        ? `Welcome back, ${response.data.user.name.split(" ")[0]}!`
                        : "Signed in to your workspace.",
                    "Login successful"
                );
                navigate("/");
            }
        } catch (error) {
            setErrorMessage(error.message);
            toast.error(error.message || "Invalid email or password.", "Login failed");
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            {loading && <Loader fullScreen />}
            <AuthShell mode="login">
                {({ onSwitchMode }) => (
                    <div className="vouchr-fade-up">
                        <div className="mb-7">
                            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#f3eefe] text-[#5538a8]">
                                <LockKeyhole className="h-5 w-5" />
                            </div>

                            <h2 className="text-3xl font-bold tracking-tight text-ink">
                                Welcome back
                            </h2>

                            <p className="mt-1.5 text-sm leading-6 text-muted">
                                Sign in to continue managing your invoices and clients.
                            </p>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-4">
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
                                        placeholder="Enter your password"
                                        autoComplete="current-password"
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
                                {loading ? "Signing in..." : "Sign in to workspace"}
                                {!loading && (
                                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                                )}
                            </button>
                        </form>

                        <p className="mt-7 text-center text-sm text-muted">
                            Don't have an account?{" "}
                            <button
                                type="button"
                                onClick={() => onSwitchMode("register")}
                                className="font-semibold text-ink underline decoration-[#c4b5fd] decoration-2 underline-offset-4 transition hover:text-[#5538a8] cursor-pointer"
                            >
                                Create one
                            </button>
                        </p>
                    </div>
                )}
            </AuthShell>
        </>
    );
}

export default Login;