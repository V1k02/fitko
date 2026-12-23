import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Minus, Plus, MoreHorizontal } from 'lucide-react';

const cx = (...parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(' ');

type ButtonVariant = 'primary' | 'quiet' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const buttonBase =
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-control font-semibold transition-[background-color,color,transform,opacity] duration-150 active:scale-[0.98] disabled:opacity-40 disabled:active:scale-100';

const buttonVariants: Record<ButtonVariant, string> = {
  primary: 'bg-ivory text-ink hover:bg-ivory-hover',
  quiet: 'bg-raised text-ivory hover:bg-raised-hover',
  ghost: 'text-muted hover:text-ivory hover:bg-raised',
  danger: 'bg-danger text-danger-ink hover:opacity-90',
};

const buttonSizes = {
  sm: 'min-h-10 px-3.5 text-sm',
  md: 'min-h-11 px-4 text-[0.9375rem]',
  lg: 'min-h-13 px-5 text-base',
};

export const buttonClass = (variant: ButtonVariant = 'quiet', size: ButtonSize = 'md') =>
  cx(buttonBase, buttonVariants[variant], buttonSizes[size]);

export const Button: React.FC<ButtonProps> = ({
  variant = 'quiet',
  size = 'md',
  type = 'button',
  className,
  ...rest
}) => <button type={type} className={cx(buttonClass(variant as ButtonVariant, size as ButtonSize), className)} {...rest} />;

interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
}

export const IconButton: React.FC<IconButtonProps> = ({ label, type = 'button', className, ...rest }) => (
  <button
    type={type}
    aria-label={label}
    title={label}
    className={cx(
      'inline-flex size-11 shrink-0 items-center justify-center rounded-control text-muted transition-colors hover:bg-raised hover:text-ivory',
      className
    )}
    {...rest}
  />
);

interface SegmentedProps<T extends string> {
  label: string;
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (value: T) => void;
  className?: string;
}

