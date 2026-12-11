import type {
  AuthoringModule,
  FutureAuthoringData,
  PastAuthoringData,
  PresentAuthoringData,
  PresentAuthoringOverview,
  PresentAuthoringItem,
  PresentPartKey,
} from "@self-authoring/shared";
import {
  defaultPresentData,
  legacyPartFromOldData,
  normalizeFutureData,
  normalizePastData,
  normalizePresentData,
} from "@self-authoring/shared";
import { FUTURE_STAGE1_PROMPTS, TRAIT_LABELS, getPastEpochSuggestion } from "@self-authoring/shared";

type Format = "md" | "txt";

function heading(text: string, level: number, format: Format): string {
  if (format === "md") return `${"#".repeat(level)} ${text}\n\n`;
  return `${text}\n${"=".repeat(Math.min(text.length, 40))}\n\n`;
}

function line(label: string, value: string, format: Format): string {
  if (format === "md") return `**${label}:** ${value}\n\n`;
  return `${label}: ${value}\n\n`;
}

/** Triggers a client-side file download. */
export function downloadFile(content: string, filename: string, mime = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Downloads any serializable value as a pretty-printed JSON file. */
export function downloadJson(data: unknown, filename: string) {
  downloadFile(JSON.stringify(data, null, 2), filename, "application/json;charset=utf-8");
}

function formatPartItems(
  items: PresentAuthoringItem[],
  part: PresentPartKey,
  format: Format
): string {
  let out = "";
  const sorted = [...items].sort((a, b) => a.order - b.order);
  for (const item of sorted) {
    out += heading(item.text, 2, format);
    out += line("Trait", TRAIT_LABELS[item.trait], format);
    out += line("Impact order", String(item.order), format);
    if (item.reflection.example) {
      out += heading("Specific Example", 3, format);
      out += `${item.reflection.example}\n\n`;
    }
    if (item.reflection.lesson) {
      const lessonTitle =
        part === "faults" ? "What I Could Have Done Differently" : "Using This Virtue More Effectively";
      out += heading(lessonTitle, 3, format);
      out += `${item.reflection.lesson}\n\n`;
    }
    if (part === "faults" && item.reflection.betterOutcome) {
      out += heading("Better Outcome", 3, format);
      out += `${item.reflection.betterOutcome}\n\n`;
    }
  }
  return out;
}

/** Formats the present programme overview for export. */
function formatPresentOverview(overview: PresentAuthoringOverview, format: Format): string {
  let out = heading("AI Overview", 2, format);
  out += `${overview.summary}\n\n`;

  const sections: Array<[string, string[]]> = [
    ["Fault Patterns", overview.faultPatterns],
    ["Virtue Strengths", overview.virtueStrengths],
    ["Growth Areas", overview.growthAreas],
    ["Actionable Recommendations", overview.actionableRecommendations],
  ];

  for (const [title, items] of sections) {
    if (!items.length) continue;
    out += heading(title, 3, format);
    for (const item of items) {
      out += `- ${item}\n`;
    }
    out += "\n";
  }

  return out;
}

/** Formats present authoring programme for export. */
export function formatPresentExport(data: PresentAuthoringData, format: Format): string {
  let out = heading("Present Authoring", 1, format);
  if (data.overview) {
    out += formatPresentOverview(data.overview, format);
  }
  out += heading("Faults", 2, format);
  out += formatPartItems(data.faults.finalSelections, "faults", format);
  out += heading("Virtues", 2, format);
  out += formatPartItems(data.virtues.finalSelections, "virtues", format);
  return out;
}

/** Formats past authoring for export. */
export function formatPastExport(data: PastAuthoringData, format: Format): string {
  let out = heading("Past Authoring", 1, format);
  for (const [index, epoch] of data.epochs.entries()) {
    out += heading(epoch.label.trim() || getPastEpochSuggestion(index), 2, format);
    for (const exp of epoch.experiences) {
      if (!exp.title && !exp.howItShapedMe) continue;
      out += heading(exp.title || "Experience", 3, format);
      out += `${exp.howItShapedMe}\n\n`;
    }
  }
  if (data.conclusion?.trim()) {
    out += heading("Conclusion", 2, format);
    out += `${data.conclusion}\n\n`;
  }
  return out;
}

/** Formats future authoring for export. */
export function formatFutureExport(data: FutureAuthoringData, format: Format): string {
  let out = heading("Future Authoring", 1, format);
  out += heading("Stage 1 — Preliminary Notes", 2, format);
  for (const prompt of [
    ...FUTURE_STAGE1_PROMPTS.map((p) => ({ label: p.label, answer: data.imaginationPrompts[p.id] })),
  ]) {
    if (!prompt.answer?.trim()) continue;
    out += heading(prompt.label, 3, format);
    out += `${prompt.answer}\n\n`;
  }
  if (data.idealFutureWrite) {
    out += heading("The Ideal Future", 3, format);
    out += `${data.idealFutureWrite}\n\n`;
  }
  if (data.futureToAvoid) {
    out += heading("A Future to Avoid", 3, format);
    out += `${data.futureToAvoid}\n\n`;
  }
  out += heading("Stage 2 — Goals", 2, format);
  if (data.themeTitle) out += line("Theme", data.themeTitle, format);
  for (const goal of data.goals) {
    if (!goal.title?.trim()) continue;
    out += heading(`Goal ${goal.rank}: ${goal.title}`, 3, format);
    const sections: Array<[string, string]> = [
      ["Motives", goal.motives],
      ["Expected Impact", goal.expectedImpact],
      ["Obstacles", goal.obstacles],
      ["Monitoring", goal.monitoring],
      ["Strategy", goal.strategy],
      ["Future Steps", goal.futureSteps],
    ];
    for (const [label, value] of sections) {
      if (!value?.trim()) continue;
      out += heading(label, 4, format);
      out += `${value}\n\n`;
    }
  }
  return out;
}

/** Exports any module data in the chosen format. */
export function exportModule(module: AuthoringModule, data: unknown, format: Format) {
  let content = "";
  const ext = format;
  if (module === "present") {
    content = formatPresentExport(data as PresentAuthoringData, format);
  } else if (module === "past") {
    content = formatPastExport(data as PastAuthoringData, format);
  } else {
    content = formatFutureExport(data as FutureAuthoringData, format);
  }
  downloadFile(content, `${module}-authoring.${ext}`);
}

/** Weaves Past, Present, and Future authoring into one cumulative life-narrative document. */
export function formatCombinedExport(
  modules: {
    past?: PastAuthoringData;
    present?: PresentAuthoringData;
    future?: FutureAuthoringData;
  },
  format: Format
): string {
  let out = heading("Your Life Narrative", 1, format);
  out +=
    "A single document tying together where you've been, who you are today, and where you're headed.\n\n";

  if (modules.past) {
    out += formatPastExport(modules.past, format);
  }
  if (modules.present) {
    out += formatPresentExport(modules.present, format);
  }
  if (modules.future) {
    out += formatFutureExport(modules.future, format);
  }

  return out;
}

/** Downloads the combined life-narrative document. */
export function exportCombined(
  modules: {
    past?: PastAuthoringData;
    present?: PresentAuthoringData;
    future?: FutureAuthoringData;
  },
  format: Format
) {
  downloadFile(formatCombinedExport(modules, format), `life-narrative.${format}`);
}

export type DataExportFormat = "txt" | "md" | "pdf";
export type DataExportProgramme = "all" | "past" | "present" | "future";

export interface DataExportDocuments {
  past?: PastAuthoringData;
  present?: PresentAuthoringData;
  future?: FutureAuthoringData;
}

interface RawAuthoringDocument {
  module: AuthoringModule;
  data: unknown;
}

const programmeFileNames: Record<DataExportProgramme, string> = {
  all: "all-programmes",
  past: "past-authoring",
  present: "present-authoring",
  future: "future-authoring",
};

/** Normalizes fetched authoring documents into export-ready programme data. */
export function normalizeDataExportDocuments(documents: RawAuthoringDocument[]): DataExportDocuments {
  let presentLegacyFaults: unknown;
  let presentLegacyVirtues: unknown;
  const exportDocuments: DataExportDocuments = {};

  for (const document of documents) {
    if (document.module === "past") {
      exportDocuments.past = normalizePastData(document.data as Partial<PastAuthoringData>);
    } else if (document.module === "future") {
      exportDocuments.future = normalizeFutureData(document.data as Partial<FutureAuthoringData>);
    } else if (document.module === "present") {
      exportDocuments.present = normalizePresentData(document.data as Partial<PresentAuthoringData>);
    } else if (document.module === "faults") {
      presentLegacyFaults = document.data;
    } else if (document.module === "virtues") {
      presentLegacyVirtues = document.data;
    }
  }

  if (!exportDocuments.present && (presentLegacyFaults || presentLegacyVirtues)) {
    const base = defaultPresentData();
    exportDocuments.present = {
      ...base,
      faults: presentLegacyFaults
        ? legacyPartFromOldData(presentLegacyFaults as Parameters<typeof legacyPartFromOldData>[0], "faults")
        : base.faults,
      virtues: presentLegacyVirtues
        ? legacyPartFromOldData(
            presentLegacyVirtues as Parameters<typeof legacyPartFromOldData>[0],
            "virtues"
          )
        : base.virtues,
    };
  }

  return exportDocuments;
}

function getDataForProgramme(
  documents: DataExportDocuments,
  programme: DataExportProgramme
): DataExportDocuments {
  if (programme === "all") return documents;
  return { [programme]: documents[programme] } as DataExportDocuments;
}

function getProgrammeTitle(programme: DataExportProgramme): string {
  if (programme === "all") return "Your Life Narrative";
  if (programme === "past") return "Past Authoring";
  if (programme === "present") return "Present Authoring";
  return "Future Authoring";
}

function getProgrammeFileName(programme: DataExportProgramme, format: DataExportFormat): string {
  return `${programmeFileNames[programme]}.${format}`;
}

function formatExportedDocuments(documents: DataExportDocuments, programme: DataExportProgramme, format: Exclude<DataExportFormat, "pdf">): string {
  if (programme === "all") {
    return formatCombinedExport(documents, format);
  }

  if (programme === "past") {
    return documents.past ? formatPastExport(documents.past, format) : "";
  }
  if (programme === "present") {
    return documents.present ? formatPresentExport(documents.present, format) : "";
  }
  return documents.future ? formatFutureExport(documents.future, format) : "";
}

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (character) => {
    if (character === "&") return "&amp;";
    if (character === "<") return "&lt;";
    if (character === ">") return "&gt;";
    if (character === '"') return "&quot;";
    return "&#39;";
  });
}

