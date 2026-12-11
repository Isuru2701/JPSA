import { useEffect, useMemo, useState } from "react";
import type {
  AuthoringModule,
  FutureAuthoringData,
  PastAuthoringData,
  PresentAuthoringData,
} from "@self-authoring/shared";
import {
  FUTURE_STAGE1_PROMPTS,
  TRAIT_LABELS,
  getPastEpochSuggestion,
  normalizeFutureData,
  normalizePastData,
  normalizePresentData,
} from "@self-authoring/shared";
import { api } from "../lib/api";
import { exportCombined } from "../lib/export";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { PageHeader } from "../components/PageHeader";
import { Skeleton } from "../components/Skeleton";

interface DocSummary {
  module: AuthoringModule;
  data: unknown;
}

/** A single combined, printable document weaving Past, Present, and Future authoring together. */
export function LifeNarrativePage() {
  const [docs, setDocs] = useState<DocSummary[] | null>(null);

  useEffect(() => {
    api<{ documents: DocSummary[] }>("/authoring")
      .then((r) => setDocs(r.documents))
      .catch(() => setDocs([]));
  }, []);

  const past = useMemo(() => {
    const raw = docs?.find((d) => d.module === "past")?.data;
    return raw ? normalizePastData(raw as Partial<PastAuthoringData>) : undefined;
  }, [docs]);

  const present = useMemo(() => {
    const raw = docs?.find((d) => d.module === "present")?.data;
    return raw ? normalizePresentData(raw as Partial<PresentAuthoringData>) : undefined;
  }, [docs]);

  const future = useMemo(() => {
    const raw = docs?.find((d) => d.module === "future")?.data;
    return raw ? normalizeFutureData(raw as Partial<FutureAuthoringData>) : undefined;
  }, [docs]);

  if (docs === null) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="h-40 w-full rounded-2xl" />
      </div>
    );
  }

  const hasAnyContent = Boolean(past || present || future);

  return (
    <div className="print-page space-y-8">
      <div className="no-print flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <PageHeader
          title="Your Life Narrative"
          subtitle="Past, Present, and Future authoring, woven into one cumulative document — print it, save it as a PDF, or export the text."
        />
      </div>

      {!hasAnyContent && (
        <Card>
          <p className="text-sm text-muted">
            Nothing to show yet — complete at least one of the Past, Present, or Future programmes
            first.
          </p>
        </Card>
      )}

      {hasAnyContent && (
        <>
          <div className="no-print flex flex-wrap gap-2">
            <Button onClick={() => window.print()}>Print / Save as PDF</Button>
            <Button variant="secondary" onClick={() => exportCombined({ past, present, future }, "md")}>
              Export .md
            </Button>
            <Button variant="secondary" onClick={() => exportCombined({ past, present, future }, "txt")}>
              Export .txt
            </Button>
          </div>

          <header className="border-b border-border pb-4">
            <h1 className="font-display text-3xl font-semibold text-primary">Your Life Narrative</h1>
            <p className="mt-1 text-sm text-muted">Generated {new Date().toLocaleDateString()}</p>
          </header>

          {past && <PastSection data={past} />}
          {present && <PresentSection data={present} />}
          {future && <FutureSection data={future} />}
        </>
      )}
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="font-display text-2xl font-semibold text-primary border-b border-border pb-2">
      {children}
    </h2>
  );
}

function PastSection({ data }: { data: PastAuthoringData }) {
  const filledEpochs = data.epochs
    .map((epoch, i) => ({
      epoch,
      i,
      experiences: epoch.experiences.filter((e) => e.title.trim() || e.howItShapedMe.trim()),
    }))
    .filter((e) => e.experiences.length > 0);

  if (!filledEpochs.length && !data.conclusion.trim()) return null;

  return (
    <section className="space-y-4">
      <SectionTitle>Part One — Your Past</SectionTitle>
      {filledEpochs.map(({ epoch, i, experiences }) => (
        <Card key={i} padding="sm">
          <h3 className="font-display text-lg font-semibold text-primary">
            {epoch.label.trim() || getPastEpochSuggestion(i)}
          </h3>
          {experiences.map((exp, j) => (
            <div key={j} className="mt-3 border-t border-slate-100 pt-3 dark:border-white/10">
              <p className="font-medium text-primary">{exp.title}</p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-muted">{exp.howItShapedMe}</p>
            </div>
          ))}
        </Card>
      ))}
      {data.conclusion.trim() && (
        <Card padding="sm">
          <h3 className="font-display text-lg font-semibold text-primary">Conclusion</h3>
          <p className="mt-2 whitespace-pre-wrap text-sm text-muted">{data.conclusion}</p>
        </Card>
      )}
    </section>
  );
}

