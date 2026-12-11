import type { FastifyInstance } from "fastify";
import type { FutureAuthoringData, PastAuthoringData, PresentAuthoringData } from "@self-authoring/shared";
import {
  FUTURE_GOAL_MAX,
  FUTURE_GOAL_MIN,
  FUTURE_INSTRUCTION_SCREENS,
  FUTURE_STAGE1_PROMPTS,
  PAST_EPOCH_MAX,
  PAST_EPOCH_MIN,
  PAST_EXPERIENCE_MAX,
  PAST_EXPERIENCE_MIN,
  PAST_INTRO_SCREENS,
  PRESENT_FINAL_MAX,
  isPresentProgrammeComplete,
  normalizeFutureData,
  normalizePastData,
  normalizePresentData,
} from "@self-authoring/shared";
import type { AuthoringModule, Db } from "../db.js";
import { z } from "zod";
import { generatePresentOverview } from "../ai/present-overview.js";
import { requireAuth } from "../auth.js";
import { oceanItems } from "../scoring.js";

const traitSchema = z.enum(["O", "C", "E", "A", "N"]);
const likertSchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
]);

const presentOverviewSchema = z
  .object({
    summary: z.string(),
    faultPatterns: z.array(z.string()),
    virtueStrengths: z.array(z.string()),
    growthAreas: z.array(z.string()),
    actionableRecommendations: z.array(z.string()),
  })
  .strict();

const presentReflectionSchema = z
  .object({
    example: z.string(),
    lesson: z.string(),
    betterOutcome: z.string().optional(),
  })
  .strict();

const presentItemSchema = z
  .object({
    itemId: z.string(),
    text: z.string(),
    trait: traitSchema,
    order: z.number().int().min(1).max(PRESENT_FINAL_MAX),
    reflection: presentReflectionSchema,
  })
  .strict();

const presentPartSchema = z
  .object({
    step: z.enum(["instructions", "assessment", "narrow", "write", "complete"]),
    assessmentAnswers: z.record(likertSchema),
    finalSelections: z.array(presentItemSchema).max(PRESENT_FINAL_MAX),
    activeTrait: traitSchema,
    assessmentIndex: z.number().int().min(0).max(oceanItems.length - 1),
    writeIndex: z.number().int().min(0).max(PRESENT_FINAL_MAX - 1),
  })
  .strict();

const presentDataSchema = z
  .object({
    activePart: z.enum(["faults", "virtues"]),
    faults: presentPartSchema,
    virtues: presentPartSchema,
    overview: presentOverviewSchema.optional(),
  })
  .strict();

const legacyPresentSelectionSchema = z
  .object({
    itemId: z.string(),
    text: z.string(),
    trait: traitSchema,
    rank: z.number().int().min(1).max(PRESENT_FINAL_MAX).optional(),
    negativePastImpact: z.string().optional(),
    couldHaveDoneDifferently: z.string().optional(),
    rectifyNowFuture: z.string().optional(),
  })
  .strict();

const legacyPresentDataSchema = z
  .object({
    step: z.enum(["instructions", "select", "rank", "write", "conclusion"]),
    step1Selections: z
      .object({
        O: z.array(z.string()),
        C: z.array(z.string()),
        E: z.array(z.string()),
        A: z.array(z.string()),
        N: z.array(z.string()),
      })
      .strict(),
    finalSelections: z.array(legacyPresentSelectionSchema).max(PRESENT_FINAL_MAX),
  })
  .strict();

const pastExperienceSchema = z
  .object({
    title: z.string(),
    howItShapedMe: z.string(),
  })
  .strict();

const pastEpochSchema = z
  .object({
    label: z.string(),
    experiences: z.array(pastExperienceSchema).min(PAST_EXPERIENCE_MIN).max(PAST_EXPERIENCE_MAX),
  })
  .strict();

const pastDataSchema = z
  .object({
    step: z.enum(["intro", "epochSetup", "epochs", "conclusion"]),
    introIndex: z.number().int().min(0).max(PAST_INTRO_SCREENS.length - 1),
    epochs: z.array(pastEpochSchema).min(PAST_EPOCH_MIN).max(PAST_EPOCH_MAX),
    epochIndex: z.number().int().min(0).max(PAST_EPOCH_MAX - 1),
    conclusion: z.string(),
  })
  .strict();

const futureGoalSchema = z
  .object({
    rank: z.number().int().min(FUTURE_GOAL_MIN).max(FUTURE_GOAL_MAX),
    title: z.string(),
    motives: z.string(),
    expectedImpact: z.string(),
    obstacles: z.string(),
    monitoring: z.string(),
    strategy: z.string(),
    futureSteps: z.string(),
  })
  .strict();

const futurePromptSchema = z
  .object(
    Object.fromEntries(FUTURE_STAGE1_PROMPTS.map(({ id }) => [id, z.string()])) as Record<
      (typeof FUTURE_STAGE1_PROMPTS)[number]["id"],
      z.ZodString
    >
  )
  .strict();

