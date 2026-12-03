/**
 * Componente raiz: cabeçalho com o usuário logado e a tela atual.
 *
 * O app tem só duas telas, então não usa rotas: com sessão salva mostra o
 * TasksPage; sem sessão, o AuthPage. Quando a sessão some da store (logout ou
 * resposta 401 da API), o App desenha de novo e volta sozinho para o login.
 */
import { api } from "./api";
import { useAuthStore } from "./authStore";
import { AuthPage } from "./components/AuthPage";
import { TasksPage } from "./components/TasksPage";

export function App() {
  const username = useAuthStore((state) => state.username);
  const clearSession = useAuthStore((state) => state.clearSession);

  async function handleLogout() {
    // Sai da conta localmente mesmo se a API falhar (por exemplo, servidor fora do ar).
    await api.logout().catch(() => {});
    clearSession();
  }

  return (
    <>
      <header className="bg-white shadow-sm">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4">
          <h1 className="text-xl font-bold text-brand">
            web&amp;bd{" "}
            <span className="font-normal text-slate-500">tarefas</span>
          </h1>
          {username && (
            <div className="flex items-center gap-3 text-sm">
              <span>
                Olá, <strong>{username}</strong>
              </span>
              <button
                onClick={handleLogout}
                className="btn-ghost border border-slate-300"
              >
                Sair
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8">
        {username ? <TasksPage /> : <AuthPage />}
      </main>
    </>
  );
}
