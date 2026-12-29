import { useState } from "react";
import { useAuth } from "./contexts/AuthContext";

import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import App from "./App";

type Page =
    | "login"
    | "register"
    | "forgot-password"
    | "reset-password";

export default function AppRoutes() {

    const { isAuthenticated, loading, logout } = useAuth();

    const [page, setPage] = useState<Page>(() => {

        if (window.location.pathname === "/reset-password") {
            return "reset-password";
        }

        return "login";
    });

    function goToLogin() {
        window.history.replaceState(null, "", "/");

        logout();

        setPage("login");
    }

    if (loading) {
        return <h1>Carregando...</h1>;
    }

    if (page === "reset-password") {
        return <ResetPassword onBack={goToLogin} />;
    }

    if (isAuthenticated) {
        return <App />;
    }

    if (page === "register") {
        return (
            <Register
                onBack={() => setPage("login")}
            />
        );
    }

    if (page === "forgot-password") {
        return (
            <ForgotPassword
                onBack={() => setPage("login")}
            />
        );
    }

    return (
        <Login
            onRegister={() => setPage("register")}
            onForgotPassword={() => setPage("forgot-password")}
        />
    );
}