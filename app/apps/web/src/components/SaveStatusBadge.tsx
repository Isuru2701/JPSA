import type { AutosaveStatus } from "../lib/useAutosave";

/** Displays autosave state for authoring modules. */
export function SaveStatusBadge({ status }: { status: AutosaveStatus | string }) {
  if (status === "idle") return null;
  const label =
    status === "saving"
      ? "Saving…"
      : status === "saved"
        ? "Saved"
        : status === "error"
          ? "Save failed"
          : "";
  return (
    <span className={`text-xs ${status === "error" ? "text-red-600" : "text-muted"}`}>
      {label}
    </span>
  );
}
