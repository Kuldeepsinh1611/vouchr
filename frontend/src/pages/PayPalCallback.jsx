import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, CreditCard } from "lucide-react";

const PayPalCallback = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();

    const [message, setMessage] = useState(
        "Processing PayPal connection..."
    );

    useEffect(() => {
        const params = Object.fromEntries(searchParams.entries());
        // console.log("PayPal callback params:", params);

        setMessage(
            "PayPal returned successfully. You can now head back to Settings to check your payment status."
        );
    }, [searchParams]);

    return (
        <div className="vouchr-aurora-bg flex min-h-screen items-center justify-center px-4 py-8">
            <div className="vouchr-shell vouchr-fade-up w-full max-w-md rounded-[30px] p-8 text-center sm:p-10">
                <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-ink shadow-md">
                    <img
                        src="/vouchr-logo.svg"
                        alt="Vouchr"
                        className="h-9 w-9 object-contain"
                    />
                </div>

                <div className="mx-auto mb-4 inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#eaf3fe] text-[#1d5fbf]">
                    <CreditCard size={20} />
                </div>

                <h1 className="text-2xl font-bold tracking-tight text-ink">
                    PayPal Connection
                </h1>

                <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted">
                    {message}
                </p>

                <div className="mx-auto mt-5 inline-flex items-center gap-2 rounded-full bg-[#e6f7ef] px-3.5 py-1.5 text-xs font-semibold text-[#0f7d52]">
                    <CheckCircle2 size={15} />
                    Callback received
                </div>

                <div className="mt-7">
                    <button
                        type="button"
                        onClick={() => navigate("/settings")}
                        className="vouchr-btn-primary w-full py-3"
                    >
                        <ArrowLeft size={15} />
                        Back to Settings
                    </button>
                </div>
            </div>
        </div>
    );
};

export default PayPalCallback;