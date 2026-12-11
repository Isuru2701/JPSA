import { useEffect, useState, type ReactNode } from "react";
import type { FutureAuthoringData, FutureGoal } from "@self-authoring/shared";
import {
  FUTURE_CORE_GOAL_COUNT,
  FUTURE_GOAL_MAX,
  FUTURE_GOAL_SUBSTEPS,
  FUTURE_INSTRUCTION_SCREENS,
  FUTURE_STAGE1_PROMPTS,
  defaultFutureData,
  emptyFutureGoal,
  isCoreGoal,
  isFutureProgrammeComplete,
  isFutureProgrammeStarted,
  isGoalComplete,
  isGoalStarted,
  isOptionalGoal,
  normalizeFutureData,
} from "@self-authoring/shared";
import { api } from "../lib/api";
import { useAutosave } from "../lib/useAutosave";
import { exportModule } from "../lib/export";
import { getModuleProgress } from "../lib/progress";
import { Button } from "../components/Button";
import { Badge } from "../components/Badge";
import { Card } from "../components/Card";
import { PageHeader } from "../components/PageHeader";
import { ExportButtons } from "../components/ExportButtons";
import { ProgressRing } from "../components/ProgressRing";
import { ProgrammeIntroFlow } from "../components/ProgrammeIntroFlow";
import { SaveStatusBadge } from "../components/SaveStatusBadge";

type ViewMode = "home" | "wizard";

/** Truncates long preview text for overview cards. */
function previewText(text: string, max = 160): string {
  const trimmed = text.trim();
  if (trimmed.length <= max) return trimmed;
  return `${trimmed.slice(0, max).trimEnd()}…`;
}

