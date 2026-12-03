/**
 * Sessão do usuário (nome e token JWT), guardada com Zustand.
 *
 * O `persist` salva a sessão no localStorage, na chave "webbd-auth", então o
 * usuário continua logado ao recarregar a página. Os componentes leem a sessão
 * com o hook `useAuthStore`, e o api.ts lê o token com `useAuthStore.getState()`.
 */
import { create } from "zustand";
import { persist } from "zustand/middleware";

interface AuthState {
  username: string | null;
  token: string | null;
  saveSession: (session: { username: string; token: string }) => void;
  clearSession: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      username: null,
      token: null,
      saveSession: ({ username, token }) => set({ username, token }),
      clearSession: () => set({ username: null, token: null }),
    }),
    { name: "webbd-auth" },
  ),
);
