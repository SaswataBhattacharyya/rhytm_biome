'use client';

/**
 * Password input with the default-masked eye control Codex added in Relay 08
 * follow-up, reused by sign-in and the new-password form (Relay 09).
 * The parent owns `visible` so it can re-mask on submit; toggling keeps the
 * typed value and the caret field; the button is named for what it does.
 */
import type { ReactNode } from 'react';

export function PasswordField({
  id,
  label,
  value,
  onChange,
  visible,
  onToggle,
  autoComplete,
  disabled,
  error,
  describedBy,
  hint,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  visible: boolean;
  onToggle: () => void;
  autoComplete: 'current-password' | 'new-password';
  disabled?: boolean;
  error?: string | null;
  describedBy?: string;
  hint?: ReactNode;
}) {
  const errId = `${id}-error`;
  const hintId = `${id}-hint`;
  const described = [error ? errId : null, hint && !error ? hintId : null, describedBy ?? null].filter(Boolean).join(' ') || undefined;
  return (
    <div className="daily-field">
      <label htmlFor={id}>{label}</label>
      <div className="daily-password">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          name={autoComplete === 'new-password' ? id : 'password'}
          autoComplete={autoComplete}
          autoCapitalize="none"
          spellCheck={false}
          required
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={!!error || undefined}
          aria-describedby={described}
        />
        <button type="button" aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`} aria-controls={id} disabled={disabled} onClick={onToggle}>
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" />
            <circle cx="12" cy="12" r="2.5" />
            {visible && <path d="M3 3l18 18" />}
          </svg>
        </button>
      </div>
      {hint && !error ? (
        <p id={hintId} className="field-hint">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errId} className="field-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}
