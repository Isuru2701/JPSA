import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import Database from "better-sqlite3";

type SqliteDatabase = InstanceType<typeof Database>;

/** Authoring programme modules stored on AuthoringDocument rows. */
export type AuthoringModule = "past" | "future" | "present" | "faults" | "virtues";

export interface UserRow {
  id: string;
  email: string;
  passwordHash: string;
  createdAt: string;
  resetTokenHash: string | null;
  resetTokenExpiresAt: string | null;
}

export interface UserProfileRow {
  id: string;
  userId: string;
  oceanResultId: string;
  assessment: unknown;
  presentOverview: unknown | null;
  updatedAt: string;
}

export interface AuthoringDocumentRow {
  id: string;
  userId: string;
  module: AuthoringModule;
  data: unknown;
  updatedAt: string;
}

type UserUpdate = Partial<
  Pick<UserRow, "email" | "passwordHash" | "resetTokenHash" | "resetTokenExpiresAt">
>;

/** Typed data layer used by the routes. */
export interface Db {
  user: {
    findUnique(args: { where: { id?: string; email?: string } }): UserRow | undefined;
    findByResetToken(hash: string, now: Date): UserRow | undefined;
    create(data: { email: string; passwordHash: string }): UserRow;
    update(id: string, data: UserUpdate): UserRow;
    delete(id: string): void;
  };
  userProfile: {
    findUnique(args: { where: { userId: string } }): UserProfileRow | undefined;
    update(args: { where: { userId: string }; data: { presentOverview: unknown } }): UserProfileRow;
  };
  authoringDocument: {
    findMany(args: { where: { userId: string } }): AuthoringDocumentRow[];
    findUnique(args: {
      where: { userId: string; module: AuthoringModule };
    }): AuthoringDocumentRow | undefined;
    upsert(args: {
      where: { userId: string; module: AuthoringModule };
      create: { userId: string; module: AuthoringModule; data: unknown };
      update: { data: unknown };
    }): AuthoringDocumentRow;
    update(args: {
      where: { userId: string; module: AuthoringModule };
      data: { data: unknown };
    }): AuthoringDocumentRow;
  };
}

/** Timestamps are stored as ISO strings (matching the previous Prisma output). */
function now(): string {
  return new Date().toISOString();
}

/** Resolves the database file from DATABASE_URL (`file:path` or a plain path). */
function resolveDbPath(): string {
  const raw = process.env.DATABASE_URL?.trim();
  if (!raw) return join(process.cwd(), "self-authoring.db");
  const path = raw.startsWith("file:") ? raw.slice("file:".length) : raw;
  if (path === ":memory:") return path;
  mkdirSync(dirname(path), { recursive: true });
  return path;
}

/**
 * SQL migrations, applied in order. Kept inline so the packaged desktop app
 * never has to resolve a filesystem path.
 */
const MIGRATIONS: { name: string; sql: string }[] = [
  {
    name: "001_init",
    sql: `
CREATE TABLE IF NOT EXISTS "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "createdAt" TEXT NOT NULL,
    "resetTokenHash" TEXT,
    "resetTokenExpiresAt" TEXT
);
CREATE TABLE IF NOT EXISTS "OceanResult" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "answers" TEXT NOT NULL,
    "scores" TEXT NOT NULL,
    "createdAt" TEXT NOT NULL,
    FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE TABLE IF NOT EXISTS "UserProfile" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "oceanResultId" TEXT NOT NULL,
    "assessment" TEXT NOT NULL,
    "presentOverview" TEXT,
    "updatedAt" TEXT NOT NULL,
    FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE TABLE IF NOT EXISTS "AuthoringDocument" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "module" TEXT NOT NULL CHECK ("module" IN ('past', 'future', 'present', 'faults', 'virtues')),
    "data" TEXT NOT NULL,
    "updatedAt" TEXT NOT NULL,
    FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "User_email_key" ON "User"("email");
CREATE INDEX IF NOT EXISTS "OceanResult_userId_idx" ON "OceanResult"("userId");
CREATE UNIQUE INDEX IF NOT EXISTS "UserProfile_userId_key" ON "UserProfile"("userId");
CREATE INDEX IF NOT EXISTS "AuthoringDocument_userId_idx" ON "AuthoringDocument"("userId");
CREATE UNIQUE INDEX IF NOT EXISTS "AuthoringDocument_userId_module_key" ON "AuthoringDocument"("userId", "module");
`,
  },
];

/** Applies any pending SQL migrations in order. */
function runMigrations(db: SqliteDatabase): void {
  db.exec(
    "CREATE TABLE IF NOT EXISTS _migrations (name TEXT PRIMARY KEY, appliedAt TEXT NOT NULL)"
  );
  const applied = new Set(
    (db.prepare("SELECT name FROM _migrations").all() as { name: string }[]).map((r) => r.name)
  );
  const apply = db.transaction((migration: { name: string; sql: string }) => {
    db.exec(migration.sql);
    db.prepare("INSERT INTO _migrations (name, appliedAt) VALUES (?, ?)").run(migration.name, now());
  });
  for (const migration of MIGRATIONS) {
    if (!applied.has(migration.name)) apply(migration);
  }
}

