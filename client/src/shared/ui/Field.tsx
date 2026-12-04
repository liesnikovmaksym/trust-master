import type { ReactNode } from 'react';
import s from './Field.module.scss';

export const fieldClass = s.control;

export function Field({ id, label, hint, error, children }: { id: string; label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <div className={s.field}>
      <label htmlFor={id} className={s.label}>
        {label}
      </label>
      {children}
      {error ? (
        <span className={s.error} id={`${id}-error`}>
          {error}
        </span>
      ) : (
        hint && (
          <span className={s.hint} id={`${id}-hint`}>
            {hint}
          </span>
        )
      )}
    </div>
  );
}
