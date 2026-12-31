import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CheckCircle2, CreditCard } from "lucide-react";

const PayPalCallback = () => {
    const [searchParams] = useSearchParams();

    const [message, setMessage] = useState(
        "Processing PayPal connection..."
    );

    useEffect(() => {
        const params = Object.fromEntries(
            searchParams.entries()
        );

        console.log("PayPal callback params:", params);

        setMessage(
            "PayPal returned successfully. Check the browser console."
        );
    }, [searchParams]);

    return (
        <div className="flex min-h-screen items-center justify-center bg-cream px-4 py-8">
            <div className="w-full max-w-md overflow-hidden rounded-2xl border border-border bg-white shadow-[0_16px_50px_rgba(17,17,17,0.08)]">
                {/* Gold accent */}
                <div className="h-1 bg-gradient-to-r from-yellow-dark via-yellow to-yellow-light" />

                <div className="p-8 text-center sm:p-10">
                    {/* Icon */}
                    <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-yellow-light text-ink">
                        <CreditCard size={25} />
                    </div>

                    {/* Heading */}
                    <h1 className="text-xl font-bold tracking-tight text-ink">
                        PayPal Connection
                    </h1>

                    {/* Message */}
                    <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted">
                        {message}
                    </p>

                    {/* Success indicator */}
                    <div className="mx-auto mt-6 inline-flex items-center gap-2 rounded-full border border-border bg-cream px-3 py-1.5">
                        <CheckCircle2
                            size={15}
                            className="text-success"
                        />

                        <span className="text-xs font-semibold text-muted">
                            Callback received
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PayPalCallback;