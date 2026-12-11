import { useEffect, useState, type ReactNode } from "react";
import type { PastAuthoringData, PastEpoch } from "@self-authoring/shared";
import {
  getPastEpochSuggestion,
  isEpochStarted,
  isPastProgrammeComplete,
  isPastProgrammeStarted,
  PAST_EPOCH_MAX,
  PAST_EPOCH_MIN,
  PAST_EXPERIENCE_MAX,
  PAST_EXPERIENCE_MIN,
  PAST_INTRO_SCREENS,
  clampEpochCount,
  createDefaultEpochs,
  defaultPastData,
  emptyPastExperience,
  normalizePastData,
} from "@self-authoring/shared";
import { api } from "../lib/api";
import { useAutosave } from "../lib/useAutosave";
import { exportModule } from "../lib/export";
import { getModuleProgress } from "../lib/progress";
import { Button } from "../components/Button";
import { Badge } from "../components/Badge";
import { Card } from "../components/Card";
import { ConfirmButton } from "../components/ConfirmButton";
import { PageHeader } from "../components/PageHeader";
import { ExportButtons } from "../components/ExportButtons";
import { ProgressRing } from "../components/ProgressRing";
import { ProgrammeIntroFlow } from "../components/ProgrammeIntroFlow";
import { SaveStatusBadge } from "../components/SaveStatusBadge";

type ViewMode = "home" | "wizard";

