/**
 * Regras de autenticação: cadastro, login, logout e validação do token.
 *
 * Usuários e tokens revogados ficam no POSTGRES (via Prisma), e a senha é
 * guardada só como hash bcrypt. O login gera um JWT com um id único (jti).
 * O logout coloca esse jti na denylist, então o token deixa de valer na hora,
 * mesmo antes de expirar.
 */
import bcrypt from "bcryptjs";
import crypto from "crypto";
import jwt from "jsonwebtoken";

import { AppError } from "../lib/appError";
import { prisma } from "../lib/database";
import { env } from "../lib/env";

const BCRYPT_COST = 10;

export interface AuthUser {
  userId: string;
  username: string;
}

interface DecodedToken extends AuthUser {
  jti: string; // id único do token, usado para revogá-lo no logout
  exp: number; // expiração, em segundos desde 1970
}

export async function register(username: string, password: string) {
  if (username.trim().length < 3 || password.length < 6) {
    throw new AppError(
      "Usuário precisa de 3+ caracteres e senha de 6+ caracteres",
      400,
    );
  }

  const existingUser = await prisma.user.findUnique({ where: { username } });
  if (existingUser) {
    throw new AppError("Nome de usuário já existe", 409);
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
  const user = await prisma.user.create({
    data: { username: username.trim(), password: passwordHash },
  });
  return { id: user.id, username: user.username };
}

export async function login(username: string, password: string) {
  const user = await prisma.user.findUnique({ where: { username } });
  // Mesma mensagem nos dois casos, para não revelar se o usuário existe.
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new AppError("Usuário ou senha inválidos", 401);
  }

  return signToken({ userId: user.id, username: user.username });
}

export async function logout(token: string | undefined) {
  if (!token) return;
  try {
    const { jti, userId, exp } = verifyToken(token);
    await prisma.tokenDenylist.create({
      data: { jti, userId, expiresAt: new Date(exp * 1000) },
    });
  } catch {
    // Token já inválido ou expirado: não há nada a revogar.
  }
}

/** Usado pelo middleware authenticate: o token precisa ser válido E não revogado. */
export async function authenticateToken(token: string): Promise<AuthUser> {
  let decodedToken: DecodedToken;
  try {
    decodedToken = verifyToken(token);
  } catch {
    throw new AppError("Token inválido ou expirado", 401);
  }

  const revokedToken = await prisma.tokenDenylist.findUnique({
    where: { jti: decodedToken.jti },
  });
  if (revokedToken) {
    throw new AppError("Sessão encerrada, faça login", 401);
  }

  return { userId: decodedToken.userId, username: decodedToken.username };
}

// ---- JWT ---------------------------------------------------------------

function signToken(user: AuthUser): string {
  return jwt.sign(user, env.jwt.secret, {
    algorithm: "HS256",
    expiresIn: Math.floor(env.jwt.expiresInMs / 1000),
    jwtid: crypto.randomUUID(),
    issuer: env.jwt.issuer,
    audience: env.jwt.audience,
  });
}

/** Lança erro se a assinatura, a expiração, o issuer ou o audience não baterem. */
function verifyToken(token: string): DecodedToken {
  return jwt.verify(token, env.jwt.secret, {
    algorithms: ["HS256"],
    issuer: env.jwt.issuer,
    audience: env.jwt.audience,
  }) as DecodedToken;
}
