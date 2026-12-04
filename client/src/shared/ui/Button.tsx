import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router';
import s from './Button.module.scss';

type Variant = 'primary' | 'dark' | 'secondary' | 'onDark';

interface Common {
  variant?: Variant;
  block?: boolean;
  size?: 'md' | 'sm';
  children: ReactNode;
  className?: string;
}

const cls = ({ variant = 'primary', block, size, className }: Common) =>
  [s.btn, s[variant], block && s.block, size === 'sm' && s.sm, className].filter(Boolean).join(' ');

export function Button(props: Common & ButtonHTMLAttributes<HTMLButtonElement>) {
  const { variant, block, size, className, children, type = 'button', ...rest } = props;
  return (
    <button type={type} className={cls({ variant, block, size, className, children })} {...rest}>
      {children}
    </button>
  );
}

export function ButtonLink(props: Common & { to: string; onClick?: () => void }) {
  const { variant, block, size, className, children, to, onClick } = props;
  return (
    <Link to={to} onClick={onClick} className={cls({ variant, block, size, className, children })}>
      {children}
    </Link>
  );
}
