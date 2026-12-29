import {
    createContext,
    useContext,
    useState,
    useEffect
} from "react";

import type { ReactNode } from "react";

import {
    login as apiLogin,
    logout as apiLogout,
    getMe,
    getToken
} from "../services/api";

import type { User } from "../services/api";


// Interface do contexto
interface AuthContextType {
    user: User | null;
    loading: boolean;
    isAuthenticated: boolean;

    login: (
        email: string,
        password: string
    ) => Promise<void>;

    logout: () => void;
}


// Criar contexto
const AuthContext = createContext<AuthContextType | undefined>(
    undefined
);


// Provider
export function AuthProvider({children}: {children: ReactNode}) {

    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);


    // Verificar autenticação ao abrir a aplicação
    useEffect(() => {

        async function checkAuth() {

            const token = getToken();

            if (!token) {
                setLoading(false);
                return;
            }

            try {
                const currentUser = await getMe();

                setUser(currentUser);

            } catch {
                apiLogout();
                setUser(null);

            } finally {
                setLoading(false);
            }
        }

        function handleUnauthorized() {
            setUser(null);
        }

        window.addEventListener(
            "auth:unauthorized",
            handleUnauthorized
        );

        checkAuth();

        return () => {
            window.removeEventListener(
                "auth:unauthorized",
                handleUnauthorized
            );
        };

    }, []);


    // Login
    async function login(
        email: string,
        password: string
    ) {

        await apiLogin({
            email,
            password
        });

        try {
            const currentUser = await getMe();

            setUser(currentUser);

        } catch (error) {
            apiLogout();
            setUser(null);
            throw error;
        }
    }


    // Logout
    function logout() {

        apiLogout();

        setUser(null);
    }


    return (
        <AuthContext.Provider
            value={{
                user,
                loading,
                isAuthenticated: user !== null,
                login,
                logout
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}


// Hook personalizado
export function useAuth() {

    const context = useContext(AuthContext);

    if (context === undefined) {
        throw new Error(
            "useAuth deve ser utilizado dentro do AuthProvider"
        );
    }

    return context;
}