/**
 * Acrescenta `req.user` ao tipo Request do Express.
 *
 * O middleware authenticate preenche esse campo, e os controllers de tarefas
 * o leem para saber de qual usuário são as tarefas.
 */
import type { AuthUser } from "../services/authService";

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}
