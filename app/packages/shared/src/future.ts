import type { FutureAuthoringData, FutureGoal, FutureGoalSubstep } from "./index.js";

export const FUTURE_GOAL_MIN = 1;
export const FUTURE_GOAL_MAX = 13;
export const FUTURE_GOAL_DEFAULT = 1;
export const FUTURE_CORE_GOAL_COUNT = 1;
export const FUTURE_OPTIONAL_GOAL_COUNT = FUTURE_GOAL_MAX - FUTURE_CORE_GOAL_COUNT;

/** @deprecated Use FUTURE_STAGE1_PROMPTS — kept for migration mapping */
export const LEGACY_FUTURE_IMAGINATION_PROMPTS = [
  "What would your ideal living situation be?",
  "What would your ideal career or work life look like?",
  "What would your ideal social life and relationships look like?",
  "What would your ideal leisure activities be?",
  "What would your ideal family life look like?",
  "What would your ideal health and fitness look like?",
  "What would your ideal personal growth involve?",
  "What would give your life the most meaning?",
] as const;

export const FUTURE_STAGE1_PROMPTS = [
  {
    id: "doBetter",
    label: "One Thing You Could Do Better",
    hint: "What is one thing you could do better if you put your mind to it?",
  },
  {
    id: "learnMore",
    label: "What would you like to learn more about?",
    hint: "What topics, skills, or areas of knowledge interest you?",
  },
  {
    id: "habits",
    label: "What habits would you like to improve?",
    hint: "Which daily habits would you like to build, change, or strengthen?",
  },
  {
    id: "socialLife",
    label: "Your Social Life in the Future",
    hint: "What would your ideal friendships and social connections look like?",
  },
  {
    id: "leisure",
    label: "Your Leisure Activity in the Future",
    hint: "How would you like to spend your free time?",
  },
  {
    id: "family",
    label: "Your Family Life in the Future",
    hint: "What would your ideal family relationships look like?",
  },
  {
    id: "career",
    label: "Your Career in the Future",
    hint: "What would your ideal work or career situation look like?",
  },
  {
    id: "qualities",
    label: "Qualities You Admire",
    hint: "What qualities do you admire in others that you would like to develop?",
  },
] as const;

export type FutureStage1PromptId = (typeof FUTURE_STAGE1_PROMPTS)[number]["id"];

export const FUTURE_INSTRUCTION_SCREENS = [
  {
    title: "Future Authoring",
    body: "This exercise has two stages. In Stage 1 you write generally about your goals. In Stage 2 you specify, clarify, and strategize. We recommend completing it over two or more days, allowing time to sleep between sessions.",
  },
  {
    title: "How to Approach Writing",
    body: "Concentrate and process what you write. Take short breaks if needed. Type your private thoughts directly. At times you'll write without regard for grammar; at other times you'll revise. Everything you write remains yours.",
  },
  {
    title: "Imagining Your Ideal Future",
    body: "You'll begin with imagination exercises — eight brief questions to warm up. Then you'll write about your ideal future without editing or criticism. Let yourself daydream. Focus on three to five years ahead, or adjust the timespan to suit you.",
  },
] as const;

export const FUTURE_GOAL_SUBSTEPS = [
  { key: "title", label: "Goal", placeholder: "Name this goal clearly" },
  { key: "motives", label: "Motives", placeholder: "Why is this goal important to you?" },
  { key: "expectedImpact", label: "Expected Impact", placeholder: "How will achieving this change your life?" },
  { key: "obstacles", label: "Obstacles", placeholder: "What might get in the way?" },
  { key: "monitoring", label: "Monitoring", placeholder: "How will you know you are making progress?" },
  { key: "strategy", label: "Strategy", placeholder: "How will you achieve this goal?" },
  { key: "futureSteps", label: "Future Steps", placeholder: "What specific steps will you take?" },
] as const satisfies ReadonlyArray<{ key: FutureGoalSubstep; label: string; placeholder: string }>;

