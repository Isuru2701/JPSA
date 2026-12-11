import { useState } from "react";
import type { AuthoringModule } from "@self-authoring/shared";
import { api } from "../lib/api";
import {
  exportAuthoringDocuments,
  normalizeDataExportDocuments,
  type DataExportFormat,
  type DataExportProgramme,
} from "../lib/export";
import { Button } from "./Button";

interface DataExportMenuProps {
  className?: string;
}

const programmeOptions: Record<DataExportProgramme, string> = {
  all: "All programmes",
  past: "Past",
  present: "Present",
  future: "Future",
};

const formatOptions: Record<DataExportFormat, string> = {
  pdf: "PDF",
  md: "Markdown (.md)",
  txt: "Text (.txt)",
};

/** Compact export chooser for downloading programme data. */
export function DataExportMenu({ className = "" }: DataExportMenuProps) {
  const [open, setOpen] = useState(false);
  const [programme, setProgramme] = useState<DataExportProgramme>("all");
  const [format, setFormat] = useState<DataExportFormat>("pdf");
  const [status, setStatus] = useState<"idle" | "exporting">("idle");
  const [error, setError] = useState("");

  /** Loads the saved data and starts the chosen export. */
  const handleExport = async () => {
    setError("");
    setStatus("exporting");
    try {
      const response = await api<{ documents: Array<{ module: AuthoringModule; data: unknown }> }>(
        "/authoring"
      );
      const documents = normalizeDataExportDocuments(response.documents);
      exportAuthoringDocuments(documents, programme, format);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to export data");
    } finally {
      setStatus("idle");
    }
  };

  const triggerLabel = `Download ${programmeOptions[programme].toLowerCase()} · ${formatOptions[format]}`;

  return (
    <div className={className}>
      <Button
        variant="secondary"
        size="sm"
        className="w-full justify-between"
        onClick={() => {
          setOpen((value) => !value);
        }}
      >
        <span>{triggerLabel}</span>
        <span aria-hidden="true">{open ? "−" : "+"}</span>
      </Button>

      {open && (
        <div className="mt-3 space-y-3 rounded-2xl border border-border bg-surface-elevated p-4 shadow-sm">
          <label className="block text-sm">
            <span className="font-medium text-primary">Programme</span>
            <select
              value={programme}
              onChange={(e) => setProgramme(e.target.value as DataExportProgramme)}
              className="input-field mt-1"
              disabled={status === "exporting"}
            >
              <option value="all">All programmes</option>
              <option value="past">Past</option>
              <option value="present">Present</option>
              <option value="future">Future</option>
            </select>
          </label>

          <label className="block text-sm">
            <span className="font-medium text-primary">Format</span>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as DataExportFormat)}
              className="input-field mt-1"
              disabled={status === "exporting"}
            >
              <option value="pdf">PDF</option>
              <option value="md">Markdown (.md)</option>
              <option value="txt">Text (.txt)</option>
            </select>
          </label>

          <p className="text-xs text-muted">
            PDF opens a print-ready document. Markdown and text download directly.
          </p>

          {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

          <Button
            onClick={() => {
              void handleExport();
            }}
            disabled={status === "exporting"}
            className="w-full"
          >
            {status === "exporting" ? "Preparing…" : format === "pdf" ? "Open PDF" : "Download file"}
          </Button>
        </div>
      )}
    </div>
  );
}
