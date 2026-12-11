import type { FastifyReply, FastifyRequest } from "fastify";
import jwt from "jsonwebtoken";

const AUTH_COOKIE_NAME = "self_authoring_token";
const AUTH_COOKIE_MAX_AGE = 60 * 60 * 24 * 30;
const JWT_SECRET = requireJwtSecret();

export interface JwtPayload {
  userId: string;
  email: string;
}

/** Reads the JWT secret from the environment and fails fast if it is missing. */
function requireJwtSecret(): string {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret) {
    throw new Error("JWT_SECRET must be set");
  }
  return secret;
}

/** Signs a JWT for the authenticated user. */
export function signToken(payload: JwtPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "30d" });
}

/** Verifies a JWT and returns the payload. */
export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, JWT_SECRET) as JwtPayload;
}

/** Formats the auth cookie used for browser sessions. */
export function setAuthCookie(token: string): string {
  return [
    `${AUTH_COOKIE_NAME}=${encodeURIComponent(token)}`,
    "HttpOnly",
    "Path=/",
    "SameSite=Strict",
    `Max-Age=${AUTH_COOKIE_MAX_AGE}`,
    process.env.NODE_ENV === "production" ? "Secure" : "",
  ]
    .filter(Boolean)
    .join("; ");
}

/** Returns a clearing cookie header for sign-out. */
export function clearAuthCookie(): string {
  return [
    `${AUTH_COOKIE_NAME}=`,
    "HttpOnly",
    "Path=/",
    "SameSite=Strict",
    "Max-Age=0",
    process.env.NODE_ENV === "production" ? "Secure" : "",
  ]
    .filter(Boolean)
    .join("; ");
}

/** Extracts the auth token from a bearer header or session cookie. */
function getAuthToken(request: FastifyRequest): string | null {
  const header = request.headers.authorization;
  if (header?.startsWith("Bearer ")) {
    const token = header.slice(7).trim();
    return token || null;
  }

  const cookieHeader = request.headers.cookie;
  if (!cookieHeader) {
    return null;
  }

  const cookies = cookieHeader.split(";").reduce<Record<string, string>>((result, part) => {
    const [rawName, ...rawValue] = part.trim().split("=");
    if (!rawName || rawValue.length === 0) {
      return result;
    }

    try {
      result[rawName] = decodeURIComponent(rawValue.join("="));
    } catch {
      result[rawName] = rawValue.join("=");
    }

    return result;
  }, {});

  return cookies[AUTH_COOKIE_NAME] ?? null;
}

/** Fastify preHandler that requires a valid JWT from a cookie or bearer header. */
export async function requireAuth(request: FastifyRequest, reply: FastifyReply) {
  const token = getAuthToken(request);
  if (!token) {
    return reply.status(401).send({ error: "Unauthorized" });
  }

  try {
    const payload = verifyToken(token);
    request.user = payload;
  } catch {
    return reply.status(401).send({ error: "Invalid token" });
  }
}

declare module "fastify" {
  interface FastifyRequest {
    user?: JwtPayload;
  }
}