/** Parses a JSON column; tolerates legacy or missing values. */
function parseJson(value: unknown): unknown {
  if (value == null) return null;
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

const SELECT_USER =
  "SELECT id, email, passwordHash, createdAt, resetTokenHash, resetTokenExpiresAt FROM User";

/** Opens the SQLite database, applies migrations, and returns the data layer. */
export function createDb(): Db {
  const sqlite = new Database(resolveDbPath());
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  runMigrations(sqlite);

  const user: Db["user"] = {
    findUnique({ where }) {
      const [column, value] = Object.entries(where)[0] ?? [];
      if (!column || value === undefined) return undefined;
      return sqlite
        .prepare(`${SELECT_USER} WHERE ${column === "id" ? "id" : "email"} = ?`)
        .get(value) as UserRow | undefined;
    },
    findByResetToken(hash, nowDate) {
      return sqlite
        .prepare(`${SELECT_USER} WHERE resetTokenHash = ? AND resetTokenExpiresAt > ?`)
        .get(hash, nowDate.toISOString()) as UserRow | undefined;
    },
    create(data) {
      const row = { id: randomUUID(), createdAt: now(), ...data };
      sqlite
        .prepare(
          "INSERT INTO User (id, email, passwordHash, createdAt) VALUES (@id, @email, @passwordHash, @createdAt)"
        )
        .run(row);
      return { ...row, resetTokenHash: null, resetTokenExpiresAt: null };
    },
    update(id, data) {
      const keys = Object.keys(data);
      if (keys.length) {
        sqlite
          .prepare(`UPDATE User SET ${keys.map((k) => `${k} = @${k}`).join(", ")} WHERE id = @id`)
          .run({ ...data, id });
      }
      return user.findUnique({ where: { id } })!;
    },
    delete(id) {
      sqlite.prepare("DELETE FROM User WHERE id = ?").run(id);
    },
  };

  const findProfile = (userId: string): UserProfileRow | undefined => {
    const row = sqlite.prepare("SELECT * FROM UserProfile WHERE userId = ?").get(userId) as
      | Record<string, unknown>
      | undefined;
    if (!row) return undefined;
    return {
      ...(row as unknown as UserProfileRow),
      assessment: parseJson(row.assessment),
      presentOverview: parseJson(row.presentOverview),
    };
  };

  const userProfile: Db["userProfile"] = {
    findUnique({ where }) {
      return findProfile(where.userId);
    },
    update({ where, data }) {
      sqlite
        .prepare("UPDATE UserProfile SET presentOverview = ?, updatedAt = ? WHERE userId = ?")
        .run(JSON.stringify(data.presentOverview), now(), where.userId);
      return findProfile(where.userId)!;
    },
  };

  const findDocument = (userId: string, module: AuthoringModule): AuthoringDocumentRow | undefined => {
    const row = sqlite
      .prepare("SELECT * FROM AuthoringDocument WHERE userId = ? AND module = ?")
      .get(userId, module) as Record<string, unknown> | undefined;
    if (!row) return undefined;
    return { ...(row as unknown as AuthoringDocumentRow), data: parseJson(row.data) };
  };

  const authoringDocument: Db["authoringDocument"] = {
    findMany({ where }) {
      const rows = sqlite
        .prepare("SELECT * FROM AuthoringDocument WHERE userId = ?")
        .all(where.userId) as Record<string, unknown>[];
      return rows.map((row) => ({
        ...(row as unknown as AuthoringDocumentRow),
        data: parseJson(row.data),
      }));
    },
    findUnique({ where }) {
      return findDocument(where.userId, where.module);
    },
    upsert({ where, create }) {
      sqlite
        .prepare(
          `INSERT INTO AuthoringDocument (id, userId, module, data, updatedAt)
           VALUES (@id, @userId, @module, @data, @updatedAt)
           ON CONFLICT (userId, module) DO UPDATE SET data = excluded.data, updatedAt = excluded.updatedAt`
        )
        .run({
          id: randomUUID(),
          userId: create.userId,
          module: create.module,
          data: JSON.stringify(create.data),
          updatedAt: now(),
        });
      return findDocument(where.userId, where.module)!;
    },
    update({ where, data }) {
      sqlite
        .prepare("UPDATE AuthoringDocument SET data = ?, updatedAt = ? WHERE userId = ? AND module = ?")
        .run(JSON.stringify(data.data), now(), where.userId, where.module);
      return findDocument(where.userId, where.module)!;
    },
  };

  return { user, userProfile, authoringDocument };
}
