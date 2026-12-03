/**
 * Todos os endpoints da API em um só lugar.
 *
 * Liga cada rota ao seu controller e aos middlewares que ela exige: o limite
 * de tentativas no login e o `authenticate` nas rotas de tarefas.
 */
import { Router } from "express";
import { rateLimit } from "express-rate-limit";

import * as auth from "./controllers/authController";
import * as tasks from "./controllers/taskController";
import { getDatabaseStatus } from "./lib/database";
import { authenticate } from "./middlewares/authenticate";

export const router = Router();

// Proteção contra força bruta: 5 tentativas de login a cada 15 minutos por IP.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { message: "Muitas tentativas de login, tente mais tarde" },
});

router.get("/health", async (_req, res) => {
  const databaseStatus = await getDatabaseStatus();
  const allHealthy =
    databaseStatus.postgres === "ok" && databaseStatus.mongo === "ok";
  res.status(allHealthy ? 200 : 503).json(databaseStatus);
});

router.post("/auth/register", auth.register);
router.post("/auth/login", loginLimiter, auth.login);
router.post("/auth/logout", auth.logout);

router.get("/tasks", authenticate, tasks.list);
router.post("/tasks", authenticate, tasks.create);
router.patch("/tasks/:id", authenticate, tasks.update);
router.delete("/tasks/:id", authenticate, tasks.remove);
