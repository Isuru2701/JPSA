import { useEffect, useState } from "react";
import type { ComponentProps, FocusEvent, MouseEvent, ReactNode } from "react";
import { Button } from "./Button";

interface ConfirmButtonProps extends Omit<ComponentProps<typeof Button>, "children" | "onClick"> {
  children: ReactNode;
  confirmLabel: ReactNode;
  onConfirm: (event: MouseEvent<HTMLButtonElement>) => void;
  resetAfterMs?: number;
}

/** Requires a second click before running a destructive action. */
export function ConfirmButton({
  children,
  confirmLabel,
  onConfirm,
  onBlur,
  disabled,
  resetAfterMs = 4000,
  type = "button",
  ...props
}: ConfirmButtonProps) {
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (!confirming) return;
    const timeoutId = window.setTimeout(() => setConfirming(false), resetAfterMs);
    return () => window.clearTimeout(timeoutId);
  }, [confirming, resetAfterMs]);

  useEffect(() => {
    if (!disabled) return;
    setConfirming(false);
  }, [disabled]);

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (!confirming) {
      setConfirming(true);
      return;
    }
    setConfirming(false);
    onConfirm(event);
  };

  const handleBlur = (event: FocusEvent<HTMLButtonElement>) => {
    setConfirming(false);
    onBlur?.(event);
  };

  return (
    <Button
      {...props}
      type={type}
      disabled={disabled}
      aria-live="polite"
      onBlur={handleBlur}
      onClick={handleClick}
    >
      {confirming ? confirmLabel : children}
    </Button>
  );
}