function paragraphBlock(text: string): string {
  return `<p>${escapeHtml(text).replace(/\n/g, "<br />")}</p>`;
}

function listBlock(title: string, items: string[]): string {
  if (!items.length) return "";
  return `
    <div class="list-block">
      <h4>${escapeHtml(title)}</h4>
      <ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
    </div>
  `;
}

function renderPastProgrammeHtml(data: PastAuthoringData): string {
  const epochs = data.epochs
    .map((epoch, index) => {
      const experiences = epoch.experiences.filter((experience) => experience.title.trim() || experience.howItShapedMe.trim());
      if (!experiences.length) return "";
      return `
        <section class="entry">
          <h3>${escapeHtml(epoch.label.trim() || getPastEpochSuggestion(index))}</h3>
          ${experiences
            .map(
              (experience) => `
                <article class="subentry">
                  <h4>${escapeHtml(experience.title || "Experience")}</h4>
                  ${experience.howItShapedMe ? paragraphBlock(experience.howItShapedMe) : ""}
                </article>
              `
            )
            .join("")}
        </section>
      `;
    })
    .filter(Boolean)
    .join("");

  const conclusion = data.conclusion.trim()
    ? `
      <section class="entry">
        <h3>Conclusion</h3>
        ${paragraphBlock(data.conclusion)}
      </section>
    `
    : "";

  return `
    <section class="programme">
      <div class="programme-header">
        <p class="eyebrow">Programme</p>
        <h2>Past Authoring</h2>
      </div>
      ${epochs || conclusion ? `${epochs}${conclusion}` : `<p class="empty">No saved content yet.</p>`}
    </section>
  `;
}

