import { useState } from "react";
import type { FormEvent } from "react";
import { Mail, ArrowLeft } from "lucide-react";
import { forgotPassword } from "../services/api";

interface ForgotPasswordProps {
    onBack: () => void;
}

export default function ForgotPassword({
    onBack
}: ForgotPasswordProps) {

    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    async function handleSubmit(
        event: FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        setError("");
        setMessage("");
        setLoading(true);

        try {
            const response = await forgotPassword(email);

            setMessage(response.message);

        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : "Erro ao solicitar recuperação"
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
                        <Mail size={28} />
                    </div>

                    <h1 className="text-2xl font-bold text-slate-800">
                        Recuperar senha
                    </h1>

                    <p className="text-sm text-slate-500 mt-2 text-center">
                        Informe seu e-mail para receber
                        um link de recuperação.
                    </p>

                </div>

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
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            placeholder="voce@email.com"
                            autoComplete="email"
                            required
                            className="w-full px-3 py-3 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                        />

                    </div>

                    {error && (
                        <p role="alert" className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">
                            {error}
                        </p>
                    )}

                    {message && (
                        <p role="status" className="bg-green-50 text-green-700 p-3 rounded-lg text-sm">
                            {message}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 rounded-lg cursor-pointer disabled:opacity-50"
                    >
                        {loading
                            ? "Enviando..."
                            : "Enviar link de recuperação"}
                    </button>

                </form>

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