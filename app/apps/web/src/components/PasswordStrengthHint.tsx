interface Rule {
  label: string;
  test: (password: string) => boolean;
}

const RULES: Rule[] = [
  { label: "At least 8 characters", test: (p) => p.length >= 8 },
  { label: "One uppercase letter", test: (p) => /[A-Z]/.test(p) },
  { label: "One number", test: (p) => /[0-9]/.test(p) },
  { label: "One symbol", test: (p) => /[^A-Za-z0-9]/.test(p) },
];

/** Scores a password against the rule set (0–4). */
function scorePassword(password: string): number {
  return RULES.filter((rule) => rule.test(password)).length;
}

const STRENGTH_LABELS = ["Very weak", "Weak", "Fair", "Good", "Strong"];
const STRENGTH_COLORS = [
  "bg-rose-400",
  "bg-rose-400",
  "bg-amber-400",
  "bg-emerald-400",
  "bg-emerald-500",
];

/** Live password requirements checklist with a strength meter. */
export function PasswordStrengthHint({ password }: { password: string }) {
  const score = password ? scorePassword(password) : 0;

  return (
    <div className="space-y-2 rounded-xl border border-border bg-surface p-3">
      <div className="flex items-center gap-2">
        <div className="flex h-1.5 flex-1 gap-1">
          {RULES.map((_, i) => (
            <div
              key={i}
              className={`h-full flex-1 rounded-full transition-colors ${
                i < score ? STRENGTH_COLORS[score] : "bg-border"
              }`}
            />
          ))}
        </div>
        <span className="shrink-0 text-xs font-medium text-muted">
          {password ? STRENGTH_LABELS[score] : "Enter a password"}
        </span>
      </div>
      <ul className="grid gap-1 text-xs text-muted sm:grid-cols-2">
        {RULES.map((rule) => {
          const met = rule.test(password);
          return (
            <li key={rule.label} className={`flex items-center gap-1.5 ${met ? "text-emerald-700 dark:text-emerald-400" : ""}`}>
              <span aria-hidden="true">{met ? "✓" : "○"}</span>
              {rule.label}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
