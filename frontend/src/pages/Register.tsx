import { useState } from "react";
import type { FormEvent } from "react";
import { BookOpen } from "lucide-react";

import { register } from "../services/api";

interface RegisterProps {
    onBack: () => void;
}

export default function Register({ onBack }: RegisterProps) {

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {

        event.preventDefault();

        setError("");

        if (password !== confirmPassword) {
            setError("As senhas não coincidem");
            return;
        }

        setLoading(true);

        try {

            await register({
                name,
                email,
                password
            });

            onBack();

        } catch (error) {

            setError(
                error instanceof Error
                    ? error.message
                    : "Erro ao realizar cadastro"
            );

        } finally {

            setLoading(false);
        }
    }

    return (

        <div className="min-h-screen flex flex-col items-center justify-center bg-slate-100 p-4">

            <div className="w-full max-w-sm bg-white rounded-2xl shadow-lg border border-slate-200 p-8">

                {/* Cabeçalho */}

                <div className="flex flex-col items-center mb-8">

                    <div className="bg-blue-600 text-white p-3 rounded-xl mb-4">

                        <BookOpen size={28} />

                    </div>

                    <h1 className="text-2xl font-bold text-slate-800">
                        My Notion
                    </h1>

                    <p className="text-sm text-slate-500 mt-2 text-center">
                        Comece a organizar suas ideias.
                    </p>

                </div>

                <h2 className="text-lg font-semibold text-slate-800 mb-5">
                    Criar sua conta
                </h2>

                {/* Formulário */}

                <form
                    onSubmit={handleSubmit}
                    className="flex flex-col gap-4"
                >

                    {/* Nome */}

                    <div className="flex flex-col gap-2">

                        <label
                            htmlFor="name"
                            className="text-sm font-medium text-slate-700"
                        >
                            Nome completo
                        </label>

                        <input
                            id="name"
                            type="text"
                            placeholder="Digite seu nome"
                            value={name}
                            onChange={e => setName(e.target.value)}
                            autoComplete="name"
                            minLength={2}
                            maxLength={100}
                            required
                            className="w-full px-3 py-3 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm text-slate-800"
                        />

                    </div>

                    {/* E-mail */}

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
                            maxLength={255}
                            required
                            className="w-full px-3 py-3 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm text-slate-800"
                        />

                    </div>

                    {/* Senha */}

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
                            placeholder="Mínimo de 8 caracteres"
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            autoComplete="new-password"
                            minLength={8}
                            maxLength={128}
                            required
                            className="w-full px-3 py-3 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm text-slate-800"
                        />

                    </div>

                    {/* Confirmar senha */}

                    <div className="flex flex-col gap-2">

                        <label
                            htmlFor="confirmPassword"
                            className="text-sm font-medium text-slate-700"
                        >
                            Confirmar senha
                        </label>

                        <input
                            id="confirmPassword"
                            type="password"
                            placeholder="Repita sua senha"
                            value={confirmPassword}
                            onChange={e => setConfirmPassword(e.target.value)}
                            autoComplete="new-password"
                            minLength={8}
                            maxLength={128}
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

                    {/* Botão de cadastro */}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 rounded-lg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed mt-2"
                    >
                        {loading ? "Cadastrando..." : "Criar conta"}
                    </button>

                </form>

                {/* Voltar ao login */}

                <div className="flex flex-wrap justify-center items-center gap-1 mt-6 pt-5 border-t border-slate-200">

                    <span className="text-sm text-slate-500">
                        Já possui uma conta?
                    </span>

                    <button
                        type="button"
                        onClick={onBack}
                        className="text-sm font-semibold text-blue-600 hover:underline cursor-pointer"
                    >
                        Entrar
                    </button>

                </div>

            </div>

            <p className="text-xs text-slate-400 mt-6 text-center">
                My Notion — Seu espaço de produtividade.
            </p>

        </div>
    );
}