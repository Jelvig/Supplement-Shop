import { useEffect, useRef, type ReactNode } from 'react';
import { EVIDENCE_TIERS, type EvidenceTier } from '../schema/constants';

export const tierLetter = (tier: EvidenceTier) => 'ABC'[EVIDENCE_TIERS.indexOf(tier)];
export const tierMeaning = (tier: EvidenceTier) => tier.replace(/^.*\((.*)\)$/, '$1');

/** The letter grade: solid for A, outlined for B, dashed for C, so it never relies on color. */
export function TierBadge({ tier, long = false }: { tier: EvidenceTier; long?: boolean }) {
  const letter = tierLetter(tier);
  const style = {
    A: 'bg-ink text-paper border-ink',
    B: 'border-ink',
    C: 'border-dashed border-ink',
  }[letter];
  return (
    <span className="inline-flex items-center gap-2 text-sm font-semibold" title={tier}>
      <span className={`grid size-7 shrink-0 place-items-center border-2 text-base font-extrabold ${style}`}>{letter}</span>
      {long ? tierMeaning(tier) : <span className="sr-only">{tier}</span>}
    </span>
  );
}

export function Tag({ children }: { children: ReactNode }) {
  return <span className="rounded-sm bg-raised px-2 py-0.5 text-sm font-medium">{children}</span>;
}

export function Button({
  primary = false,
  className = '',
  ...props
}: React.ComponentProps<'button'> & { primary?: boolean }) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-11 items-center justify-center gap-2 border-2 border-ink px-4 text-base font-bold disabled:opacity-40 ${
        primary ? 'bg-ink text-paper' : 'bg-paper text-ink enabled:hover:bg-raised'
      } ${className}`}
      {...props}
    />
  );
}

/** A link to another site that looks like a plain button. */
export function ButtonLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex min-h-11 items-center justify-center gap-2 border-2 border-ink bg-paper px-4 text-base font-bold text-ink hover:bg-raised"
    >
      {children}
      <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <path d="M3 1h8v8M11 1L1 11" />
      </svg>
      <span className="sr-only">(opens a new tab)</span>
    </a>
  );
}

const PLACEMENT = {
  modal: 'm-auto h-fit max-h-[94dvh] w-[min(56rem,100vw-1.5rem)]',
  right: 'my-0 mr-0 ml-auto h-dvh max-h-none w-[min(32rem,100vw)]',
  bottom: 'mx-0 mt-auto mb-0 max-h-[90dvh] w-screen max-w-none',
};

/**
 * Mount it to open it. Every way of closing goes through the native close(), which returns
 * focus to the control that opened it before `onClose` unmounts it.
 */
export function Dialog({
  title,
  placement,
  onClose,
  children,
}: {
  title: string;
  placement: keyof typeof PLACEMENT;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current.close()}
      className={`fixed overflow-hidden border-0 bg-paper p-0 text-ink ${PLACEMENT[placement]}`}
    >
      <div className="flex max-h-[inherit] flex-col" style={placement === 'right' ? { height: '100dvh' } : undefined}>
        <div className="flex shrink-0 items-center justify-between gap-4 bg-ink py-2 pr-2 pl-5 text-paper sm:pl-8">
          <h2 className="label-type text-xl">{title}</h2>
          <button
            type="button"
            aria-label="Close"
            onClick={() => ref.current?.close()}
            className="grid size-11 place-items-center outline-offset-[-3px] focus-visible:outline-paper"
          >
            <svg viewBox="0 0 20 20" className="size-5" stroke="currentColor" strokeWidth="3" aria-hidden>
              <path d="M3 3l14 14M17 3L3 17" />
            </svg>
          </button>
        </div>
        {/* `relative` keeps screen-reader-only text inside the scroll area. */}
        <div className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
      </div>
    </dialog>
  );
}

/** Shown where an entry has no benefit that human studies support. */
export const NO_PROVEN_USE = 'No benefit holds up in human studies so far.';
