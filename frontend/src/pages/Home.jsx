import { useEffect, useState } from "react";
import { getCurrentUser } from "../services/api";
import { logout } from "../utils/auth";
import Loader from "../components/Loader";

function Home() {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadUser = async () => {
            try {
                const response = await getCurrentUser();

                setUser(response.data.user);
            } catch (error) {
                console.error("Failed to load user:", error);

                logout();
            } finally {
                setLoading(false);
            }
        };

        loadUser();
    }, []);

    const handleLogout = () => {
        logout();
        setUser(null);
    };

    if (loading) {
        return <Loader fullScreen />;
    }

    if (!user) {
        return <p>You are not logged in.</p>;
    }

    return (
        <div>
            <h1>Welcome, {user.name}</h1>
            <p>{user.email}</p>

            <button onClick={handleLogout}>
                Logout
            </button>
        </div>
    );
}

export default Home;