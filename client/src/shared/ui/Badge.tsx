import type { ReactNode } from 'react';
import s from './Badge.module.scss';

export function Badge({ tone = 'neutral', icon, children }: { tone?: 'ok' | 'warn' | 'neutral' | 'navy'; icon?: ReactNode; children: ReactNode }) {
  return (
    <span className={`${s.badge} ${s[tone]}`}>
      {icon}
      {children}
    </span>
  );
}