/** Creates an empty goal at the given rank. */
export function emptyFutureGoal(rank: number): FutureGoal {
  return {
    rank,
    title: "",
    motives: "",
    expectedImpact: "",
    obstacles: "",
    monitoring: "",
    strategy: "",
    futureSteps: "",
  };
}

/** Creates default goals for a given count with explicit ranks. */
export function createDefaultGoals(count = FUTURE_GOAL_DEFAULT): FutureGoal[] {
  return Array.from({ length: count }, (_, i) => emptyFutureGoal(i + 1));
}

/** Builds empty prompt answers keyed by Stage 1 prompt id. */
export function emptyStage1Prompts(): Record<string, string> {
  return Object.fromEntries(FUTURE_STAGE1_PROMPTS.map((p) => [p.id, ""]));
}

/** Creates a fresh Future Authoring document. */
export function defaultFutureData(): FutureAuthoringData {
  return {
    step: "instructions",
    instructionIndex: 0,
    stage1Phase: "prompts",
    promptIndex: 0,
    imaginationPrompts: emptyStage1Prompts(),
    idealFutureWrite: "",
    futureToAvoid: "",
    stage2Phase: "theme",
    themeTitle: "",
    goals: createDefaultGoals(),
    goalIndex: 0,
    goalSubstep: "title",
  };
}

/** Returns whether a goal rank is the required primary goal. */
export function isCoreGoal(rank: number): boolean {
  return rank <= FUTURE_CORE_GOAL_COUNT;
}

/** Returns whether a goal rank is optional. */
export function isOptionalGoal(rank: number): boolean {
  return rank > FUTURE_CORE_GOAL_COUNT;
}

/** Clamps goal count within programme bounds. */
export function clampGoalCount(count: number): number {
  return Math.min(FUTURE_GOAL_MAX, Math.max(FUTURE_GOAL_MIN, count));
}

/** Returns true when all required goal fields are filled. */
export function isGoalComplete(goal: FutureGoal): boolean {
  return (
    goal.title.trim().length > 0 &&
    goal.motives.trim().length > 0 &&
    goal.expectedImpact.trim().length > 0 &&
    goal.obstacles.trim().length > 0 &&
    goal.monitoring.trim().length > 0 &&
    goal.strategy.trim().length > 0 &&
    goal.futureSteps.trim().length > 0
  );
}

/** Returns true when a goal has any user-entered content. */
export function isGoalStarted(goal: FutureGoal): boolean {
  return (
    goal.title.trim().length > 0 ||
    goal.motives.trim().length > 0 ||
    goal.expectedImpact.trim().length > 0 ||
    goal.obstacles.trim().length > 0 ||
    goal.monitoring.trim().length > 0 ||
    goal.strategy.trim().length > 0 ||
    goal.futureSteps.trim().length > 0
  );
}

/** Returns true when the future programme is finished. */
export function isFutureProgrammeComplete(data: FutureAuthoringData): boolean {
  if (!data.themeTitle.trim() || !data.idealFutureWrite.trim() || !data.futureToAvoid.trim()) {
    return false;
  }
  const filledGoals = data.goals.filter((g) => isGoalComplete(g));
  return filledGoals.length >= FUTURE_GOAL_MIN;
}

/** Returns true when the user has started or saved future authoring content. */
export function isFutureProgrammeStarted(data: FutureAuthoringData): boolean {
  if (data.step !== "instructions") return true;
  if (data.instructionIndex > 0) return true;
  if (data.themeTitle.trim() || data.idealFutureWrite.trim() || data.futureToAvoid.trim()) {
    return true;
  }
  if (FUTURE_STAGE1_PROMPTS.some((p) => (data.imaginationPrompts[p.id] ?? "").trim())) {
    return true;
  }
  return data.goals.some(isGoalStarted);
}