export function Segmented<T extends string>({ label, value, options, onChange, className }: SegmentedProps<T>) {
  return (
    <div role="group" aria-label={label} className={cx('inline-flex rounded-control bg-ground p-1', className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx(
            'min-h-9 flex-1 whitespace-nowrap rounded-[0.625rem] px-3 text-sm font-semibold transition-colors',
            value === o.value ? 'bg-raised-hover text-ivory' : 'text-muted hover:text-ivory'
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

interface SwitchProps {
  checked: boolean;
  onChange: () => void;
  labelledBy?: string;
  id?: string;
}

export const Switch: React.FC<SwitchProps> = ({ checked, onChange, labelledBy, id }) => (
  <button
    type="button"
    role="switch"
    id={id}
    aria-checked={checked}
    aria-labelledby={labelledBy}
    onClick={onChange}
    className={cx(
      'relative inline-flex h-8 w-13 shrink-0 items-center rounded-full p-1 transition-colors duration-200',
      checked ? 'bg-ivory' : 'bg-raised-hover'
    )}
  >
    <span
      aria-hidden="true"
      className={cx(
        'size-6 rounded-full transition-transform duration-200 ease-out-expo',
        checked ? 'translate-x-5 bg-ink' : 'translate-x-0 bg-muted'
      )}
    />
  </button>
);

interface StepperProps {
  label: string;
  value: React.ReactNode;
  unit?: string;
  onDecrease: () => void;
  onIncrease: () => void;
  size?: 'md' | 'lg';
}

/** Big enough to hit with chalked hands. */
export const Stepper: React.FC<StepperProps> = ({ label, value, unit, onDecrease, onIncrease, size = 'md' }) => {
  const lg = size === 'lg';
  const btn = cx(
    'inline-flex shrink-0 items-center justify-center rounded-control bg-raised text-ivory transition-[background-color,transform] hover:bg-raised-hover active:scale-95',
    lg ? 'size-15' : 'size-11'
  );
  return (
    <div role="group" aria-label={label} className="flex items-center justify-between gap-2">
      <button type="button" className={btn} onClick={onDecrease} aria-label={`Decrease ${label.toLowerCase()}`}>
        <Minus size={lg ? 22 : 18} />
      </button>
      <div className="min-w-0 text-center" aria-live="polite">
        <span className={cx('figure', lg ? 'text-[2.75rem]' : 'text-xl')}>{value}</span>
        {unit && <span className={cx('ml-1.5 text-muted', lg ? 'text-base' : 'text-sm')}>{unit}</span>}
      </div>
      <button type="button" className={btn} onClick={onIncrease} aria-label={`Increase ${label.toLowerCase()}`}>
        <Plus size={lg ? 22 : 18} />
      </button>
    </div>
  );
};

export interface MenuItem {
  label: string;
  icon?: React.ReactNode;
  onSelect: () => void;
  /** Destructive items ask once more, in place, before running. */
  confirmLabel?: string;
  id?: string;
}

/** Overflow menu. Rendered in a portal so it never sits under a neighbouring card. */
export const Menu: React.FC<{ label: string; items: MenuItem[] }> = ({ label, items }) => {
  const [open, setOpen] = useState(false);
  const [armed, setArmed] = useState<string | null>(null);
  const [pos, setPos] = useState<{ top?: number; bottom?: number; right: number }>({ top: 0, right: 0 });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const close = () => {
    setOpen(false);
    setArmed(null);
  };

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) return;
    const r = triggerRef.current.getBoundingClientRect();
    const right = Math.max(8, document.documentElement.clientWidth - r.right);
    const needed = items.length * 48 + 24;
    setPos(
      window.innerHeight - r.bottom < needed + 90
        ? { bottom: window.innerHeight - r.top + 6, right }
        : { top: r.bottom + 6, right }
    );
    menuRef.current?.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true });
  }, [open, items.length]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!menuRef.current?.contains(t) && !triggerRef.current?.contains(t)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        close();
        triggerRef.current?.focus();
        return;
      }
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      const buttons: HTMLButtonElement[] = Array.from(menuRef.current?.querySelectorAll('button') ?? []);
      const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
      const step = e.key === 'ArrowDown' ? 1 : -1;
      buttons[(i + step + buttons.length) % buttons.length]?.focus();
    };
    // The tail of a flick should not dismiss a menu that was only just opened
    const openedAt = triggerRef.current?.getBoundingClientRect().top ?? 0;
    const onScroll = () => {
      const top = triggerRef.current?.getBoundingClientRect().top ?? 0;
      if (Math.abs(top - openedAt) > 24) close();
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    document.addEventListener('scroll', onScroll, { passive: true, capture: true });
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('scroll', onScroll, { capture: true });
      window.removeEventListener('resize', close);
    };
  }, [open]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => (open ? close() : setOpen(true))}
        className={cx(
          'inline-flex size-11 shrink-0 items-center justify-center rounded-control text-muted transition-colors hover:bg-raised hover:text-ivory',
          open && 'bg-raised text-ivory'
        )}
      >
        <MoreHorizontal size={20} />
      </button>
      {open &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            aria-label={label}
            style={pos}
            className="fixed z-[70] min-w-52 rounded-2xl border border-line-strong bg-raised p-1.5 shadow-[0_18px_40px_-12px_rgb(0_0_0/0.6)]"
          >
            {items.map((item) => {
              const isArmed = armed === item.label;
              return (
                <button
                  key={item.label}
                  id={item.id}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    if (item.confirmLabel && !isArmed) {
                      setArmed(item.label);
                      return;
                    }
                    close();
                    item.onSelect();
                  }}
                  className={cx(
                    'flex min-h-11 w-full items-center gap-3 rounded-[0.625rem] px-3 text-left text-[0.9375rem] font-medium transition-colors',
                    isArmed
                      ? 'bg-danger font-semibold text-danger-ink'
                      : item.confirmLabel
                      ? 'text-danger hover:bg-raised-hover'
                      : 'text-ivory hover:bg-raised-hover'
                  )}
                >
                  {item.icon}
                  {isArmed ? item.confirmLabel : item.label}
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </>
  );
};

/** Label above a form control. */
export const Field: React.FC<{ label: string; hint?: string; htmlFor?: string; children: React.ReactNode }> = ({
  label,
  hint,
  htmlFor,
  children,
}) => (
  <div>
    <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-muted">
      {label}
    </label>
    {children}
    {hint && <p className="mt-1.5 text-[0.8125rem] leading-snug text-faint">{hint}</p>}
  </div>
);
