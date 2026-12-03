/**
 * Tabelas do banco RELACIONAL (Postgres): dados com estrutura fixa e regras de
 * integridade (username UNIQUE e FOREIGN KEY do token para o usuário).
 *
 * É aplicado pelo seed.ts (`npm run db:seed`, `db:reset` e `setup`). O
 * IF NOT EXISTS permite rodar várias vezes; para mudar uma tabela que já
 * existe, use `npm run db:reset`.
 */
CREATE TABLE IF NOT EXISTS users (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  username   TEXT        NOT NULL UNIQUE,
  password   TEXT        NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tokens JWT invalidados no logout (pelo jti), até expirarem.
CREATE TABLE IF NOT EXISTS token_denylist (
  jti        TEXT        PRIMARY KEY,
  user_id    UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
