import { useState } from "react";
import type { FormEvent } from "react";
import { LockKeyhole, ArrowLeft } from "lucide-react";
import { resetPassword } from "../services/api";

interface ResetPasswordProps {
    onBack: () => void;
}

export default function ResetPassword({
    onBack
}: ResetPasswordProps) {

    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    const params = new URLSearchParams(window.location.search);
    const token = params.get("token");

    async function handleSubmit(
        event: FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        setError("");
        setMessage("");

        if (!token) {
            setError("Token de recuperação inválido");
            return;
        }

        if (password !== confirmPassword) {
            setError("As senhas não coincidem");
            return;
        }

        setLoading(true);

        try {
            const response = await resetPassword(
                token,
                password
            );

            setMessage(response.message);
            setPassword("");
            setConfirmPassword("");

            window.history.replaceState(
                null,
                "",
                "/reset-password"
            );

        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : "Erro ao redefinir senha"
            );
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-100 p-4">

            <div className="w-full max-w-sm bg-white rounded-2xl shadow-lg border border-slate-200 p-8">

                <div className="flex flex-col items-center mb-8">

                    <div className="bg-blue-600 text-white p-3 rounded-xl mb-4">
                        <LockKeyhole size={28} />
                    </div>

                    <h1 className="text-2xl font-bold text-slate-800">
                        Redefinir senha
                    </h1>

                    <p className="text-sm text-slate-500 mt-2 text-center">
                        Crie uma nova senha para sua conta.
                    </p>

                </div>

                {message ? (

                    <div
                        role="status"
                        className="bg-green-50 text-green-700 p-4 rounded-lg text-sm"
                    >
                        {message}
                    </div>

                ) : !token ? (

                    <div
                        role="alert"
                        className="bg-red-50 text-red-600 p-4 rounded-lg text-sm"
                    >
                        Link de recuperação inválido.
                        Solicite um novo link.
                    </div>

                ) : (

                    <form
                        onSubmit={handleSubmit}
                        className="flex flex-col gap-4"
                    >

                        <div className="flex flex-col gap-2">

                            <label
                                htmlFor="password"
                                className="text-sm font-medium text-slate-700"
                            >
                                Nova senha
                            </label>

                            <input
                                id="password"
                                type="password"
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                placeholder="Mínimo de 8 caracteres"
                                autoComplete="new-password"
                                minLength={8}
                                maxLength={128}
                                required
                                className="w-full px-3 py-3 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                            />

                        </div>

                        <div className="flex flex-col gap-2">

                            <label
                                htmlFor="confirmPassword"
                                className="text-sm font-medium text-slate-700"
                            >
                                Confirmar nova senha
                            </label>

                            <input
                                id="confirmPassword"
                                type="password"
                                value={confirmPassword}
                                onChange={e => setConfirmPassword(e.target.value)}
                                placeholder="Repita sua senha"
                                autoComplete="new-password"
                                minLength={8}
                                maxLength={128}
                                required
                                className="w-full px-3 py-3 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                            />

                        </div>

                        {error && (
                            <p
                                role="alert"
                                className="bg-red-50 text-red-600 p-3 rounded-lg text-sm"
                            >
                                {error}
                            </p>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 rounded-lg cursor-pointer disabled:opacity-50"
                        >
                            {loading
                                ? "Alterando senha..."
                                : "Alterar senha"}
                        </button>

                    </form>

                )}

                <button
                    type="button"
                    onClick={onBack}
                    className="flex items-center justify-center gap-2 w-full mt-6 text-sm text-slate-500 hover:text-blue-600 cursor-pointer"
                >
                    <ArrowLeft size={16} />
                    Voltar para o login
                </button>

            </div>

        </div>
    );
}