import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../stores";
import { api } from "../lib/api";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { DataExportMenu } from "../components/DataExportMenu";
import { ConfirmButton } from "../components/ConfirmButton";
import { PageHeader } from "../components/PageHeader";
import { PasswordStrengthHint } from "../components/PasswordStrengthHint";
import { ThemeToggle } from "../components/ThemeToggle";

type FormStatus = "idle" | "saving" | "saved" | "error";

/** Account settings — appearance, email, password, data export, and account deletion. */
export function SettingsPage() {
  const user = useAuthStore((s) => s.user);
  const fetchMe = useAuthStore((s) => s.fetchMe);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();

  const [newEmail, setNewEmail] = useState(user?.email ?? "");
  const [emailPassword, setEmailPassword] = useState("");
  const [emailStatus, setEmailStatus] = useState<FormStatus>("idle");
  const [emailError, setEmailError] = useState("");

  const handleChangeEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailError("");
    setEmailStatus("saving");
    try {
      await api("/account/email", {
        method: "PUT",
        body: JSON.stringify({ password: emailPassword, newEmail }),
      });
      await fetchMe();
      setEmailPassword("");
      setEmailStatus("saved");
    } catch (err) {
      setEmailError(err instanceof Error ? err.message : "Failed to update email");
      setEmailStatus("error");
    }
  };

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newPasswordFocused, setNewPasswordFocused] = useState(false);
  const [passwordStatus, setPasswordStatus] = useState<FormStatus>("idle");
  const [passwordError, setPasswordError] = useState("");

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError("");
    setPasswordStatus("saving");
    try {
      await api("/account/password", {
        method: "PUT",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword("");
      setNewPassword("");
      setPasswordStatus("saved");
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : "Failed to update password");
      setPasswordStatus("error");
    }
  };

  const [deleteError, setDeleteError] = useState("");
  const handleDeleteAccount = async () => {
    setDeleteError("");
    try {
      await api("/account", { method: "DELETE" });
      await logout();
      navigate("/login", { replace: true });
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Failed to delete account");
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader title="Settings" subtitle="Manage your appearance, account, and data." />

      <Card>
        <h2 className="font-display text-lg font-semibold text-primary">Appearance</h2>
        <div className="mt-3 flex items-center justify-between rounded-xl border border-border bg-surface p-3">
          <div>
            <p className="text-sm font-medium text-primary">Dark mode</p>
            <p className="text-xs text-muted">Switch between light and dark themes.</p>
          </div>
          <ThemeToggle className="text-primary" />
        </div>
      </Card>

      <Card>
        <h2 className="font-display text-lg font-semibold text-primary">Email address</h2>
        <p className="mt-1 text-sm text-muted">Currently signed in as {user?.email}.</p>
        <form onSubmit={handleChangeEmail} className="mt-4 space-y-3">
          <label className="block text-sm">
            <span className="font-medium text-primary">New email</span>
            <input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              className="input-field mt-1"
              autoComplete="email"
              required
            />
          </label>
          <label className="block text-sm">
            <span className="font-medium text-primary">Current password</span>
            <input
              type="password"
              value={emailPassword}
              onChange={(e) => setEmailPassword(e.target.value)}
              className="input-field mt-1"
              autoComplete="current-password"
              placeholder="Confirm with your password"
              required
            />
          </label>
          {emailError && <p className="text-sm text-red-600 dark:text-red-400">{emailError}</p>}
          {emailStatus === "saved" && (
            <p className="text-sm text-emerald-700 dark:text-emerald-400">Email updated.</p>
          )}
          <Button type="submit" variant="secondary" disabled={emailStatus === "saving"}>
            {emailStatus === "saving" ? "Saving…" : "Update email"}
          </Button>
        </form>
      </Card>

      <Card>
        <h2 className="font-display text-lg font-semibold text-primary">Password</h2>
        <form onSubmit={handleChangePassword} className="mt-4 space-y-3">
          <label className="block text-sm">
            <span className="font-medium text-primary">Current password</span>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="input-field mt-1"
              autoComplete="current-password"
              required
            />
          </label>
          <label className="block text-sm">
            <span className="font-medium text-primary">New password</span>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              onFocus={() => setNewPasswordFocused(true)}
              className="input-field mt-1"
              autoComplete="new-password"
              placeholder="Min 8 characters"
              required
            />
          </label>
          {(newPasswordFocused || newPassword.length > 0) && (
            <PasswordStrengthHint password={newPassword} />
          )}
          {passwordError && <p className="text-sm text-red-600 dark:text-red-400">{passwordError}</p>}
          {passwordStatus === "saved" && (
            <p className="text-sm text-emerald-700 dark:text-emerald-400">Password updated.</p>
          )}
          <Button type="submit" variant="secondary" disabled={passwordStatus === "saving"}>
            {passwordStatus === "saving" ? "Saving…" : "Update password"}
          </Button>
        </form>
      </Card>

      <Card>
        <h2 className="font-display text-lg font-semibold text-primary">Your data</h2>
        <p className="mt-1 text-sm text-muted">
          Download any programme or all programmes in a polished PDF, or export the text as
          Markdown or plain text.
        </p>
        <DataExportMenu className="mt-4" />
      </Card>

      <Card className="border-rose-200 dark:border-rose-900/50">
        <h2 className="font-display text-lg font-semibold text-rose-700 dark:text-rose-400">
          Danger zone
        </h2>
        <p className="mt-1 text-sm text-muted">
          Permanently deletes your account and all authoring data. This cannot be undone —
          consider downloading your data first.
        </p>
        {deleteError && <p className="mt-2 text-sm text-red-600 dark:text-red-400">{deleteError}</p>}
        <ConfirmButton
          variant="secondary"
          className="mt-4 !border-rose-300 !text-rose-700 hover:!bg-rose-50 dark:!border-rose-900/50 dark:!text-rose-400 dark:hover:!bg-rose-950/30"
          confirmLabel="Confirm — delete my account"
          onConfirm={() => {
            void handleDeleteAccount();
          }}
        >
          Delete account
        </ConfirmButton>
      </Card>
    </div>
  );
}