function renderPresentProgrammeHtml(data: PresentAuthoringData): string {
  const overview = data.overview
    ? `
      <section class="entry">
        <h3>AI Overview</h3>
        ${paragraphBlock(data.overview.summary)}
        ${listBlock("Fault Patterns", data.overview.faultPatterns)}
        ${listBlock("Virtue Strengths", data.overview.virtueStrengths)}
        ${listBlock("Growth Areas", data.overview.growthAreas)}
        ${listBlock("Actionable Recommendations", data.overview.actionableRecommendations)}
      </section>
    `
    : "";

  const renderPart = (title: string, items: PresentAuthoringItem[], part: PresentPartKey) => {
    if (!items.length) return "";
    return `
      <section class="entry">
        <h3>${title}</h3>
        ${items
          .slice()
          .sort((a, b) => a.order - b.order)
          .map(
            (item) => `
              <article class="subentry">
                <h4>#${item.order} · ${escapeHtml(item.text)} <span>(${escapeHtml(TRAIT_LABELS[item.trait])})</span></h4>
                ${item.reflection.example ? paragraphBlock(item.reflection.example) : ""}
                ${item.reflection.lesson ? paragraphBlock(item.reflection.lesson) : ""}
                ${part === "faults" && item.reflection.betterOutcome ? paragraphBlock(item.reflection.betterOutcome) : ""}
              </article>
            `
          )
          .join("")}
      </section>
    `;
  };

  const faults = renderPart("Faults", data.faults.finalSelections, "faults");
  const virtues = renderPart("Virtues", data.virtues.finalSelections, "virtues");

  return `
    <section class="programme">
      <div class="programme-header">
        <p class="eyebrow">Programme</p>
        <h2>Present Authoring</h2>
      </div>
      ${overview}${faults}${virtues || (!overview && !faults ? `<p class="empty">No saved content yet.</p>` : "")}
    </section>
  `;
}