/** Future authoring — two-stage programme with overview and section editing. */
export function FutureAuthoringPage() {
  const [data, setData] = useState<FutureAuthoringData>(defaultFutureData);
  const [loaded, setLoaded] = useState(false);
  const [view, setView] = useState<ViewMode>("wizard");

  const { status: saveStatus } = useAutosave("future", data, loaded);

  useEffect(() => {
    api<{ document: { data: FutureAuthoringData } | null }>("/authoring/future")
      .then((r) => {
        if (r.document?.data) {
          const normalized = normalizeFutureData(r.document.data);
          setData(normalized);
          if (isFutureProgrammeStarted(normalized)) setView("home");
        }
        setLoaded(true);
      })
      .catch(() => setLoaded(true));
  }, []);

  const goHome = () => setView("home");

  const goWizard = (patch?: Partial<FutureAuthoringData>) => {
    if (patch) setData((d) => ({ ...d, ...patch }));
    setView("wizard");
  };

  const updatePrompt = (id: string, value: string) => {
    setData((d) => ({
      ...d,
      imaginationPrompts: { ...d.imaginationPrompts, [id]: value },
    }));
  };

  const updateGoal = (index: number, field: keyof FutureGoal, value: string | number) => {
    setData((d) => ({
      ...d,
      goals: d.goals.map((g, i) => (i === index ? { ...g, [field]: value } : g)),
    }));
  };

  const addGoal = () => {
    if (data.goals.length >= FUTURE_GOAL_MAX) return;
    setData((d) => ({
      ...d,
      goals: [...d.goals, emptyFutureGoal(d.goals.length + 1)],
    }));
  };

  const currentSubstep = FUTURE_GOAL_SUBSTEPS.find((s) => s.key === data.goalSubstep)!;
  const substepIndex = FUTURE_GOAL_SUBSTEPS.findIndex((s) => s.key === data.goalSubstep);

  const goNextSubstep = () => {
    if (substepIndex < FUTURE_GOAL_SUBSTEPS.length - 1) {
      setData((d) => ({ ...d, goalSubstep: FUTURE_GOAL_SUBSTEPS[substepIndex + 1].key }));
      return;
    }
    if (data.goalIndex < data.goals.length - 1) {
      setData((d) => ({
        ...d,
        goalIndex: d.goalIndex + 1,
        goalSubstep: "title",
      }));
      return;
    }
    setData((d) => ({ ...d, step: "complete" }));
    setView("home");
  };

  const goPrevSubstep = () => {
    if (substepIndex > 0) {
      setData((d) => ({ ...d, goalSubstep: FUTURE_GOAL_SUBSTEPS[substepIndex - 1].key }));
      return;
    }
    if (data.goalIndex > 0) {
      setData((d) => ({
        ...d,
        goalIndex: d.goalIndex - 1,
        goalSubstep: "futureSteps",
      }));
    }
  };

  if (!loaded) return <p className="text-muted">Loading…</p>;

  if (view === "home") {
    return (
      <FutureProgrammeHome
        data={data}
        saveStatus={saveStatus}
        onContinue={() => {
          if (data.step === "complete" || isFutureProgrammeComplete(data)) {
            goWizard({
              step: "stage2",
              stage2Phase: "goals",
              goalIndex: 0,
              goalSubstep: "title",
            });
            return;
          }
          goWizard();
        }}
        onEditPrompts={() =>
          goWizard({ step: "stage1", stage1Phase: "prompts", promptIndex: 0 })
        }
        onEditIdealFuture={() => goWizard({ step: "stage1", stage1Phase: "idealFuture" })}
        onEditFutureToAvoid={() => goWizard({ step: "stage1", stage1Phase: "futureToAvoid" })}
        onEditTheme={() => goWizard({ step: "stage2", stage2Phase: "theme" })}
        onEditGoal={(index) =>
          goWizard({
            step: "stage2",
            stage2Phase: "goals",
            goalIndex: index,
            goalSubstep: "title",
          })
        }
      />
    );
  }

  const showHomeButton = isFutureProgrammeStarted(data);

  if (data.step === "instructions") {
    const isLast = data.instructionIndex >= FUTURE_INSTRUCTION_SCREENS.length - 1;
    return (
      <ProgrammeIntroFlow
        programme="future"
        steps={FUTURE_INSTRUCTION_SCREENS}
        stepIndex={data.instructionIndex}
        onBack={() => setData((d) => ({ ...d, instructionIndex: d.instructionIndex - 1 }))}
        onContinue={() =>
          setData((d) =>
            isLast
              ? {
                  ...d,
                  step: "stage1",
                  instructionIndex: 0,
                  stage1Phase: "prompts",
                  promptIndex: 0,
                }
              : { ...d, instructionIndex: d.instructionIndex + 1 }
          )
        }
        lastStepLabel="Begin Stage 1"
      />
    );
  }

  if (data.step === "stage1") {
    if (data.stage1Phase === "prompts") {
      const prompt = FUTURE_STAGE1_PROMPTS[data.promptIndex];
      const isLast = data.promptIndex >= FUTURE_STAGE1_PROMPTS.length - 1;
      return (
        <WizardShell showHomeButton={showHomeButton} onHome={goHome} saveStatus={saveStatus}>
          <PageHeader
            title="Stage 1 — Preliminary Notes"
            subtitle={prompt.label}
            meta={`Question ${data.promptIndex + 1} of ${FUTURE_STAGE1_PROMPTS.length}`}
          />
          <p className="text-sm text-muted">{prompt.hint}</p>
          <textarea
            value={data.imaginationPrompts[prompt.id] ?? ""}
            onChange={(e) => updatePrompt(prompt.id, e.target.value)}
            rows={6}
            aria-label={prompt.label}
            className="textarea-field"
          />
          <div className="flex gap-2">
            <Button
              variant="secondary"
              className="flex-1"
              disabled={data.promptIndex === 0}
              onClick={() => setData((d) => ({ ...d, promptIndex: d.promptIndex - 1 }))}
            >
              Back
            </Button>
            <Button
              className="flex-1"
              onClick={() =>
                setData((d) =>
                  isLast
                    ? { ...d, stage1Phase: "idealFuture", promptIndex: 0 }
                    : { ...d, promptIndex: d.promptIndex + 1 }
                )
              }
            >
              {isLast ? "Ideal Future" : "Next"}
            </Button>
          </div>
        </WizardShell>
      );
    }

    if (data.stage1Phase === "idealFuture") {
      return (
        <WizardShell showHomeButton={showHomeButton} onHome={goHome} saveStatus={saveStatus}>
          <PageHeader
            title="The Ideal Future"
            subtitle="Write about your ideal future without editing or criticizing yourself. Let yourself daydream."
          />
          <textarea
            value={data.idealFutureWrite}
            onChange={(e) => setData((d) => ({ ...d, idealFutureWrite: e.target.value }))}
            rows={12}
            placeholder="Describe your ideal future in detail…"
            aria-label="The Ideal Future"
            className="textarea-field"
          />
          <Button
            className="w-full"
            onClick={() => setData((d) => ({ ...d, stage1Phase: "futureToAvoid" }))}
          >
            Continue
          </Button>
        </WizardShell>
      );
    }

    return (
      <WizardShell showHomeButton={showHomeButton} onHome={goHome} saveStatus={saveStatus}>
        <PageHeader
          title="A Future to Avoid"
          subtitle="Describe a future you want to avoid — what would happen if you drifted without intention?"
        />
        <textarea
          value={data.futureToAvoid}
          onChange={(e) => setData((d) => ({ ...d, futureToAvoid: e.target.value }))}
          rows={8}
          placeholder="Describe the future you do not want…"
          aria-label="A Future to Avoid"
          className="textarea-field"
        />
        <Button
          className="w-full"
          onClick={() =>
            setData((d) => ({
              ...d,
              step: "stage2",
              stage2Phase: "theme",
              goalIndex: 0,
              goalSubstep: "title",
            }))
          }
        >
          Continue to Stage 2
        </Button>
      </WizardShell>
    );
  }

  if (data.step === "stage2") {
    if (data.stage2Phase === "theme") {
      return (
        <WizardShell showHomeButton={showHomeButton} onHome={goHome} saveStatus={saveStatus}>
          <PageHeader
            title="Stage 2 — Theme"
            subtitle="Choose a brief title or theme that captures your ideal future."
          />
          <input
            value={data.themeTitle}
            onChange={(e) => setData((d) => ({ ...d, themeTitle: e.target.value }))}
            placeholder="Theme / title for your ideal future"
            aria-label="Theme / title for your ideal future"
            className="input-field"
          />
          <Button
            className="w-full"
            onClick={() => setData((d) => ({ ...d, stage2Phase: "goals", goalIndex: 0, goalSubstep: "title" }))}
          >
            Set Goals
          </Button>
        </WizardShell>
      );
    }

    const goal = data.goals[data.goalIndex];
    const currentGoalValue = String(goal[data.goalSubstep] ?? "");
    const canAdvanceGoal = currentGoalValue.trim().length > 0;
    const canFinishGoal = isGoalComplete(goal);
    const isLastGoal = data.goalIndex === data.goals.length - 1;
    const isLastSubstep = substepIndex === FUTURE_GOAL_SUBSTEPS.length - 1;
    return (
      <WizardShell showHomeButton={showHomeButton} onHome={goHome} saveStatus={saveStatus}>
        <PageHeader
          title="Stage 2 — Goals"
          subtitle={`${currentSubstep.label} · Goal ${goal.rank} of ${data.goals.length}`}
          meta={
            isCoreGoal(goal.rank)
              ? "Core priority"
              : isOptionalGoal(goal.rank)
                ? "Optional goal"
                : "Additional goal"
          }
        />

        <div className="flex flex-wrap gap-2">
          {data.goals.map((g, i) => {
            const active = i === data.goalIndex;
            const core = isCoreGoal(g.rank);
            const optional = isOptionalGoal(g.rank);
            return (
              <button
                key={g.rank}
                type="button"
                aria-current={active ? "step" : undefined}
                onClick={() => setData((d) => ({ ...d, goalIndex: i, goalSubstep: "title" }))}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "bg-brand text-white"
                    : core
                      ? "bg-primary/10 text-primary"
                      : optional
                        ? "bg-slate-100 text-muted opacity-70 dark:bg-white/5"
                        : "bg-slate-50 text-muted dark:bg-white/5"
                }`}
              >
                {g.title.trim() || `Goal ${g.rank}`}
              </button>
            );
          })}
        </div>

        {goal.rank === FUTURE_CORE_GOAL_COUNT + 1 && (
          <p className="text-xs text-muted">
            Additional goals are optional refinements. Finish after your main goal if that is enough
            for now, or keep going if you want to define more.
          </p>
        )}

        <Card
          padding="sm"
          className={isOptionalGoal(goal.rank) && !isCoreGoal(goal.rank) ? "opacity-80" : ""}
        >
          <label className="block text-sm">
            <span className="font-medium text-primary">{currentSubstep.label}</span>
            {data.goalSubstep === "title" ? (
              <input
                value={goal.title}
                onChange={(e) => updateGoal(data.goalIndex, "title", e.target.value)}
                placeholder={currentSubstep.placeholder}
                className="input-field mt-2"
              />
            ) : (
              <textarea
                value={String(goal[data.goalSubstep] ?? "")}
                onChange={(e) =>
                  updateGoal(data.goalIndex, data.goalSubstep as keyof FutureGoal, e.target.value)
                }
                rows={5}
                placeholder={currentSubstep.placeholder}
                className="textarea-field mt-2"
              />
            )}
          </label>
        </Card>

        {data.goals.length < FUTURE_GOAL_MAX &&
          isLastGoal &&
          data.goalSubstep === "futureSteps" && (
            <Button variant="secondary" className="w-full" disabled={!canFinishGoal} onClick={addGoal}>
              Add Another Goal ({data.goals.length}/{FUTURE_GOAL_MAX})
            </Button>
          )}

        <div className="flex gap-2">
          <Button
            variant="secondary"
            className="flex-1"
            disabled={data.goalIndex === 0 && substepIndex === 0}
            onClick={goPrevSubstep}
          >
            Back
          </Button>
          <Button
            className="flex-1"
            disabled={!canAdvanceGoal || (isLastGoal && isLastSubstep && !canFinishGoal)}
            onClick={goNextSubstep}
          >
            {isLastGoal && isLastSubstep ? "Finish" : "Next"}
          </Button>
        </div>
      </WizardShell>
    );
  }

  if (data.step === "complete") {
    return (
      <WizardShell showHomeButton={showHomeButton} onHome={goHome} saveStatus={saveStatus}>
        <PageHeader
          title="Future Authoring — Complete"
          subtitle="Your future plan is saved. Return to the programme overview to review or edit any section."
        />
        <Button className="w-full" onClick={goHome}>
          Back to programme overview
        </Button>
      </WizardShell>
    );
  }

  return null;
}

function WizardShell({
  showHomeButton,
  onHome,
  saveStatus,
  children,
}: {
  showHomeButton: boolean;
  onHome: () => void;
  saveStatus: string;
  children: ReactNode;
}) {
  if (!showHomeButton) return <div className="space-y-6">{children}</div>;
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Button variant="secondary" onClick={onHome}>
          Back to programme
        </Button>
        <SaveStatusBadge status={saveStatus} />
      </div>
      {children}
    </div>
  );
}

function FutureProgrammeHome({
  data,
  saveStatus,
  onContinue,
  onEditPrompts,
  onEditIdealFuture,
  onEditFutureToAvoid,
  onEditTheme,
  onEditGoal,
}: {
  data: FutureAuthoringData;
  saveStatus: string;
  onContinue: () => void;
  onEditPrompts: () => void;
  onEditIdealFuture: () => void;
  onEditFutureToAvoid: () => void;
  onEditTheme: () => void;
  onEditGoal: (index: number) => void;
}) {
  const progress = getModuleProgress("future", data);
  const complete = isFutureProgrammeComplete(data);
  const filledPrompts = FUTURE_STAGE1_PROMPTS.filter(
    (p) => (data.imaginationPrompts[p.id] ?? "").trim().length > 0
  ).length;
  const completeGoals = data.goals.filter((g) => isGoalComplete(g)).length;
  const hasContent =
    filledPrompts > 0 ||
    data.idealFutureWrite.trim() ||
    data.futureToAvoid.trim() ||
    data.themeTitle.trim() ||
    data.goals.some(isGoalStarted);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Future Authoring"
        subtitle="Your ideal future — preliminary notes, theme, and prioritized goals."
      />
      <div className="flex flex-wrap items-center gap-3">
        <ProgressRing percent={progress.percent} size={56} strokeWidth={3} />
        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant={
              complete ? "success" : progress.status === "in_progress" ? "warning" : "default"
            }
          >
            {complete ? "Complete" : progress.stepLabel}
          </Badge>
          <span className="text-sm text-muted">
            {filledPrompts}/{FUTURE_STAGE1_PROMPTS.length} prompts · {completeGoals} complete goal
            {completeGoals === 1 ? "" : "s"}
            {data.themeTitle.trim() ? ` · ${data.themeTitle.trim()}` : ""}
          </span>
        </div>
        <SaveStatusBadge status={saveStatus} />
      </div>

      <Button className="w-full" onClick={onContinue}>
        {complete ? "Review & edit" : "Continue writing"}
      </Button>

      <Card>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-primary">Stage 1 — Prompts</h2>
            <p className="mt-1 text-sm text-muted">
              {filledPrompts} of {FUTURE_STAGE1_PROMPTS.length} preliminary notes answered.
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={onEditPrompts}>
            Edit prompts
          </Button>
        </div>
        <div className="mt-4 space-y-3">
          {FUTURE_STAGE1_PROMPTS.map((prompt) => {
            const answer = (data.imaginationPrompts[prompt.id] ?? "").trim();
            if (!answer) return null;
            return (
              <div key={prompt.id} className="border-t border-border pt-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  {prompt.label}
                </p>
                <p className="mt-1 text-sm text-primary">{previewText(answer)}</p>
              </div>
            );
          })}
          {filledPrompts === 0 && (
            <p className="text-sm text-muted">No prompt answers yet.</p>
          )}
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="flex flex-col">
          <h2 className="font-display text-lg font-semibold text-primary">Ideal future</h2>
          <p className="mt-1 flex-1 text-sm text-muted line-clamp-4">
            {previewText(data.idealFutureWrite, 240) || "Not written yet."}
          </p>
          <Button className="mt-4 w-full" variant="secondary" onClick={onEditIdealFuture}>
            Edit
          </Button>
        </Card>

        <Card className="flex flex-col">
          <h2 className="font-display text-lg font-semibold text-primary">Future to avoid</h2>
          <p className="mt-1 flex-1 text-sm text-muted line-clamp-4">
            {previewText(data.futureToAvoid, 240) || "Not written yet."}
          </p>
          <Button className="mt-4 w-full" variant="secondary" onClick={onEditFutureToAvoid}>
            Edit
          </Button>
        </Card>
      </div>

      <Card className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-primary">Theme</h2>
          <p className="mt-1 text-sm text-muted">
            {data.themeTitle.trim() || "No theme title yet."}
          </p>
        </div>
        <Button variant="secondary" onClick={onEditTheme}>
          Edit theme
        </Button>
      </Card>

      <div>
        <h2 className="mb-3 font-display text-lg font-semibold text-primary">Goals</h2>
        <div className="flex flex-wrap gap-2 mb-4">
          {data.goals.map((g, i) => {
            const core = isCoreGoal(g.rank);
            const optional = isOptionalGoal(g.rank);
            const done = isGoalComplete(g);
            return (
              <button
                key={g.rank}
                type="button"
                onClick={() => onEditGoal(i)}
                aria-label={`Edit ${g.title.trim() || `goal ${g.rank}`}`}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  core
                    ? "bg-primary/10 text-primary"
                    : optional
                      ? "bg-slate-100 text-muted opacity-70 dark:bg-white/5"
                      : "bg-slate-50 text-muted dark:bg-white/5"
                }`}
              >
                {g.title.trim() || `Goal ${g.rank}`}
                {done ? " ✓" : ""}
              </button>
            );
          })}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {data.goals.map((goal, i) => {
            if (!isGoalStarted(goal)) return null;
            return (
              <Card key={goal.rank} padding="sm" className="flex flex-col">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-semibold text-primary truncate">
                      {goal.title.trim() || `Goal ${goal.rank}`}
                    </h3>
                    <Badge
                      className="mt-1"
                      variant={isGoalComplete(goal) ? "success" : "warning"}
                    >
                      {isGoalComplete(goal) ? "Complete" : "In progress"}
                    </Badge>
                  </div>
                </div>
                {goal.motives.trim() && (
                  <p className="mt-2 text-sm text-muted line-clamp-2">
                    {previewText(goal.motives, 120)}
                  </p>
                )}
                <Button
                  className="mt-3 w-full"
                  variant="secondary"
                  size="sm"
                  onClick={() => onEditGoal(i)}
                >
                  Edit goal
                </Button>
              </Card>
            );
          })}
        </div>
        {!data.goals.some(isGoalStarted) && (
          <p className="text-sm text-muted">No goals started yet.</p>
        )}
      </div>

      {hasContent && (
        <ExportButtons
          onExportMd={() => exportModule("future", data, "md")}
          onExportTxt={() => exportModule("future", data, "txt")}
        />
      )}
    </div>
  );
}
