export const getAccessToken = () => {
    return localStorage.getItem("access_token");
};

export const getCurrentUser = () => {
    const user = localStorage.getItem("user");

    return user ? JSON.parse(user) : null;
};

export const isAuthenticated = () => {
    return !!getAccessToken();
};

export const logout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("user");
};