function renderFutureProgrammeHtml(data: FutureAuthoringData): string {
  const promptSections = FUTURE_STAGE1_PROMPTS.map((prompt) => {
    const answer = data.imaginationPrompts[prompt.id]?.trim();
    if (!answer) return "";
    return `
      <article class="subentry">
        <h4>${escapeHtml(prompt.label)}</h4>
        ${paragraphBlock(answer)}
      </article>
    `;
  }).join("");

  const stage1Extras = [
    data.idealFutureWrite
      ? `
        <article class="subentry">
          <h4>The Ideal Future</h4>
          ${paragraphBlock(data.idealFutureWrite)}
        </article>
      `
      : "",
    data.futureToAvoid
      ? `
        <article class="subentry">
          <h4>A Future to Avoid</h4>
          ${paragraphBlock(data.futureToAvoid)}
        </article>
      `
      : "",
  ].join("");

  const goalSections = data.goals
    .filter((goal) => goal.title.trim())
    .map(
      (goal) => `
        <article class="subentry">
          <h4>Goal ${goal.rank}: ${escapeHtml(goal.title)}</h4>
          ${goal.motives ? paragraphBlock(goal.motives) : ""}
          ${goal.expectedImpact ? paragraphBlock(goal.expectedImpact) : ""}
          ${goal.obstacles ? paragraphBlock(goal.obstacles) : ""}
          ${goal.monitoring ? paragraphBlock(goal.monitoring) : ""}
          ${goal.strategy ? paragraphBlock(goal.strategy) : ""}
          ${goal.futureSteps ? paragraphBlock(goal.futureSteps) : ""}
        </article>
      `
    )
    .join("");

  const stage1Section =
    promptSections || stage1Extras
      ? `
        <section class="entry">
          <h3>Stage 1 — Preliminary Notes</h3>
          ${promptSections}${stage1Extras}
        </section>
      `
      : "";

  const stage2Section =
    data.themeTitle.trim() || goalSections
      ? `
        <section class="entry">
          <h3>Stage 2 — Goals</h3>
          ${
            data.themeTitle.trim()
              ? `
                <article class="subentry">
                  <h4>Theme</h4>
                  ${paragraphBlock(data.themeTitle)}
                </article>
              `
              : ""
          }
          ${goalSections}
        </section>
      `
      : "";

  return `
    <section class="programme">
      <div class="programme-header">
        <p class="eyebrow">Programme</p>
        <h2>Future Authoring</h2>
      </div>
      ${stage1Section || stage2Section ? `${stage1Section}${stage2Section}` : `<p class="empty">No saved content yet.</p>`}
    </section>
  `;
}

