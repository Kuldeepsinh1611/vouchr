import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { getMyBusiness } from "../services/api";

function BusinessSetupGuard({ children }) {
    const [loading, setLoading] = useState(true);
    const [hasBusiness, setHasBusiness] = useState(false);

    useEffect(() => {
        const checkBusiness = async () => {
            try {
                await getMyBusiness();
                setHasBusiness(true);
            } catch (error) {
                if (error.message === "Business not found") {
                    setHasBusiness(false);
                } else {
                    console.error("Failed to check business:", error);
                }
            } finally {
                setLoading(false);
            }
        };

        checkBusiness();
    }, []);

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-cream">
                <div className="text-sm font-medium text-muted">
                    Loading...
                </div>
            </div>
        );
    }

    if (!hasBusiness) {
        return <Navigate to="/business-setup" replace />;
    }

    return children;
}

export default BusinessSetupGuard;