function PresentSection({ data }: { data: PresentAuthoringData }) {
  const hasFaults = data.faults.finalSelections.length > 0;
  const hasVirtues = data.virtues.finalSelections.length > 0;
  if (!hasFaults && !hasVirtues) return null;

  return (
    <section className="space-y-4">
      <SectionTitle>Part Two — Your Present</SectionTitle>
      {data.overview && (
        <Card padding="sm">
          <h3 className="font-display text-lg font-semibold text-primary">AI Overview</h3>
          <p className="mt-2 text-sm text-muted">{data.overview.summary}</p>
        </Card>
      )}
      {hasFaults && (
        <Card padding="sm">
          <h3 className="font-display text-lg font-semibold text-primary">Faults</h3>
          {[...data.faults.finalSelections]
            .sort((a, b) => a.order - b.order)
            .map((item) => (
              <div key={item.itemId} className="mt-3 border-t border-slate-100 pt-3 dark:border-white/10">
                <p className="font-medium text-primary">
                  #{item.order} · {item.text}{" "}
                  <span className="font-normal text-muted">({TRAIT_LABELS[item.trait]})</span>
                </p>
                {item.reflection.example && (
                  <p className="mt-1 whitespace-pre-wrap text-sm text-muted">{item.reflection.example}</p>
                )}
              </div>
            ))}
        </Card>
      )}
      {hasVirtues && (
        <Card padding="sm">
          <h3 className="font-display text-lg font-semibold text-primary">Virtues</h3>
          {[...data.virtues.finalSelections]
            .sort((a, b) => a.order - b.order)
            .map((item) => (
              <div key={item.itemId} className="mt-3 border-t border-slate-100 pt-3 dark:border-white/10">
                <p className="font-medium text-primary">
                  #{item.order} · {item.text}{" "}
                  <span className="font-normal text-muted">({TRAIT_LABELS[item.trait]})</span>
                </p>
                {item.reflection.example && (
                  <p className="mt-1 whitespace-pre-wrap text-sm text-muted">{item.reflection.example}</p>
                )}
              </div>
            ))}
        </Card>
      )}
    </section>
  );
}

function FutureSection({ data }: { data: FutureAuthoringData }) {
  const filledPrompts = FUTURE_STAGE1_PROMPTS.filter((p) =>
    (data.imaginationPrompts[p.id] ?? "").trim()
  );
  const startedGoals = data.goals.filter((g) => g.title.trim());
  const hasContent =
    filledPrompts.length > 0 ||
    data.idealFutureWrite.trim() ||
    data.futureToAvoid.trim() ||
    data.themeTitle.trim() ||
    startedGoals.length > 0;
  if (!hasContent) return null;

  return (
    <section className="space-y-4">
      <SectionTitle>Part Three — Your Future</SectionTitle>
      {data.themeTitle.trim() && (
        <Card padding="sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Theme</p>
          <p className="mt-1 font-display text-lg text-primary">{data.themeTitle}</p>
        </Card>
      )}
      {data.idealFutureWrite.trim() && (
        <Card padding="sm">
          <h3 className="font-display text-lg font-semibold text-primary">The Ideal Future</h3>
          <p className="mt-2 whitespace-pre-wrap text-sm text-muted">{data.idealFutureWrite}</p>
        </Card>
      )}
      {data.futureToAvoid.trim() && (
        <Card padding="sm">
          <h3 className="font-display text-lg font-semibold text-primary">A Future to Avoid</h3>
          <p className="mt-2 whitespace-pre-wrap text-sm text-muted">{data.futureToAvoid}</p>
        </Card>
      )}
      {startedGoals.length > 0 && (
        <Card padding="sm">
          <h3 className="font-display text-lg font-semibold text-primary">Goals</h3>
          {startedGoals.map((goal) => (
            <div key={goal.rank} className="mt-3 border-t border-slate-100 pt-3 dark:border-white/10">
              <p className="font-medium text-primary">
                Goal {goal.rank}: {goal.title}
              </p>
              {goal.motives && <p className="mt-1 whitespace-pre-wrap text-sm text-muted">{goal.motives}</p>}
            </div>
          ))}
        </Card>
      )}
    </section>
  );
}
