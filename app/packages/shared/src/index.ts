export type Trait = "O" | "C" | "E" | "A" | "N";
export type Pole = "virtue" | "fault";

export interface OceanItem {
  id: string;
  text: string;
  trait: Trait;
  pole: Pole;
}

export type AuthoringModule = "past" | "future" | "present" | "faults" | "virtues";

export type PresentPartKey = "faults" | "virtues";

export type PresentPartStep = "instructions" | "assessment" | "narrow" | "write" | "complete";

export interface PresentAuthoringReflection {
  example: string;
  lesson: string;
  betterOutcome?: string;
}

export interface PresentAuthoringItem {
  itemId: string;
  text: string;
  trait: Trait;
  order: number;
  reflection: PresentAuthoringReflection;
}

export interface PresentAuthoringPartData {
  step: PresentPartStep;
  assessmentAnswers: Record<string, LikertAnswer>;
  finalSelections: PresentAuthoringItem[];
  activeTrait: Trait;
  assessmentIndex: number;
  writeIndex: number;
}

export interface PresentAuthoringOverview {
  summary: string;
  faultPatterns: string[];
  virtueStrengths: string[];
  growthAreas: string[];
  actionableRecommendations: string[];
}

export interface PresentAuthoringData {
  activePart: PresentPartKey;
  faults: PresentAuthoringPartData;
  virtues: PresentAuthoringPartData;
  overview?: PresentAuthoringOverview;
}

/** @deprecated Legacy single-module shape kept for migration */
export interface LegacyPresentAuthoringData {
  step: "instructions" | "select" | "rank" | "write" | "conclusion";
  step1Selections: Record<Trait, string[]>;
  finalSelections: LegacyPresentAuthoringItem[];
}

/** @deprecated Legacy item shape kept for migration */
export interface LegacyPresentAuthoringItem {
  itemId: string;
  text: string;
  trait: Trait;
  rank?: number;
  negativePastImpact?: string;
  couldHaveDoneDifferently?: string;
  rectifyNowFuture?: string;
}

export type LikertAnswer = 1 | 2 | 3 | 4 | 5;

export interface TraitScore {
  trait: Trait;
  score: number;
  band: "low" | "medium" | "high";
  description: string;
}

export interface OceanScores {
  traits: Record<Trait, TraitScore>;
  plasticity: { score: number; band: "low" | "medium" | "high" };
  stability: { score: number; band: "low" | "medium" | "high" };
}

export interface PastExperience {
  title: string;
  howItShapedMe: string;
}

export interface PastEpoch {
  label: string;
  experiences: PastExperience[];
}

export type PastStep = "intro" | "epochSetup" | "epochs" | "conclusion";

export interface PastAuthoringData {
  step: PastStep;
  introIndex: number;
  epochs: PastEpoch[];
  epochIndex: number;
  conclusion: string;
}

export interface FutureGoal {
  rank: number;
  title: string;
  motives: string;
  expectedImpact: string;
  obstacles: string;
  monitoring: string;
  strategy: string;
  futureSteps: string;
}

export type FutureStep = "instructions" | "stage1" | "stage2" | "complete";
export type FutureStage1Phase = "prompts" | "idealFuture" | "futureToAvoid";
export type FutureStage2Phase = "theme" | "goals";
export type FutureGoalSubstep =
  | "title"
  | "motives"
  | "expectedImpact"
  | "obstacles"
  | "monitoring"
  | "strategy"
  | "futureSteps";

export interface FutureAuthoringData {
  step: FutureStep;
  instructionIndex: number;
  stage1Phase: FutureStage1Phase;
  promptIndex: number;
  imaginationPrompts: Record<string, string>;
  idealFutureWrite: string;
  futureToAvoid: string;
  stage2Phase: FutureStage2Phase;
  themeTitle: string;
  goals: FutureGoal[];
  goalIndex: number;
  goalSubstep: FutureGoalSubstep;
}

export type AuthoringData =
  | PresentAuthoringData
  | PastAuthoringData
  | FutureAuthoringData;

export interface PersonalityPortraitTrait {
  trait: string;
  score: number;
  band: string;
  interpretation: string;
  facets: string[];
}

export interface PersonalityPortrait {
  summary: string;
  traits: PersonalityPortraitTrait[];
  strengths: string[];
  challenges: string[];
  interpersonalStyle: string;
  workStyle: string;
  emotionalPattern: string;
  growthRecommendations: string[];
}

export const TRAIT_LABELS: Record<Trait, string> = {
  O: "Openness",
  C: "Conscientiousness",
  E: "Extraversion",
  A: "Agreeableness",
  N: "Emotional Stability",
};

export const TRAIT_DESCRIPTIONS: Record<Trait, { low: string; medium: string; high: string }> = {
  O: {
    low: "You tend toward traditional, practical thinking and prefer familiar approaches.",
    medium: "You balance openness to new ideas with practical considerations.",
    high: "You are imaginative, curious, and drawn to novel ideas and experiences.",
  },
  C: {
    low: "You are spontaneous and flexible, sometimes at the expense of structure.",
    medium: "You balance organization with adaptability.",
    high: "You are disciplined, organized, and goal-directed.",
  },
  E: {
    low: "You are reserved, reflective, and energized by solitude.",
    medium: "You balance social engagement with quiet reflection.",
    high: "You are outgoing, enthusiastic, and energized by social interaction.",
  },
  A: {
    low: "You are direct, competitive, and willing to assert your interests.",
    medium: "You balance cooperation with self-advocacy.",
    high: "You are compassionate, cooperative, and considerate of others.",
  },
  N: {
    low: "You may experience more negative emotions and stress reactivity.",
    medium: "You experience a typical range of emotional ups and downs.",
    high: "You are calm, resilient, and emotionally stable under pressure.",
  },
};

export {
  FUTURE_STAGE1_PROMPTS,
  LEGACY_FUTURE_IMAGINATION_PROMPTS,
} from "./future.js";

/** @deprecated Use FUTURE_STAGE1_PROMPTS */
export { LEGACY_FUTURE_IMAGINATION_PROMPTS as FUTURE_IMAGINATION_PROMPTS } from "./future.js";

export * from "./present.js";
export * from "./past.js";
export * from "./future.js";
