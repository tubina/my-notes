import { useState } from "react";
import type { FormEvent } from "react";
import { BookOpen } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";

interface LoginProps {
    onRegister: () => void;
    onForgotPassword: () => void;
}

export default function Login({
    onRegister,
    onForgotPassword
}: LoginProps) {

    const { login } = useAuth();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {

        event.preventDefault();

        setError("");
        setLoading(true);

        try {

            await login(email, password);

        } catch (error) {

            setError(
                error instanceof Error
                    ? error.message
                    : "Erro ao realizar login"
            );

        } finally {

            setLoading(false);
        }
    }

    return (

        <div className="min-h-screen flex flex-col items-center justify-center bg-slate-100 p-4">

            <div className="w-full max-w-sm bg-white rounded-2xl shadow-lg border border-slate-200 p-8!">

                {/* Cabeçalho */}

                <div className="flex flex-col items-center mb-8">

                    <div className="bg-blue-600 text-white p-3 rounded-xl mb-4">
                        <BookOpen size={28} />
                    </div>

                    <h1 className="text-2xl font-bold text-slate-800">
                        My Notion
                    </h1>

                    <p className="text-sm text-slate-500 mt-2">
                        Organize suas ideias e tarefas.
                    </p>

                </div>

                

                <h2 className="text-lg font-semibold text-slate-800 mb-5">
                    Entrar na sua conta
                </h2>

                {/* Formulário */}

                <form
                    onSubmit={handleSubmit}
                    className="flex flex-col gap-4"
                >

                    <div className="flex flex-col gap-2">

                        <label
                            htmlFor="email"
                            className="text-sm font-medium text-slate-700"
                        >
                            E-mail
                        </label>

                        <input
                            id="email"
                            type="email"
                            placeholder="voce@email.com"
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            autoComplete="email"
                            required
                            className="w-full px-3 py-3 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm text-slate-800"
                        />

                    </div>

                    <div className="flex flex-col gap-2">

                        <label
                            htmlFor="password"
                            className="text-sm font-medium text-slate-700"
                        >
                            Senha
                        </label>

                        <input
                            id="password"
                            type="password"
                            placeholder="Digite sua senha"
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            autoComplete="current-password"
                            required
                            className="w-full px-3 py-3 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm text-slate-800"
                        />

                    </div>

                    {/* Mensagem de erro */}

                    {error && (

                        <p
                            role="alert"
                            className="bg-red-50 border border-red-200 text-red-600 rounded-lg p-3 text-sm"
                        >
                            {error}
                        </p>

                    )}

                    {/* Botão de login */}

                    <div className="flex justify-end">
                        <button
                            type="button"
                            onClick={onForgotPassword}
                            className="text-sm text-blue-600 hover:underline cursor-pointer"
                        >
                            Esqueci minha senha
                        </button>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 rounded-lg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed mt-2"
                    >
                        {loading ? "Entrando..." : "Entrar"}
                    </button>

                </form>

                {/* Cadastro */}

                <div className="flex flex-wrap justify-center items-center gap-1 mt-6 pt-5 border-t border-slate-200">

                    <span className="text-sm text-slate-500">
                        Ainda não tem conta?
                    </span>

                    <button
                        type="button"
                        onClick={onRegister}
                        className="text-sm font-semibold text-blue-600 hover:underline cursor-pointer"
                    >
                        Cadastre-se
                    </button>

                </div>

            </div>

            <p className="text-xs text-slate-400 mt-6">
                My Notion — Seu espaço de produtividade.
            </p>

        </div>
    );
}