const futureDataSchema = z
  .object({
    step: z.enum(["instructions", "stage1", "stage2", "complete"]),
    instructionIndex: z.number().int().min(0).max(FUTURE_INSTRUCTION_SCREENS.length - 1),
    stage1Phase: z.enum(["prompts", "idealFuture", "futureToAvoid"]),
    promptIndex: z.number().int().min(0).max(FUTURE_STAGE1_PROMPTS.length - 1),
    imaginationPrompts: futurePromptSchema,
    idealFutureWrite: z.string(),
    futureToAvoid: z.string(),
    stage2Phase: z.enum(["theme", "goals"]),
    themeTitle: z.string(),
    goals: z.array(futureGoalSchema).min(FUTURE_GOAL_MIN).max(FUTURE_GOAL_MAX),
    goalIndex: z.number().int().min(0).max(FUTURE_GOAL_MAX - 1),
    goalSubstep: z.enum([
      "title",
      "motives",
      "expectedImpact",
      "obstacles",
      "monitoring",
      "strategy",
      "futureSteps",
    ]),
  })
  .strict();

const moduleSchema = z.enum(["past", "future", "present", "faults", "virtues"]);
const authoringBodySchemas = {
  past: pastDataSchema,
  future: futureDataSchema,
  present: presentDataSchema,
  faults: legacyPresentDataSchema,
  virtues: legacyPresentDataSchema,
} satisfies Record<AuthoringModule, z.ZodTypeAny>;

const faultIds = oceanItems.filter((i) => i.pole === "fault").map((i) => i.id);
const virtueIds = oceanItems.filter((i) => i.pole === "virtue").map((i) => i.id);

/** Registers authoring document CRUD routes. */
export function registerAuthoringRoutes(app: FastifyInstance, db: Db) {
  app.get("/authoring", { preHandler: requireAuth }, async (request) => {
    const docs = await db.authoringDocument.findMany({ where: { userId: request.user!.userId } });
    const documents = docs.map((doc) => {
      let data = doc.data as object | null;
      if (doc.module === "past" && data) {
        data = normalizePastData(data as Partial<PastAuthoringData>);
      } else if (doc.module === "future" && data) {
        data = normalizeFutureData(data as Partial<FutureAuthoringData>);
      } else if (doc.module === "present" && data) {
        data = normalizePresentData(data as Partial<PresentAuthoringData>);
      }
      return { ...doc, data };
    });
    return { documents };
  });

  app.get("/authoring/:module", { preHandler: requireAuth }, async (request, reply) => {
    const parsed = moduleSchema.safeParse((request.params as { module: string }).module);
    if (!parsed.success) {
      return reply.status(400).send({ error: "Invalid module" });
    }
    const doc = await db.authoringDocument.findUnique({
      where: { userId: request.user!.userId, module: parsed.data as AuthoringModule },
    });
    if (!doc) return { document: null };

    let normalized: object | null = doc.data as object | null;
    if (parsed.data === "past" && normalized) {
      normalized = normalizePastData(normalized as Partial<PastAuthoringData>);
    } else if (parsed.data === "future" && normalized) {
      normalized = normalizeFutureData(normalized as Partial<FutureAuthoringData>);
    } else if (parsed.data === "present" && normalized) {
      normalized = normalizePresentData(normalized as Partial<PresentAuthoringData>);
    }

    return { document: { ...doc, data: normalized } };
  });

  app.put("/authoring/:module", { preHandler: requireAuth }, async (request, reply) => {
    const parsed = moduleSchema.safeParse((request.params as { module: string }).module);
    if (!parsed.success) {
      return reply.status(400).send({ error: "Invalid module" });
    }
    const bodyParsed = authoringBodySchemas[parsed.data].safeParse(request.body);
    if (!bodyParsed.success) {
      return reply.status(400).send({ error: bodyParsed.error.flatten() });
    }
    const doc = await db.authoringDocument.upsert({
      where: { userId: request.user!.userId, module: parsed.data as AuthoringModule },
      create: {
        userId: request.user!.userId,
        module: parsed.data as AuthoringModule,
        data: bodyParsed.data as object,
      },
      update: { data: bodyParsed.data as object },
    });
    return { document: doc };
  });

  app.post("/authoring/present/overview", { preHandler: requireAuth }, async (request, reply) => {
    const userId = request.user!.userId;
    const doc = await db.authoringDocument.findUnique({ where: { userId, module: "present" } });

    if (!doc?.data) {
      return reply.status(400).send({ error: "Present Authoring programme not found." });
    }

    const data = normalizePresentData(doc.data as Partial<PresentAuthoringData>);
    if (!isPresentProgrammeComplete(data, faultIds, virtueIds)) {
      return reply.status(403).send({
        error: "Complete both Faults and Virtues before generating the overview.",
      });
    }

    const profile = await db.userProfile.findUnique({ where: { userId } });
    if (profile?.presentOverview) {
      return { overview: profile.presentOverview };
    }

    try {
      const overview = await generatePresentOverview(data);
      if (profile) {
        await db.userProfile.update({
          where: { userId },
          data: { presentOverview: overview },
        });
      }

      const updatedDoc = await db.authoringDocument.update({
        where: { userId, module: "present" },
        data: { data: { ...data, overview } as object },
      });

      return { overview, document: updatedDoc };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Overview generation failed";
      return reply.status(500).send({ error: message });
    }
  });
}
