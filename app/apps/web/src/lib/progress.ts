import type {
  AuthoringData,
  AuthoringModule,
  FutureAuthoringData,
  PastAuthoringData,
  PresentAuthoringData,
} from "@self-authoring/shared";
import {
  FUTURE_STAGE1_PROMPTS,
  isFutureProgrammeComplete,
  isGoalComplete,
  isPastProgrammeComplete,
} from "@self-authoring/shared";
import type { OceanItem } from "@self-authoring/shared";
import oceanItems from "@self-authoring/shared/ocean-items.json";
import { getPresentProgrammeProgress } from "./present-progress";

export interface ModuleProgress {
  percent: number;
  stepLabel: string;
  detail?: string;
  status: CompletionStatus;
}

export type CompletionStatus = "not_started" | "in_progress" | "complete";

const items = oceanItems as OceanItem[];
const faultIds = items.filter((i) => i.pole === "fault").map((i) => i.id);
const virtueIds = items.filter((i) => i.pole === "virtue").map((i) => i.id);

/** Derives a three-state completion label from progress percentage. */
export function getCompletionStatus(percent: number, started: boolean): CompletionStatus {
  if (!started) return "not_started";
  if (percent >= 100) return "complete";
  return "in_progress";
}

/** Computes completion percentage and status label for an authoring module. */
export function getModuleProgress(
  module: AuthoringModule,
  data: AuthoringData | undefined
): ModuleProgress {
  if (!data) {
    return { percent: 0, stepLabel: "Not started", status: "not_started" };
  }

  switch (module) {
    case "present":
      return getPresentProgrammeProgress(data as PresentAuthoringData, faultIds, virtueIds);
    case "faults":
    case "virtues":
      return { percent: 0, stepLabel: "Use Present Authoring", status: "not_started" };
    case "past":
      return { ...getPastProgress(data as PastAuthoringData), status: getCompletionStatus(getPastProgress(data as PastAuthoringData).percent, true) };
    case "future":
      return { ...getFutureProgress(data as FutureAuthoringData), status: getCompletionStatus(getFutureProgress(data as FutureAuthoringData).percent, true) };
    default:
      return { percent: 0, stepLabel: "Not started", status: "not_started" };
  }
}

function getPastProgress(data: PastAuthoringData): Omit<ModuleProgress, "status"> {
  if (isPastProgrammeComplete(data)) {
    const filled = data.epochs.reduce(
      (n, e) => n + e.experiences.filter((x) => x.title.trim() && x.howItShapedMe.trim()).length,
      0
    );
    return {
      percent: 100,
      stepLabel: "Complete",
      detail: `${filled} experiences · conclusion written`,
    };
  }

  if (data.step === "intro") {
    const introPct = ((data.introIndex + 1) / 6) * 5;
    return { percent: Math.round(introPct), stepLabel: "Introduction" };
  }

  if (data.step === "epochSetup") {
    return { percent: 8, stepLabel: "Setting up epochs" };
  }

  if (data.step === "conclusion") {
    const filled = data.epochs.reduce(
      (n, e) => n + e.experiences.filter((x) => x.title.trim() || x.howItShapedMe.trim()).length,
      0
    );
    const conclusionPct = data.conclusion.trim() ? 90 : 75;
    return {
      percent: conclusionPct,
      stepLabel: "Conclusion",
      detail: data.conclusion.trim() ? "Synthesis in progress" : `${filled} experiences recorded`,
    };
  }

  const epochProgress = (data.epochIndex + 1) / data.epochs.length;
  const filledEpochs = data.epochs.filter((e) =>
    e.experiences.some((x) => x.title.trim() || x.howItShapedMe.trim())
  ).length;
  return {
    percent: Math.round(10 + epochProgress * 60),
    stepLabel: "Recording epochs",
    detail: `Epoch ${data.epochIndex + 1}/${data.epochs.length} · ${filledEpochs} started`,
  };
}

function getFutureProgress(data: FutureAuthoringData): Omit<ModuleProgress, "status"> {
  if (isFutureProgrammeComplete(data)) {
    const goals = data.goals.filter((g) => isGoalComplete(g)).length;
    return {
      percent: 100,
      stepLabel: "Complete",
      detail: `${goals} goal${goals === 1 ? "" : "s"} defined`,
    };
  }

  if (data.step === "instructions") {
    const pct = ((data.instructionIndex + 1) / 3) * 5;
    return { percent: Math.round(pct), stepLabel: "Instructions" };
  }

  if (data.step === "stage1") {
    if (data.stage1Phase === "prompts") {
      const filled = FUTURE_STAGE1_PROMPTS.filter(
        (p) => (data.imaginationPrompts[p.id] ?? "").trim().length > 0
      ).length;
      const promptPct = (filled / FUTURE_STAGE1_PROMPTS.length) * 30;
      const cursorPct = ((data.promptIndex + 1) / FUTURE_STAGE1_PROMPTS.length) * 10;
      return {
        percent: Math.round(5 + promptPct + cursorPct * 0.3),
        stepLabel: "Stage 1 — Preliminary notes",
        detail: `${filled}/${FUTURE_STAGE1_PROMPTS.length} prompts`,
      };
    }
    if (data.stage1Phase === "idealFuture") {
      const writePct = data.idealFutureWrite.trim() ? 40 : 25;
      return { percent: writePct, stepLabel: "Stage 1 — Ideal future" };
    }
    const avoidPct = data.futureToAvoid.trim() ? 50 : 42;
    return { percent: avoidPct, stepLabel: "Stage 1 — Future to avoid" };
  }

  if (data.step === "stage2" && data.stage2Phase === "theme") {
    return {
      percent: data.themeTitle.trim() ? 58 : 52,
      stepLabel: "Stage 2 — Theme",
    };
  }

  const filledGoals = data.goals.filter((g) => isGoalComplete(g)).length;
  const substepIndex = ["title", "motives", "expectedImpact", "obstacles", "monitoring", "strategy", "futureSteps"].indexOf(
    data.goalSubstep
  );
  const goalCursor =
    (data.goalIndex + (substepIndex + 1) / 7) / Math.max(data.goals.length, 1);
  return {
    percent: Math.round(55 + goalCursor * 40),
    stepLabel: "Stage 2 — Goals",
    detail: `${filledGoals}/${data.goals.length} goal${data.goals.length === 1 ? "" : "s"} complete`,
  };
}
