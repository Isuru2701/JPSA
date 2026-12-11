import { Button } from "./Button";

interface IntroStep {
  title: string;
  body: string;
}

interface ProgrammeIntroFlowProps {
  programme: "past" | "future";
  steps: readonly IntroStep[];
  stepIndex: number;
  onBack: () => void;
  onContinue: () => void;
  lastStepLabel: string;
}

const programmeMeta = {
  past: {
    label: "Past Authoring",
    tagline: "Before you write, settle into the work of remembering.",
    accentClass: "from-accent/15 via-accent/5 to-transparent",
    railLabel: "Orientation",
  },
  future: {
    label: "Future Authoring",
    tagline: "Give yourself room to imagine what comes next.",
    accentClass: "from-primary/10 via-accent/10 to-transparent",
    railLabel: "Preparation",
  },
} as const;

/** Immersive multi-step introduction for Past and Future programmes. */
export function ProgrammeIntroFlow({
  programme,
  steps,
  stepIndex,
  onBack,
  onContinue,
  lastStepLabel,
}: ProgrammeIntroFlowProps) {
  const meta = programmeMeta[programme];
  const step = steps[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex >= steps.length - 1;

  return (
    <div className="programme-intro mx-auto max-w-2xl">
      <header className="mb-8 flex items-start justify-between gap-6">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-accent-dark dark:text-accent">
            {meta.label}
          </p>
          <p className="mt-2 font-display text-lg text-primary">{meta.tagline}</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">
            {meta.railLabel}
          </p>
          <p className="mt-1 font-display text-3xl font-light tabular-nums text-primary/20 dark:text-primary/30">
            {String(stepIndex + 1).padStart(2, "0")}
            <span className="text-lg text-muted/50"> / {String(steps.length).padStart(2, "0")}</span>
          </p>
        </div>
      </header>

      <div className="mb-8 flex gap-2" aria-hidden="true">
        {steps.map((_, index) => (
          <div
            key={index}
            className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${
              index < stepIndex
                ? "bg-accent"
                : index === stepIndex
                  ? "bg-accent shadow-[0_0_12px_rgba(240,155,116,0.45)]"
                  : "bg-border"
            }`}
          />
        ))}
      </div>

      <article
        key={stepIndex}
        className="programme-intro-step relative overflow-hidden rounded-[1.75rem] border border-border bg-surface-elevated shadow-[0_24px_60px_-32px_rgba(62,67,73,0.28)]"
      >
        <div
          className={`pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b ${meta.accentClass}`}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full border border-accent/10 bg-accent/5"
          aria-hidden="true"
        />

        <div className="relative p-7 sm:p-10">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-9 min-w-9 items-center justify-center rounded-full border border-accent/25 bg-accent/10 px-2 text-xs font-semibold text-accent-dark dark:text-accent">
              {stepIndex + 1}
            </span>
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted">
              Step {stepIndex + 1} of {steps.length}
            </p>
          </div>

          <h1 className="mt-5 font-display text-2xl font-semibold leading-tight tracking-tight text-primary sm:text-[2rem]">
            {step.title}
          </h1>

          <div className="mt-7 rounded-2xl border border-border/70 bg-surface/70 p-5 sm:p-6 dark:bg-surface/40">
            <p className="text-base leading-[1.75] text-muted">{step.body}</p>
          </div>
        </div>
      </article>

      <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-center text-xs text-muted sm:text-left">
          {isLast
            ? "You are ready to begin the programme itself."
            : "Take your time — there is no rush through this introduction."}
        </p>
        <div className="flex gap-2">
          <Button variant="secondary" className="flex-1 sm:flex-none sm:min-w-[7rem]" disabled={isFirst} onClick={onBack}>
            Back
          </Button>
          <Button className="flex-1 sm:min-w-[9rem]" onClick={onContinue}>
            {isLast ? lastStepLabel : "Continue"}
          </Button>
        </div>
      </div>
    </div>
  );
}