function renderExportHtml(documents: DataExportDocuments, programme: DataExportProgramme): string {
  const sections =
    programme === "all"
      ? [
          documents.past ? renderPastProgrammeHtml(documents.past) : "",
          documents.present ? renderPresentProgrammeHtml(documents.present) : "",
          documents.future ? renderFutureProgrammeHtml(documents.future) : "",
        ]
          .filter(Boolean)
          .join("") || `<section class="programme"><p class="empty">No saved content yet.</p></section>`
      : programme === "past"
        ? documents.past
          ? renderPastProgrammeHtml(documents.past)
          : `<section class="programme"><p class="empty">No saved content yet.</p></section>`
        : programme === "present"
          ? documents.present
            ? renderPresentProgrammeHtml(documents.present)
            : `<section class="programme"><p class="empty">No saved content yet.</p></section>`
          : documents.future
            ? renderFutureProgrammeHtml(documents.future)
            : `<section class="programme"><p class="empty">No saved content yet.</p></section>`;

  return `
    <!doctype html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <title>${escapeHtml(getProgrammeTitle(programme))}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <style>
          :root {
            color-scheme: light;
            --ink: #1f2937;
            --muted: #6b7280;
            --border: #ded8cf;
            --surface: #fffdf9;
            --accent: #3e4349;
          }
          * { box-sizing: border-box; }
          html, body { margin: 0; padding: 0; background: #f6f2ea; color: var(--ink); }
          body { font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; line-height: 1.55; }
          .page { max-width: 900px; margin: 0 auto; padding: 40px 24px 56px; }
          .cover { margin-bottom: 28px; padding-bottom: 20px; border-bottom: 1px solid var(--border); }
          .cover h1 { margin: 0; font-family: Georgia, "Times New Roman", serif; font-size: 2.35rem; line-height: 1.1; color: var(--accent); }
          .cover p { margin: 10px 0 0; color: var(--muted); }
          .meta { margin-top: 12px; font-size: 0.82rem; text-transform: uppercase; letter-spacing: 0.08em; }
          .programme { margin-top: 28px; padding: 24px; border: 1px solid var(--border); border-radius: 22px; background: var(--surface); box-shadow: 0 10px 30px rgba(62,67,73,0.06); }
          .programme + .programme { break-before: page; page-break-before: always; }
          .programme-header { margin-bottom: 16px; padding-bottom: 14px; border-bottom: 1px solid var(--border); }
          .programme-header .eyebrow { margin: 0 0 6px; font-size: 0.75rem; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase; color: var(--muted); }
          .programme-header h2 { margin: 0; font-family: Georgia, "Times New Roman", serif; font-size: 1.8rem; line-height: 1.15; color: var(--accent); }
          .entry + .entry { margin-top: 18px; }
          .entry > h3 { margin: 0 0 10px; font-size: 1.05rem; color: var(--ink); }
          .subentry { padding: 14px 0; border-top: 1px solid rgba(31,41,55,0.08); }
          .subentry:first-of-type { border-top: 0; padding-top: 0; }
          .subentry h4 { margin: 0 0 8px; font-size: 0.95rem; color: var(--accent); }
          .subentry h4 span { color: var(--muted); font-weight: 400; }
          p { margin: 0 0 10px; }
          ul { margin: 0 0 10px; padding-left: 18px; }
          li + li { margin-top: 4px; }
          .empty { color: var(--muted); font-style: italic; }
          @media print {
            html, body { background: #fff; }
            .page { max-width: none; padding: 0; }
            .cover { padding: 0 0 16px; }
            .programme { box-shadow: none; break-inside: avoid; }
          }
        </style>
      </head>
      <body>
        <main class="page">
          <section class="cover">
            <h1>${escapeHtml(getProgrammeTitle(programme))}</h1>
            <p>A polished export of your saved authoring data.</p>
            <p class="meta">Exported ${escapeHtml(new Date().toLocaleString())}</p>
          </section>
          ${sections}
        </main>
      </body>
    </html>
  `;
}

/** Downloads or prints authoring data in the chosen format. */
export function exportAuthoringDocuments(
  documents: DataExportDocuments,
  programme: DataExportProgramme,
  format: DataExportFormat
) {
  if (format === "pdf") {
    const win = window.open("", "_blank");
    if (!win) {
      throw new Error("Allow popups to export PDF.");
    }

    win.document.open();
    win.document.write(renderExportHtml(getDataForProgramme(documents, programme), programme));
    win.document.close();
    win.focus();
    win.onafterprint = () => {
      win.close();
    };
    setTimeout(() => {
      win.print();
    }, 100);
    return;
  }

  downloadFile(
    formatExportedDocuments(documents, programme, format),
    getProgrammeFileName(programme, format),
    format === "md" ? "text/markdown;charset=utf-8" : "text/plain;charset=utf-8"
  );
}