/** Migrates legacy prompt keys to current Stage 1 ids by position. */
function migrateLegacyPrompts(
  raw: Record<string, string> | undefined
): Record<string, string> {
  const result = emptyStage1Prompts();
  if (!raw) return result;

  const newIds = FUTURE_STAGE1_PROMPTS.map((p) => p.id);
  const legacyKeys = [...LEGACY_FUTURE_IMAGINATION_PROMPTS];

  for (const [key, value] of Object.entries(raw)) {
    if (!value?.trim()) continue;
    if ((newIds as string[]).includes(key)) {
      result[key] = value;
      continue;
    }
    const legacyIdx = legacyKeys.indexOf(key as (typeof legacyKeys)[number]);
    if (legacyIdx >= 0 && legacyIdx < newIds.length) {
      result[newIds[legacyIdx]] = value;
    }
  }

  return result;
}

/** Normalizes a single goal from legacy or partial data. */
function normalizeGoal(raw: Partial<FutureGoal> & { title?: string }, index: number): FutureGoal {
  const base = emptyFutureGoal(raw.rank ?? index + 1);
  return {
    rank: raw.rank ?? index + 1,
    title: raw.title ?? "",
    motives: raw.motives ?? "",
    expectedImpact: raw.expectedImpact ?? "",
    obstacles: raw.obstacles ?? "",
    monitoring: raw.monitoring ?? "",
    strategy: raw.strategy ?? "",
    futureSteps: raw.futureSteps ?? "",
  };
}

/** Normalizes legacy or partial saved data into the current shape. */
export function normalizeFutureData(
  raw: Partial<FutureAuthoringData> & { step?: string }
): FutureAuthoringData {
  const base = defaultFutureData();

  const step =
    raw.step === "instructions" ||
    raw.step === "stage1" ||
    raw.step === "stage2" ||
    raw.step === "complete"
      ? raw.step
      : base.step;

  let goals = (raw.goals ?? []).map((g, i) => normalizeGoal(g, i));
  const lastStartedGoalIndex = goals.reduce(
    (lastIndex, goal, index) => (isGoalStarted(goal) ? index : lastIndex),
    -1
  );
  const keepGoalCount = Math.max(FUTURE_GOAL_MIN, lastStartedGoalIndex + 1);
  if (goals.length > keepGoalCount) {
    goals = goals.slice(0, keepGoalCount);
  }
  if (goals.length < FUTURE_GOAL_MIN) {
    const startRank = goals.length + 1;
    const extra = createDefaultGoals(FUTURE_GOAL_MIN - goals.length).map((g, i) => ({
      ...g,
      rank: startRank + i,
    }));
    goals = [...goals, ...extra];
  } else if (goals.length > FUTURE_GOAL_MAX) {
    goals = goals.slice(0, FUTURE_GOAL_MAX);
  }

  goals = goals.map((g, i) => ({ ...g, rank: i + 1 }));

  const goalIndex = Math.min(Math.max(0, raw.goalIndex ?? 0), Math.max(0, goals.length - 1));
  const validSubsteps = FUTURE_GOAL_SUBSTEPS.map((s) => s.key);
  const goalSubstep = validSubsteps.includes(raw.goalSubstep as FutureGoalSubstep)
    ? (raw.goalSubstep as FutureGoalSubstep)
    : base.goalSubstep;

  const stage1Phase =
    raw.stage1Phase === "prompts" ||
    raw.stage1Phase === "idealFuture" ||
    raw.stage1Phase === "futureToAvoid"
      ? raw.stage1Phase
      : base.stage1Phase;

  const stage2Phase =
    raw.stage2Phase === "theme" || raw.stage2Phase === "goals" ? raw.stage2Phase : base.stage2Phase;

  return {
    step,
    instructionIndex: Math.min(
      Math.max(0, raw.instructionIndex ?? 0),
      FUTURE_INSTRUCTION_SCREENS.length - 1
    ),
    stage1Phase,
    promptIndex: Math.min(
      Math.max(0, raw.promptIndex ?? 0),
      FUTURE_STAGE1_PROMPTS.length - 1
    ),
    imaginationPrompts: migrateLegacyPrompts(raw.imaginationPrompts),
    idealFutureWrite: raw.idealFutureWrite ?? "",
    futureToAvoid: raw.futureToAvoid ?? "",
    stage2Phase,
    themeTitle: raw.themeTitle ?? "",
    goals,
    goalIndex,
    goalSubstep,
  };
}
