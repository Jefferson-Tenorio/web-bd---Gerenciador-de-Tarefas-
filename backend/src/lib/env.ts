/**
 * Configuração da API, lida das variáveis de ambiente (.env).
 *
 * É o único arquivo que acessa `process.env`. Os valores padrão permitem rodar
 * em desenvolvimento sem configurar nada.
 */
export const env = {
  port: Number(process.env.PORT ?? 3000),
  frontendUrl: process.env.FRONTEND_URL ?? "http://localhost:5173",
  databaseUrl:
    process.env.DATABASE_URL ??
    "postgresql://webbd:webbd@localhost:5433/webbd",
  mongoUrl: process.env.MONGO_URL ?? "mongodb://localhost:27017/webbd",
  jwt: {
    secret: process.env.JWT_SECRET ?? "change-me",
    expiresInMs: Number(process.env.JWT_EXPIRES_IN_MS ?? 3600000),
    issuer: process.env.JWT_ISSUER ?? "webbd-api",
    audience: process.env.JWT_AUDIENCE ?? "webbd-client",
  },
};
