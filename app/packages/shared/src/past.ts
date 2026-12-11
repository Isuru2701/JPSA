import type { PastAuthoringData, PastEpoch, PastExperience } from "./index.js";

export const PAST_EPOCH_MIN = 4;
export const PAST_EPOCH_MAX = 13;
export const PAST_EPOCH_DEFAULT = 7;
export const PAST_EXPERIENCE_MIN = 2;
export const PAST_EXPERIENCE_MAX = 13;

export const DEFAULT_PAST_EPOCHS = [
  "Early Childhood",
  "Childhood",
  "Adolescence",
  "Young Adulthood",
  "Adulthood",
  "Middle Age",
  "Later Life",
];

/** Returns the suggested label for an epoch index. */
export function getPastEpochSuggestion(index: number): string {
  return DEFAULT_PAST_EPOCHS[index] ?? `Epoch ${index + 1}`;
}

export const PAST_INTRO_SCREENS = [
  {
    title: "Welcome to Past Authoring",
    body: "This exercise helps you develop a clearer sense of your past by writing your own story. Understanding defining moments can illuminate your present and make it easier to plan your future.",
  },
  {
    title: "Memory, Emotion and Stress",
    body: "When difficult things happen, your mind may treat the environment as dangerous long after the event. If memories older than eighteen months still bring shame, guilt, anger, or hurt, your mind may not be at peace. Resolving past issues lowers chronic stress and frees energy for the present and future.",
  },
  {
    title: "Why Write?",
    body: "Writing is sophisticated thinking. When you write about personally important matters, you can identify what hurt you and how your perspective might need to change. Mine the past so the present and future can emerge more positively.",
  },
  {
    title: "Take Your Time",
    body: "Enter a reverie — a daydream-like state — and let images and thoughts come to you. Don't rush. Consider spreading this exercise over several days; sleep and dreaming help consolidate what you learn.",
  },
  {
    title: "Your Attitude Matters",
    body: "If you are rushed, distracted, or bored, the writing won't benefit you. Negotiate with yourself: time spent on the past can lower stress, clarify thinking, and help you enjoy the present. What you produce should be deeply personal.",
  },
  {
    title: "How This Exercise Works",
    body: "You'll divide your life into epochs (seven is recommended, but you may use four to thirteen). For each epoch, describe significant experiences and how they shaped who you are today. You'll finish with a conclusion that synthesizes your autobiography.",
  },
] as const;

/** Creates a blank experience entry. */
export function emptyPastExperience(): PastExperience {
  return { title: "", howItShapedMe: "" };
}

/** Creates default epochs for a given count. */
export function createDefaultEpochs(count = PAST_EPOCH_DEFAULT): PastEpoch[] {
  return Array.from({ length: count }, () => ({
    label: "",
    experiences: [emptyPastExperience(), emptyPastExperience()],
  }));
}

/** Creates a fresh Past Authoring document. */
export function defaultPastData(): PastAuthoringData {
  return {
    step: "intro",
    introIndex: 0,
    epochs: createDefaultEpochs(),
    epochIndex: 0,
    conclusion: "",
  };
}

/** Clamps epoch count within programme bounds. */
export function clampEpochCount(count: number): number {
  return Math.min(PAST_EPOCH_MAX, Math.max(PAST_EPOCH_MIN, count));
}

/** Clamps experience count within programme bounds. */
export function clampExperienceCount(count: number): number {
  return Math.min(PAST_EXPERIENCE_MAX, Math.max(PAST_EXPERIENCE_MIN, count));
}

/** Returns true when an epoch has at least one filled experience. */
export function isEpochStarted(epoch: PastEpoch): boolean {
  return epoch.experiences.some((e) => e.title.trim() || e.howItShapedMe.trim());
}

/** Returns true when the past programme has meaningful content. */
export function isPastProgrammeComplete(data: PastAuthoringData): boolean {
  const hasExperiences = data.epochs.some((e) =>
    e.experiences.some((x) => x.title.trim() && x.howItShapedMe.trim())
  );
  return hasExperiences && data.conclusion.trim().length > 0;
}

/** Returns true when the user has started or saved past authoring content. */
export function isPastProgrammeStarted(data: PastAuthoringData): boolean {
  if (data.step !== "intro") return true;
  if (data.introIndex > 0) return true;
  if (data.conclusion.trim()) return true;
  return data.epochs.some(isEpochStarted);
}

/** Normalizes legacy or partial saved data into the current shape. */
export function normalizePastData(
  raw: Partial<PastAuthoringData> & { step?: string }
): PastAuthoringData {
  const base = defaultPastData();

  const legacyStep = raw.step as string | undefined;
  const step =
    legacyStep === "summary"
      ? "conclusion"
      : legacyStep === "intro" ||
          legacyStep === "epochSetup" ||
          legacyStep === "epochs" ||
          legacyStep === "conclusion"
        ? legacyStep
        : base.step;

  let epochs = (raw.epochs ?? base.epochs).map((epoch) => ({
    label: epoch.label ?? "",
    experiences: (epoch.experiences ?? []).map((exp) => ({
      title: exp.title ?? "",
      howItShapedMe: exp.howItShapedMe ?? "",
    })),
  }));

  if (epochs.length < PAST_EPOCH_MIN) {
    const extra = createDefaultEpochs(PAST_EPOCH_MIN - epochs.length);
    epochs = [...epochs, ...extra];
  } else if (epochs.length > PAST_EPOCH_MAX) {
    epochs = epochs.slice(0, PAST_EPOCH_MAX);
  }

  epochs = epochs.map((epoch) => {
    let experiences = [...epoch.experiences];
    while (experiences.length < PAST_EXPERIENCE_MIN) {
      experiences.push(emptyPastExperience());
    }
    if (experiences.length > PAST_EXPERIENCE_MAX) {
      experiences = experiences.slice(0, PAST_EXPERIENCE_MAX);
    }
    return { ...epoch, experiences };
  });

  const epochIndex = Math.min(
    Math.max(0, raw.epochIndex ?? 0),
    Math.max(0, epochs.length - 1)
  );

  return {
    step,
    introIndex: Math.min(
      Math.max(0, raw.introIndex ?? 0),
      PAST_INTRO_SCREENS.length - 1
    ),
    epochs,
    epochIndex,
    conclusion: raw.conclusion ?? "",
  };
}