/** Past authoring — guided epochs with experiences, conclusion, and programme overview. */
export function PastAuthoringPage() {
  const [data, setData] = useState<PastAuthoringData>(defaultPastData);
  const [loaded, setLoaded] = useState(false);
  const [view, setView] = useState<ViewMode>("wizard");

  const { status: saveStatus } = useAutosave("past", data, loaded);

  useEffect(() => {
    api<{ document: { data: PastAuthoringData } | null }>("/authoring/past")
      .then((r) => {
        if (r.document?.data) {
          const normalized = normalizePastData(r.document.data);
          setData(normalized);
          if (isPastProgrammeStarted(normalized)) setView("home");
        }
        setLoaded(true);
      })
      .catch(() => setLoaded(true));
  }, []);

  const getEpochLabel = (index: number, label: string) => label.trim() || getPastEpochSuggestion(index);

  const goHome = () => setView("home");

  const goWizard = (patch?: Partial<PastAuthoringData>) => {
    if (patch) setData((d) => ({ ...d, ...patch }));
    setView("wizard");
  };

  const setEpochCount = (count: number) => {
    const next = clampEpochCount(count);
    setData((d) => {
      let epochs = [...d.epochs];
      if (next > epochs.length) {
        const extra = createDefaultEpochs(next - epochs.length);
        epochs = [...epochs, ...extra];
      } else {
        epochs = epochs.slice(0, next);
      }
      return {
        ...d,
        epochs,
        epochIndex: Math.min(d.epochIndex, Math.max(0, epochs.length - 1)),
      };
    });
  };

  const updateEpochLabel = (index: number, label: string) => {
    setData((d) => ({
      ...d,
      epochs: d.epochs.map((e, i) => (i === index ? { ...e, label } : e)),
    }));
  };

  const updateExperience = (
    epochIdx: number,
    expIdx: number,
    field: "title" | "howItShapedMe",
    value: string
  ) => {
    setData((d) => ({
      ...d,
      epochs: d.epochs.map((e, i) =>
        i === epochIdx
          ? {
              ...e,
              experiences: e.experiences.map((exp, j) =>
                j === expIdx ? { ...exp, [field]: value } : exp
              ),
            }
          : e
      ),
    }));
  };

  const addExperience = (epochIdx: number) => {
    setData((d) => ({
      ...d,
      epochs: d.epochs.map((e, i) =>
        i === epochIdx && e.experiences.length < PAST_EXPERIENCE_MAX
          ? { ...e, experiences: [...e.experiences, emptyPastExperience()] }
          : e
      ),
    }));
  };

  const removeExperience = (epochIdx: number, expIdx: number) => {
    setData((d) => ({
      ...d,
      epochs: d.epochs.map((e, i) => {
        if (i !== epochIdx || e.experiences.length <= PAST_EXPERIENCE_MIN) return e;
        return { ...e, experiences: e.experiences.filter((_, j) => j !== expIdx) };
      }),
    }));
  };

  if (!loaded) return <p className="text-muted">Loading…</p>;

  if (view === "home") {
    return (
      <PastProgrammeHome
        data={data}
        saveStatus={saveStatus}
        onContinue={() => {
          if (isPastProgrammeComplete(data)) {
            goWizard({ step: "conclusion" });
            return;
          }
          goWizard();
        }}
        onEditEpochSetup={() => goWizard({ step: "epochSetup" })}
        onEditEpoch={(index) => goWizard({ step: "epochs", epochIndex: index })}
        onEditConclusion={() => goWizard({ step: "conclusion" })}
      />
    );
  }

  const showHomeButton = isPastProgrammeStarted(data);

  if (data.step === "intro") {
    const isLast = data.introIndex >= PAST_INTRO_SCREENS.length - 1;
    return (
      <ProgrammeIntroFlow
        programme="past"
        steps={PAST_INTRO_SCREENS}
        stepIndex={data.introIndex}
        onBack={() => setData((d) => ({ ...d, introIndex: d.introIndex - 1 }))}
        onContinue={() =>
          setData((d) =>
            isLast
              ? { ...d, step: "epochSetup", introIndex: 0 }
              : { ...d, introIndex: d.introIndex + 1 }
          )
        }
        lastStepLabel="Set Up Epochs"
      />
    );
  }

  if (data.step === "epochSetup") {
    return (
      <WizardShell showHomeButton={showHomeButton} onHome={goHome} saveStatus={saveStatus}>
        <PageHeader
          title="Divide Your Life Into Epochs"
          subtitle={`Seven epochs is recommended, but you may use ${PAST_EPOCH_MIN} to ${PAST_EPOCH_MAX}. The placeholder names are only suggestions. Name each period whatever fits your life best — they can be as short or long as you like. If a period had many significant experiences, it deserves its own epoch.`}
        />
        <Card padding="sm">
          <label className="block text-sm">
            <span className="font-medium text-primary">Number of epochs</span>
            <div className="mt-2 flex items-center gap-3">
              <ConfirmButton
                variant="secondary"
                aria-label="Decrease number of epochs"
                disabled={data.epochs.length <= PAST_EPOCH_MIN}
                confirmLabel="Confirm"
                onConfirm={() => setEpochCount(data.epochs.length - 1)}
              >
                −
              </ConfirmButton>
              <span className="min-w-[3ch] text-center font-semibold" aria-live="polite">
                {data.epochs.length}
              </span>
              <Button
                variant="secondary"
                aria-label="Increase number of epochs"
                disabled={data.epochs.length >= PAST_EPOCH_MAX}
                onClick={() => setEpochCount(data.epochs.length + 1)}
              >
                +
              </Button>
              <span className="text-xs text-muted">Recommended: 7</span>
            </div>
          </label>
        </Card>
        {data.epochs.map((epoch, i) => (
          <label key={i} className="block text-sm">
            <span className="sr-only">Epoch {i + 1} name</span>
            <input
              value={epoch.label}
              onChange={(e) => updateEpochLabel(i, e.target.value)}
              placeholder={getPastEpochSuggestion(i)}
              aria-label={`Epoch ${i + 1} name`}
              className="input-field placeholder:text-muted"
            />
          </label>
        ))}
        <Button
          className="w-full"
          onClick={() => setData((d) => ({ ...d, step: "epochs", epochIndex: 0 }))}
        >
          Begin Recording Experiences
        </Button>
      </WizardShell>
    );
  }

  if (data.step === "epochs") {
    const epoch = data.epochs[data.epochIndex];
    return (
      <WizardShell showHomeButton={showHomeButton} onHome={goHome} saveStatus={saveStatus}>
        <PageHeader
          title={`Epoch ${data.epochIndex + 1} of ${data.epochs.length}`}
          subtitle={getEpochLabel(data.epochIndex, epoch.label)}
          meta={`${PAST_EXPERIENCE_MIN}–${PAST_EXPERIENCE_MAX} significant experiences per epoch`}
        />
        <label className="block text-sm">
          <span className="font-medium text-primary">Epoch name</span>
          <input
            value={epoch.label}
            onChange={(e) => updateEpochLabel(data.epochIndex, e.target.value)}
            placeholder={getPastEpochSuggestion(data.epochIndex)}
            className="input-field mt-2"
          />
        </label>
        {epoch.experiences.map((exp, expIdx) => (
          <Card key={expIdx} padding="sm">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                Experience {expIdx + 1}
              </p>
              {epoch.experiences.length > PAST_EXPERIENCE_MIN && (
                <ConfirmButton
                  variant="ghost"
                  size="sm"
                  onConfirm={() => removeExperience(data.epochIndex, expIdx)}
                  confirmLabel="Confirm Remove"
                  className="!px-0 !py-0 text-xs text-muted hover:!bg-transparent hover:!text-primary"
                >
                  Remove
                </ConfirmButton>
              )}
            </div>
            <input
              placeholder="Title of this significant experience"
              value={exp.title}
              onChange={(e) =>
                updateExperience(data.epochIndex, expIdx, "title", e.target.value)
              }
              className="input-field mt-2"
            />
            <label className="mt-2 block text-sm">
              <span className="font-medium text-primary">How did this shape who you are today?</span>
              <textarea
                placeholder="Reflect on the impact this experience had on your character, beliefs, or direction…"
                value={exp.howItShapedMe}
                onChange={(e) =>
                  updateExperience(data.epochIndex, expIdx, "howItShapedMe", e.target.value)
                }
                rows={4}
                className="textarea-field mt-2"
              />
            </label>
          </Card>
        ))}
        {epoch.experiences.length < PAST_EXPERIENCE_MAX && (
          <Button variant="secondary" className="w-full" onClick={() => addExperience(data.epochIndex)}>
            Add Experience
          </Button>
        )}
        <div className="flex gap-2">
          <Button
            variant="secondary"
            className="flex-1"
            disabled={data.epochIndex === 0}
            onClick={() => setData((d) => ({ ...d, epochIndex: d.epochIndex - 1 }))}
          >
            Previous Epoch
          </Button>
          <Button
            className="flex-1"
            onClick={() => {
              if (data.epochIndex < data.epochs.length - 1) {
                setData((d) => ({ ...d, epochIndex: d.epochIndex + 1 }));
              } else {
                setData((d) => ({ ...d, step: "conclusion" }));
              }
            }}
          >
            {data.epochIndex < data.epochs.length - 1 ? "Next Epoch" : "Conclusion"}
          </Button>
        </div>
      </WizardShell>
    );
  }

  const filledExperiences = data.epochs.reduce(
    (n, e) => n + e.experiences.filter((x) => x.title.trim() || x.howItShapedMe.trim()).length,
    0
  );

  return (
    <WizardShell showHomeButton={showHomeButton} onHome={goHome} saveStatus={saveStatus}>
      <PageHeader
        title="Conclusion"
        subtitle="Synthesize your autobiography. What themes emerge across your epochs? How does your past illuminate your present and future?"
      />
      <label className="block text-sm">
        <span className="font-medium text-primary">Your synthesis</span>
        <textarea
          value={data.conclusion}
          onChange={(e) => setData((d) => ({ ...d, conclusion: e.target.value }))}
          rows={8}
          placeholder="Write a concluding reflection that ties your experiences together…"
          className="textarea-field mt-2"
        />
      </label>
      <PageHeader
        title="Your Life Story"
        subtitle={`${filledExperiences} experiences across ${data.epochs.length} epochs`}
      />
      {data.epochs.map((epoch: PastEpoch, i: number) => {
        const filled = epoch.experiences.filter((e) => e.title.trim() || e.howItShapedMe.trim());
        if (!filled.length) return null;
        return (
          <Card key={i} padding="sm">
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-display font-semibold text-primary">
                {getEpochLabel(i, epoch.label)}
              </h2>
              <Button
                variant="ghost"
                size="sm"
                className="shrink-0 !px-2 !py-1 text-xs"
                onClick={() => goWizard({ step: "epochs", epochIndex: i })}
              >
                Edit epoch
              </Button>
            </div>
            {filled.map((exp, j) => (
              <div key={j} className="mt-3 border-t border-slate-100 pt-3 dark:border-white/10">
                <p className="font-medium">{exp.title}</p>
                <p className="mt-1 text-sm text-muted">{exp.howItShapedMe}</p>
              </div>
            ))}
          </Card>
        );
      })}
      <ExportButtons
        onExportMd={() => exportModule("past", data, "md")}
        onExportTxt={() => exportModule("past", data, "txt")}
      />
    </WizardShell>
  );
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

function PastProgrammeHome({
  data,
  saveStatus,
  onContinue,
  onEditEpochSetup,
  onEditEpoch,
  onEditConclusion,
}: {
  data: PastAuthoringData;
  saveStatus: string;
  onContinue: () => void;
  onEditEpochSetup: () => void;
  onEditEpoch: (index: number) => void;
  onEditConclusion: () => void;
}) {
  const progress = getModuleProgress("past", data);
  const complete = isPastProgrammeComplete(data);
  const filledExperiences = data.epochs.reduce(
    (n, e) =>
      n + e.experiences.filter((x) => x.title.trim() && x.howItShapedMe.trim()).length,
    0
  );
  const hasContent = filledExperiences > 0 || data.conclusion.trim().length > 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Past Authoring"
        subtitle="Your life story — epochs, experiences, and synthesis."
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
            {data.epochs.length} epochs · {filledExperiences} experiences
            {data.conclusion.trim() ? " · conclusion written" : ""}
          </span>
        </div>
        <SaveStatusBadge status={saveStatus} />
      </div>

      <Button className="w-full" onClick={onContinue}>
        {complete ? "Review & edit" : "Continue writing"}
      </Button>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="flex flex-col">
          <h2 className="font-display text-lg font-semibold text-primary">Epoch setup</h2>
          <p className="mt-1 flex-1 text-sm text-muted">
            {data.epochs.length} life periods named and configured.
          </p>
          <Button className="mt-4 w-full" variant="secondary" onClick={onEditEpochSetup}>
            Edit setup
          </Button>
        </Card>

        <Card className="flex flex-col">
          <h2 className="font-display text-lg font-semibold text-primary">Conclusion</h2>
          <p className="mt-1 flex-1 text-sm text-muted line-clamp-3">
            {data.conclusion.trim() || "No synthesis written yet."}
          </p>
          <Button className="mt-4 w-full" variant="secondary" onClick={onEditConclusion}>
            Edit conclusion
          </Button>
        </Card>
      </div>

      <div>
        <h2 className="mb-3 font-display text-lg font-semibold text-primary">Life epochs</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {data.epochs.map((epoch, i) => {
            const filled = epoch.experiences.filter(
              (e) => e.title.trim() || e.howItShapedMe.trim()
            ).length;
            const started = isEpochStarted(epoch);
            return (
              <Card key={i} padding="sm" className="flex flex-col">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-semibold text-primary truncate">
                      {epoch.label.trim() || getPastEpochSuggestion(i)}
                    </h3>
                    <p className="mt-1 text-xs text-muted">
                      {started ? `${filled} experience${filled === 1 ? "" : "s"} recorded` : "Not started"}
                    </p>
                  </div>
                  <Badge variant={started ? "default" : "default"}>
                    {i + 1}
                  </Badge>
                </div>
                <Button
                  className="mt-3 w-full"
                  variant="secondary"
                  size="sm"
                  onClick={() => onEditEpoch(i)}
                >
                  Edit epoch
                </Button>
              </Card>
            );
          })}
        </div>
      </div>

      {hasContent && (
        <ExportButtons
          onExportMd={() => exportModule("past", data, "md")}
          onExportTxt={() => exportModule("past", data, "txt")}
        />
      )}
    </div>
  );
}
