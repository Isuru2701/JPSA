import type { FastifyInstance } from "fastify";
import bcrypt from "bcrypt";
import { z } from "zod";
import type { Db } from "../db.js";
import { clearAuthCookie, requireAuth } from "../auth.js";

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8),
});

const changeEmailSchema = z.object({
  password: z.string().min(1),
  newEmail: z.string().email(),
});

/** Registers authenticated account-management routes: password, email, delete. */
export function registerAccountRoutes(app: FastifyInstance, db: Db) {
  app.put("/account/password", { preHandler: requireAuth }, async (request, reply) => {
    const parsed = changePasswordSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: parsed.error.flatten() });
    }

    const user = await db.user.findUnique({ where: { id: request.user!.userId } });
    if (!user || !(await bcrypt.compare(parsed.data.currentPassword, user.passwordHash))) {
      return reply.status(401).send({ error: "Current password is incorrect" });
    }

    const passwordHash = await bcrypt.hash(parsed.data.newPassword, 10);
    await db.user.update(user.id, { passwordHash });
    return { ok: true };
  });

  app.put("/account/email", { preHandler: requireAuth }, async (request, reply) => {
    const parsed = changeEmailSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: parsed.error.flatten() });
    }

    const user = await db.user.findUnique({ where: { id: request.user!.userId } });
    if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
      return reply.status(401).send({ error: "Password is incorrect" });
    }

    const existing = await db.user.findUnique({ where: { email: parsed.data.newEmail } });
    if (existing && existing.id !== user.id) {
      return reply.status(409).send({ error: "Email already in use" });
    }

    const updated = await db.user.update(user.id, { email: parsed.data.newEmail });
    return { user: { id: updated.id, email: updated.email } };
  });

  app.delete("/account", { preHandler: requireAuth }, async (request, reply) => {
    await db.user.delete(request.user!.userId);
    reply.header("Set-Cookie", clearAuthCookie());
    return { ok: true };
  });
}
