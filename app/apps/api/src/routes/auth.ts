import type { FastifyInstance } from "fastify";
import bcrypt from "bcrypt";
import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import type { Db } from "../db.js";
import { clearAuthCookie, requireAuth, setAuthCookie, signToken } from "../auth.js";

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

const resetPasswordSchema = z.object({
  token: z.string().min(1),
  password: z.string().min(8),
});

const RESET_TOKEN_TTL_MS = 60 * 60 * 1000;

/** Hashes a raw reset token for storage/lookup. */
function hashResetToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Registers auth routes: register, login, me. */
export function registerAuthRoutes(app: FastifyInstance, db: Db) {
  app.post(
    "/auth/register",
    {
      config: {
        rateLimit: { max: 5, timeWindow: 60_000 },
      },
    },
    async (request, reply) => {
      const parsed = registerSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: parsed.error.flatten() });
      }

      const { email, password } = parsed.data;
      const existing = await db.user.findUnique({ where: { email } });
      if (existing) {
        return reply.status(409).send({ error: "Email already registered" });
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const user = await db.user.create({ email, passwordHash });
      reply.header("Set-Cookie", setAuthCookie(signToken({ userId: user.id, email: user.email })));
      return { user: { id: user.id, email: user.email } };
    }
  );

  app.post(
    "/auth/login",
    {
      config: {
        rateLimit: { max: 10, timeWindow: 60_000 },
      },
    },
    async (request, reply) => {
      const parsed = loginSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: parsed.error.flatten() });
      }

      const { email, password } = parsed.data;
      const user = await db.user.findUnique({ where: { email } });
      if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
        return reply.status(401).send({ error: "Invalid email or password" });
      }

      reply.header("Set-Cookie", setAuthCookie(signToken({ userId: user.id, email: user.email })));
      return { user: { id: user.id, email: user.email } };
    }
  );

  app.post(
    "/auth/forgot-password",
    {
      config: {
        rateLimit: { max: 5, timeWindow: 60_000 },
      },
    },
    async (request, reply) => {
      const parsed = forgotPasswordSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: parsed.error.flatten() });
      }

      const user = await db.user.findUnique({ where: { email: parsed.data.email } });
      if (user) {
        const rawToken = randomBytes(32).toString("hex");
        await db.user.update(user.id, {
          resetTokenHash: hashResetToken(rawToken),
          resetTokenExpiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS).toISOString(),
        });
        const appUrl = process.env.APP_URL ?? "http://localhost:8080";
        // No email provider is configured yet — log the link so an operator can relay it manually.
        app.log.info(
          { email: user.email, resetUrl: `${appUrl}/reset-password?token=${rawToken}` },
          "Password reset requested"
        );
      }

      // Always respond the same way, whether or not the email is registered.
      return { ok: true };
    }
  );

  app.post(
    "/auth/reset-password",
    {
      config: {
        rateLimit: { max: 10, timeWindow: 60_000 },
      },
    },
    async (request, reply) => {
      const parsed = resetPasswordSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: parsed.error.flatten() });
      }

      const { token, password } = parsed.data;
      const user = db.user.findByResetToken(hashResetToken(token), new Date());
      if (!user) {
        return reply.status(400).send({ error: "This reset link is invalid or has expired." });
      }

      const passwordHash = await bcrypt.hash(password, 10);
      await db.user.update(user.id, { passwordHash, resetTokenHash: null, resetTokenExpiresAt: null });

      return { ok: true };
    }
  );

  app.post("/auth/logout", async (_request, reply) => {
    reply.header("Set-Cookie", clearAuthCookie());
    return { ok: true };
  });

  app.get("/auth/me", { preHandler: requireAuth }, async (request) => {
    const user = await db.user.findUnique({
      where: { id: request.user!.userId },
    });
    return user
      ? { user: { id: user.id, email: user.email, createdAt: user.createdAt } }
      : { user: null };
  });
}
