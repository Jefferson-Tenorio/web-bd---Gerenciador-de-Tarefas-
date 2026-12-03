/**
 * Tela de login e de cadastro.
 *
 * As duas usam o mesmo formulário, e `mode` decide qual endpoint chamar. O
 * login bem-sucedido salva a sessão na store, e o App troca para a tela de
 * tarefas. Depois do cadastro, a tela volta ao modo login com uma mensagem verde.
 */
import { useState, type FormEvent } from "react";

import { api, getErrorMessage } from "../api";
import { useAuthStore } from "../authStore";

interface Feedback {
  type: "error" | "success";
  text: string;
}

export function AuthPage() {
  const saveSession = useAuthStore((state) => state.saveSession);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isLogin = mode === "login";
  const submitLabel = isLogin ? "Entrar" : "Cadastrar";

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      if (isLogin) {
        saveSession(await api.login(username, password));
      } else {
        await api.register(username, password);
        setMode("login");
        setPassword("");
        setFeedback({
          type: "success",
          text: "Conta criada! Agora faça login.",
        });
      }
    } catch (error) {
      setFeedback({ type: "error", text: getErrorMessage(error) });
    } finally {
      setSubmitting(false);
    }
  }

  function toggleMode() {
    setMode(isLogin ? "register" : "login");
    setFeedback(null);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto mt-10 flex max-w-sm flex-col gap-3 rounded-xl bg-white p-8 shadow"
    >
      <h2 className="mb-3 text-center text-2xl font-bold">
        {isLogin ? "Entrar" : "Criar conta"}
      </h2>

      {/* Validação nativa do navegador (required/minLength); a regra de verdade fica na API. */}
      <input
        className="input"
        placeholder="Usuário"
        autoComplete="username"
        required
        minLength={3}
        value={username}
        onChange={(e) => setUsername(e.target.value)}
      />
      <input
        className="input"
        type="password"
        placeholder="Senha"
        autoComplete={isLogin ? "current-password" : "new-password"}
        required
        minLength={6}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />

      {feedback && (
        <p
          className={
            feedback.type === "error"
              ? "text-sm text-red-600"
              : "text-sm text-emerald-600"
          }
        >
          {feedback.text}
        </p>
      )}

      <button type="submit" disabled={submitting} className="btn-primary">
        {submitting ? "Carregando..." : submitLabel}
      </button>

      <p className="text-center text-sm text-slate-600">
        {isLogin ? "Não tem conta? " : "Já tem conta? "}
        <button
          type="button"
          onClick={toggleMode}
          className="text-brand underline"
        >
          {isLogin ? "Cadastre-se" : "Entrar"}
        </button>
      </p>
    </form>
  );
}
