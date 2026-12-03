/**
 * Ponto de entrada da API.
 *
 * Monta o app Express (middlewares globais, rotas e tratamento de erros, nesta
 * ordem) e só começa a aceitar requisições depois de conectar no Postgres e no
 * MongoDB.
 */
import cors from "cors";
import express from "express";

import { connectDatabases } from "./lib/database";
import { env } from "./lib/env";
import { errorHandler } from "./middlewares/errorHandler";
import { requestLogger } from "./middlewares/requestLogger";
import { router } from "./routes";

const app = express();

app.use(cors({ origin: env.frontendUrl }));
app.use(express.json());
app.use(requestLogger);
app.use(router);
// Precisa ser o último: recebe os erros lançados em qualquer rota acima.
app.use(errorHandler);

connectDatabases()
  .then(() =>
    app.listen(env.port, () =>
      console.log(`API rodando em http://localhost:${env.port}`),
    ),
  )
  .catch((error) => {
    console.error("Falha ao iniciar a API:", error);
    process.exit(1);
  });
